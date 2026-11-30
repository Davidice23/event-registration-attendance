import { useCallback, useEffect, useRef, useState } from "react";
import { AuthApiError } from "../api/auth";
import { checkInRegistration, getAttendanceSummary, getOrganizerRoster, type AttendanceSummary, type OrganizerRosterEntry } from "../api/roster";
import { getOrganizerEvents, type EventSummary } from "../api/events";
import { formatBangkokDate } from "./format";
import { useFocusAfterAction } from "./focus";
import { findOwnedEvent, rosterDocumentTitle, rosterHeading } from "./rosterContext";

type EventContext = { state: "loading" } | { state: "found"; event: EventSummary } | { state: "missing" } | { state: "error" };

interface Props {
  eventId: string;
  onBack: () => void;
}

type Feedback = { tone: "status" | "alert"; text: string };

const APP_TITLE = "Event Registration and Attendance"; // client/index.html <title>
const BLOCKED_REASON_ID = "check-in-blocked-reason";
const UNCERTAIN = "ไม่แน่ใจว่าเช็กชื่อสำเร็จหรือไม่ จึงโหลดรายชื่อใหม่ โปรดตรวจสถานะก่อนลองอีกครั้ง";

export function AttendanceSummaryView({ summary, loading, error }: { summary: AttendanceSummary | null; loading: boolean; error: string | null }) {
  return (
    <section aria-labelledby="attendance-summary-heading" aria-busy={loading}>
      <h2 id="attendance-summary-heading">สรุปการเข้าร่วม</h2>
      {loading && !summary && <p role="status">กำลังโหลดสรุปการเข้าร่วม…</p>}
      {loading && summary && <p role="status">กำลังอัปเดตสรุปการเข้าร่วม…</p>}
      {error && <p role="alert" className="login-error">{error}</p>}
      {summary && <dl>
          <div><dt>ผู้ลงทะเบียน ACTIVE</dt><dd>{summary.activeRegistrations}</dd></div>
          <div><dt>เช็กชื่อแล้ว</dt><dd>{summary.checkedIn}</dd></div>
          <div><dt>ยังไม่เช็กชื่อ</dt><dd>{summary.notCheckedIn}</dd></div>
          <div><dt>ที่นั่ง</dt><dd>{summary.capacity}</dd></div>
        </dl>}
    </section>
  );
}

/** Maps a check-in failure to Thai feedback and whether the roster must be reloaded instead of retried. */
export function describeCheckInFailure(cause: unknown): Feedback & { reload: boolean } {
  if (cause instanceof AuthApiError) {
    const messages: Record<string, string> = {
      EVENT_NOT_STARTED: "ยังเช็กชื่อไม่ได้ กิจกรรมยังไม่เริ่ม",
      NOT_FOUND: "ไม่พบรายการนี้ในรายชื่อของคุณแล้ว จึงโหลดรายชื่อใหม่",
      UNAUTHENTICATED: "เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง",
      FORBIDDEN: "บัญชีนี้ไม่มีสิทธิ์เช็กชื่อ",
    };
    return { tone: "alert", text: messages[cause.code] ?? "เช็กชื่อไม่สำเร็จ กรุณาลองอีกครั้ง", reload: cause.code === "NOT_FOUND" };
  }
  // CheckInOutcomeUnknownError or anything unexpected: the POST may have committed.
  return { tone: "alert", text: UNCERTAIN, reload: true };
}

