import { useCallback, useEffect, useRef, useState } from "react";
import { cancelRegistration, getMyRegistrations, UnknownOutcomeError, type MyRegistration } from "../api/registrations";
import { AuthApiError } from "../api/auth";
import { formatBangkokDate } from "./format";
import { useFocusAfterAction } from "./focus";

export function RegistrationCard({ registration, onCancel, disabled = false }: { registration: MyRegistration; onCancel?: (registration: MyRegistration) => void; disabled?: boolean }) {
  return (
    <li className="event-card" data-registration-id={registration.id}>
      <h2>{registration.event.title}</h2>
      <dl>
        <div><dt>วันเวลา</dt><dd>{formatBangkokDate(registration.event.startsAt)}</dd></div>
        <div><dt>สถานที่</dt><dd>{registration.event.location}</dd></div>
        <div><dt>สมัครเมื่อ</dt><dd>{formatBangkokDate(registration.registeredAt)}</dd></div>
        <div><dt>สถานะ</dt><dd>{registration.status === "CANCELLED" ? "ยกเลิกแล้ว" : "สมัครแล้ว"}</dd></div>
        {registration.status === "CANCELLED" && registration.cancelledAt && (
          <div><dt>ยกเลิกเมื่อ</dt><dd>{formatBangkokDate(registration.cancelledAt)}</dd></div>
        )}
      </dl>
      {registration.status === "ACTIVE" && onCancel && (
        <button type="button" className="btn-secondary" disabled={disabled} onClick={() => onCancel(registration)} aria-label={`ยกเลิกการสมัคร ${registration.event.title}`}>
          ยกเลิกการสมัคร
        </button>
      )}
    </li>
  );
}

export function MyRegistrations() {
  const [registrations, setRegistrations] = useState<MyRegistration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [uncertainId, setUncertainId] = useState<string | null>(null);
  const busy = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLParagraphElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  // QA-1: the cancel button disappears after a cancel, so move focus to the outcome instead of <body>.
  const requestFocus = useFocusAfterAction(() => [feedbackRef.current, errorRef.current, headingRef.current]);

  const load = useCallback(async (checkId?: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const rows = await getMyRegistrations();
      setRegistrations(rows);
      if (checkId) {
        const target = rows.find(row => row.id === checkId);
        if (!target || (target.status !== "ACTIVE" && target.status !== "CANCELLED")) {
          setUncertainId(checkId);
          setFeedback("ไม่พบรายการเดิม จึงยังยืนยันผลไม่ได้ โปรดโหลดรายการอีกครั้งหรือติดต่อผู้จัด");
        } else {
          setUncertainId(null);
          setFeedback(target.status === "CANCELLED" ? "ตรวจสอบแล้ว: รายการนี้ยกเลิกแล้ว" : "ตรวจสอบแล้ว: รายการนี้ยังสมัครอยู่ หากต้องการยกเลิกให้กดอีกครั้ง");
        }
      }
      return true;
    } catch {
      setError("โหลดรายการของฉันไม่สำเร็จ");
      if (checkId) setUncertainId(checkId);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function handleCancel(registration: MyRegistration) {
    if (busy.current || uncertainId || !window.confirm(`ยืนยันยกเลิกการสมัคร “${registration.event.title}” หรือไม่?`)) return;
    busy.current = true;
    setPendingId(registration.id);
    setFeedback(null);
    try {
      await cancelRegistration(registration.id);
      await load(registration.id);
    } catch (cause) {
      if (cause instanceof UnknownOutcomeError || (cause instanceof AuthApiError && cause.code === "ALREADY_CANCELLED")) {
        setUncertainId(registration.id);
        await load(registration.id);
      } else if (cause instanceof AuthApiError) {
        const messages: Record<string, string> = {
          REGISTRATION_CLOSED: "ปิดรับแล้ว ไม่สามารถยกเลิกการสมัครได้",
          UNAUTHENTICATED: "เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง",
          FORBIDDEN: "บัญชีนี้ไม่มีสิทธิ์ยกเลิกรายการ",
        };
        if (cause.code === "NOT_FOUND") {
          const refreshed = await load();
          setFeedback(refreshed ? "ไม่พบรายการสมัครนี้ โหลดรายการล่าสุดแล้ว" : null);
        } else {
          setFeedback(messages[cause.code] ?? "ไม่สามารถยกเลิกได้ โปรดตรวจสอบและลองใหม่");
        }
      } else {
        setUncertainId(registration.id);
        await load(registration.id);
      }
    } finally {
      busy.current = false;
      setPendingId(null);
      requestFocus();
    }
  }

  return (
    <section className="dashboard-card" lang="th" aria-labelledby="my-registrations-heading">
      <p className="eyebrow" lang="en">Participant Workspace</p>
      <h1 id="my-registrations-heading" ref={headingRef} tabIndex={-1}>กิจกรรมที่ฉันสมัคร</h1>
      {feedback && <p role="status" ref={feedbackRef} tabIndex={-1}>{feedback}</p>}
      {pendingId && <p role="status">กำลังตรวจสอบการยกเลิก…</p>}
      {uncertainId && !isLoading && !error && <button type="button" className="btn-secondary" onClick={() => void load(uncertainId)}>ตรวจสอบรายการอีกครั้ง</button>}
      {error && (
        <div className="registration-check" role="alert" ref={errorRef} tabIndex={-1}>
          <span>{error}</span>
          <button type="button" className="btn-secondary" onClick={() => void load(uncertainId ?? undefined)}>ลองโหลดอีกครั้ง</button>
        </div>
      )}
      <div className="registration-sections" aria-live="polite">
        {isLoading ? <p role="status">กำลังโหลดรายการของฉัน…</p>
          : error ? null
          : registrations.length === 0 ? <p>ยังไม่ได้สมัครกิจกรรมใด</p>
          : <>
            <section className="registration-section" aria-labelledby="active-registrations-heading">
              <h2 id="active-registrations-heading">รายการที่สมัครอยู่</h2>
              {registrations.some(row => row.status === "ACTIVE") ? <ul className="registration-list" aria-label="รายการที่สมัคร">
                {registrations.filter(row => row.status === "ACTIVE").map(registration => <RegistrationCard key={registration.id} registration={registration} onCancel={item => void handleCancel(item)} disabled={pendingId !== null || uncertainId !== null} />)}
              </ul> : <p>ไม่มีรายการที่สมัครอยู่</p>}
            </section>
            <section className="registration-section" aria-labelledby="cancelled-registrations-heading">
              <h2 id="cancelled-registrations-heading">ประวัติที่ยกเลิก</h2>
              {registrations.some(row => row.status === "CANCELLED") ? <ul className="registration-list" aria-label="ประวัติที่ยกเลิก">
                {registrations.filter(row => row.status === "CANCELLED").map(registration => <RegistrationCard key={registration.id} registration={registration} />)}
              </ul> : <p>ไม่มีประวัติที่ยกเลิก</p>}
            </section>
          </>}
      </div>
    </section>
  );
}