export function OrganizerRoster({ eventId, onBack }: Props) {
  const [entries, setEntries] = useState<OrganizerRosterEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryNotFound, setSummaryNotFound] = useState(false);
  const [rosterNotFound, setRosterNotFound] = useState(false);
  const [eventContext, setEventContext] = useState<EventContext>({ state: "loading" });
  const summaryRequest = useRef(0);
  const eventRequest = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLParagraphElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  // QA-1: the check-in button is replaced by the check-in time, so move focus to the outcome instead of <body>.
  const requestFocus = useFocusAfterAction(() => [feedbackRef.current, errorRef.current, headingRef.current]);

  const loadSummary = useCallback(async () => {
    const request = ++summaryRequest.current;
    setSummaryLoading(true);
    setSummaryError(null);
    setSummaryNotFound(false);
    try {
      const result = await getAttendanceSummary(eventId);
      if (request === summaryRequest.current) setSummary(result);
    } catch (cause) {
      if (request === summaryRequest.current) {
        if (cause instanceof AuthApiError && cause.code === "NOT_FOUND") {
          setSummary(null);
          setSummaryNotFound(true);
        } else {
          setSummaryError("โหลดสรุปการเข้าร่วมไม่สำเร็จ กรุณาลองอีกครั้ง");
        }
      }
    } finally {
      if (request === summaryRequest.current) setSummaryLoading(false);
    }
  }, [eventId]);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setRosterNotFound(false);
    try {
      setEntries(await getOrganizerRoster(eventId));
    } catch (cause) {
      setEntries([]);
      const notFound = cause instanceof AuthApiError && cause.code === "NOT_FOUND";
      setRosterNotFound(notFound);
      setError(notFound
        ? "ไม่พบกิจกรรมนี้ หรือคุณไม่มีสิทธิ์ดูรายชื่อผู้ลงทะเบียน"
        : "โหลดรายชื่อผู้ลงทะเบียนไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      setIsLoading(false);
    }
  }, [eventId]);

  // QA-6: name the event from the organizer's own (owner-scoped) list so a wrong roster is noticed before check-in.
  const loadEventContext = useCallback(async () => {
    const request = ++eventRequest.current;
    setEventContext({ state: "loading" });
    try {
      const event = findOwnedEvent(await getOrganizerEvents(), eventId);
      if (request === eventRequest.current) setEventContext(event ? { state: "found", event } : { state: "missing" });
    } catch {
      if (request === eventRequest.current) setEventContext({ state: "error" });
    }
  }, [eventId]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    void loadEventContext();
    return () => { eventRequest.current += 1; };
  }, [loadEventContext]);

  // The tab title names the event only while this roster is open; leaving restores the previous title.
  useEffect(() => {
    const previous = document.title;
    return () => { document.title = previous; };
  }, [eventId]);
  const contextEvent = eventContext.state === "found" ? eventContext.event : null;
  // QA-6: check-in stays blocked until the owner's event is confirmed, so nobody checks in on an unnamed roster.
  const checkInBlocked = contextEvent === null;
  useEffect(() => { document.title = rosterDocumentTitle(contextEvent, APP_TITLE); }, [contextEvent]);
  useEffect(() => {
    void loadSummary();
    return () => { summaryRequest.current += 1; };
  }, [loadSummary]);

  async function handleCheckIn(entry: OrganizerRosterEntry) {
    if (pendingId || checkInBlocked) return;
    setPendingId(entry.registrationId);
    setFeedback(null);
    try {
      const result = await checkInRegistration(eventId, entry.registrationId);
      setEntries(current => current.map(row => row.registrationId === result.registrationId ? { ...row, checkedInAt: result.checkedInAt } : row));
      setFeedback({ tone: "status", text: `เช็กชื่อ ${entry.participantDisplayName} แล้ว` });
      await loadSummary();
    } catch (cause) {
      const failure = describeCheckInFailure(cause);
      setFeedback({ tone: failure.tone, text: failure.text });
      if (failure.reload) await Promise.all([load(), loadSummary()]);
    } finally {
      setPendingId(null);
      requestFocus();
    }
  }

  return (
    <section className="dashboard-card" lang="th" aria-labelledby="organizer-roster-heading">
      <p className="eyebrow" lang="en">Organizer Workspace</p>
      <h1 id="organizer-roster-heading" ref={headingRef} tabIndex={-1}>{rosterHeading(contextEvent)}</h1>
      {contextEvent && <p className="roster-event-meta">
        เริ่ม <time dateTime={contextEvent.startsAt}>{formatBangkokDate(contextEvent.startsAt)}</time> · {contextEvent.location}
      </p>}
      {eventContext.state === "loading" && <p id={BLOCKED_REASON_ID} className="roster-event-meta">กำลังโหลดชื่อกิจกรรม… ยังเช็กชื่อไม่ได้จนกว่าจะโหลดเสร็จ</p>}
      {eventContext.state === "error" && <>
        <p id={BLOCKED_REASON_ID} role="alert" className="login-error">โหลดชื่อกิจกรรมไม่สำเร็จ จึงยังเช็กชื่อไม่ได้ กรุณาโหลดชื่อกิจกรรมอีกครั้ง</p>
        <button type="button" className="btn-secondary" onClick={() => void loadEventContext()}>โหลดชื่อกิจกรรมอีกครั้ง</button>
      </>}
      {eventContext.state === "missing" && !rosterNotFound && <p id={BLOCKED_REASON_ID} role="alert" className="login-error">ไม่พบกิจกรรมนี้ในรายการกิจกรรมของคุณ จึงเช็กชื่อไม่ได้</p>}
      <p className="intro">แสดงเฉพาะชื่อที่ใช้แสดง เวลาที่สมัคร และสถานะเช็กชื่อของกิจกรรมที่คุณเป็นเจ้าของ</p>
      <div className="roster-actions">
        <button type="button" className="btn-secondary" onClick={onBack}>กลับไปกิจกรรมของฉัน</button>
        {error && !rosterNotFound && <button type="button" className="btn-secondary" onClick={() => void load()}>ลองโหลดอีกครั้ง</button>}
      </div>
      {feedback && <p role={feedback.tone} ref={feedbackRef} tabIndex={-1} className={feedback.tone === "alert" ? "login-error" : "event-notice"}>{feedback.text}</p>}
      {!rosterNotFound && !summaryNotFound && <AttendanceSummaryView summary={summary} loading={summaryLoading} error={summaryError} />}
      {!rosterNotFound && !summaryNotFound && summaryError && <button type="button" className="btn-secondary" onClick={() => void loadSummary()}>ลองโหลดสรุปอีกครั้ง</button>}
      <div className="event-list" aria-live="polite">
        {isLoading ? <p role="status">กำลังโหลดรายชื่อผู้ลงทะเบียน…</p>
          : error ? <p role="alert" ref={errorRef} tabIndex={-1} className="login-error">{error}</p>
          : entries.length === 0 ? <p role="status">ยังไม่มีผู้ลงทะเบียนในกิจกรรมนี้</p>
          : <ol className="roster-list" aria-label="รายชื่อผู้ลงทะเบียน">
            {entries.map(entry => (
              <li className="event-card roster-entry" key={entry.registrationId} data-registration-id={entry.registrationId}>
                <h2>{entry.participantDisplayName}</h2>
                <p>สมัครเมื่อ <time dateTime={entry.registeredAt}>{formatBangkokDate(entry.registeredAt)}</time></p>
                {entry.checkedInAt
                  ? <p>เช็กชื่อแล้วเมื่อ <time dateTime={entry.checkedInAt}>{formatBangkokDate(entry.checkedInAt)}</time></p>
                  : <button
                      type="button"
                      className="btn-secondary"
                      disabled={pendingId !== null || checkInBlocked}
                      aria-label={`เช็กชื่อ ${entry.participantDisplayName}`}
                      aria-describedby={checkInBlocked ? BLOCKED_REASON_ID : undefined}
                      onClick={() => void handleCheckIn(entry)}
                    >
                      {pendingId === entry.registrationId ? "กำลังเช็กชื่อ…" : "เช็กชื่อ"}
                    </button>}
              </li>
            ))}
          </ol>}
      </div>
    </section>
  );
}
