import { useEffect, useRef, useState, type FormEvent } from "react";
import { useFocusAfterAction } from "./focus";
import { SettingsOutcomeUnknownError, updateEventSettings, type EventSettingsInput, type EventSummary } from "../api/events";
import { AuthApiError } from "../api/auth";

/** Converts a stored ISO instant to a Bangkok (UTC+7) value for <input type="datetime-local">. */
export function toBangkokLocalInput(iso: string | null): string {
  if (!iso) return "";
  return new Date(Date.parse(iso) + 7 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

/** Builds the PATCH body from the form, sending only fields that changed (contract: omitted = unchanged). */
export function buildSettingsChange(event: EventSummary, capacityText: string, deadlineLocal: string): EventSettingsInput {
  const change: EventSettingsInput = {};
  const capacity = Number(capacityText);
  if (capacityText.trim() !== "" && capacity !== event.capacity) change.capacity = capacity;
  const deadline = deadlineLocal ? new Date(`${deadlineLocal}:00+07:00`).toISOString() : null;
  const current = event.registrationClosesAt ? new Date(event.registrationClosesAt).toISOString() : null;
  if (deadline !== current) change.registrationClosesAt = deadline;
  return change;
}

const MESSAGES: Record<string, string> = {
  CAPACITY_BELOW_ACTIVE: "จำนวนที่นั่งต้องไม่น้อยกว่าจำนวนผู้ที่สมัครอยู่",
  EVENT_STARTED: "กิจกรรมเริ่มแล้ว แก้เวลาปิดรับหรือจำนวนที่นั่งไม่ได้",
  NOT_FOUND: "ไม่พบกิจกรรมนี้ในรายการของคุณ",
  TEMPORARILY_UNAVAILABLE: "ระบบไม่ว่างชั่วคราว โหลดรายการใหม่ก่อนลองอีกครั้ง",
};

/** True when the PATCH may have committed: the caller must reload the list and must not retry. */
export function isUncertainSettingsOutcome(cause: unknown): boolean {
  return cause instanceof SettingsOutcomeUnknownError || !(cause instanceof AuthApiError);
}

export function describeSettingsError(cause: unknown): string {
  if (isUncertainSettingsOutcome(cause)) return "ไม่แน่ใจว่าบันทึกสำเร็จหรือไม่ กำลังโหลดรายการใหม่เพื่อตรวจสอบ";
  if (cause instanceof AuthApiError) {
    if (cause.code === "VALIDATION_ERROR" && cause.fields) {
      if (cause.fields.registrationClosesAt) return "เวลาปิดรับต้องอยู่หลังเวลาปัจจุบันและไม่เกินเวลาเริ่มกิจกรรม";
      if (cause.fields.capacity) return "จำนวนที่นั่งต้องเป็นจำนวนเต็ม 1 ถึง 2147483647";
      if (cause.fields.body) return "ยังไม่ได้เปลี่ยนค่าใด";
    }
    return MESSAGES[cause.code] ?? "บันทึกไม่สำเร็จ โหลดรายการใหม่แล้วลองอีกครั้ง";
  }
  return "ไม่แน่ใจว่าบันทึกสำเร็จหรือไม่ กำลังโหลดรายการใหม่เพื่อตรวจสอบ";
}

interface Props { event: EventSummary; onSaved: (event: EventSummary) => void; onUncertain: () => void; }

export function EventSettingsForm({ event, onSaved, onUncertain }: Props) {
  const [capacity, setCapacity] = useState(String(event.capacity));
  const [deadline, setDeadline] = useState(toBangkokLocalInput(event.registrationClosesAt));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const messageRef = useRef<HTMLParagraphElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  // QA-8: the save button is disabled while saving, which drops keyboard focus to <body>.
  // Move it to the outcome only when it was lost; focus the user moved elsewhere is left alone.
  const requestFocus = useFocusAfterAction(() => [messageRef.current, saveRef.current]);

  // Keep the inputs in step with the server value after a save or a reload, without remounting
  // the form (a remount would drop the "saved" confirmation before the user can read it).
  useEffect(() => {
    setCapacity(String(event.capacity));
    setDeadline(toBangkokLocalInput(event.registrationClosesAt));
  }, [event.capacity, event.registrationClosesAt]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const change = buildSettingsChange(event, capacity, deadline);
    if (Object.keys(change).length === 0) { setMessage({ ok: false, text: "ยังไม่ได้เปลี่ยนค่าใด" }); return; }
    setBusy(true);
    setMessage(null);
    try {
      const saved = await updateEventSettings(event.id, change);
      setMessage({ ok: true, text: "บันทึกแล้ว" });
      onSaved(saved);
    } catch (cause) {
      setMessage({ ok: false, text: describeSettingsError(cause) });
      if (isUncertainSettingsOutcome(cause)) onUncertain();
    } finally {
      setBusy(false);
      requestFocus();
    }
  }

  return (
    <form className="event-settings" onSubmit={submit} aria-label={`ตั้งค่าการรับสมัคร ${event.title}`}>
      <label>จำนวนที่นั่ง<input type="number" min={1} max={2147483647} step={1} required value={capacity} onChange={e => setCapacity(e.target.value)} /></label>
      <label>ปิดรับสมัคร (เวลาไทย ICT; เว้นว่าง = ปิดเมื่อกิจกรรมเริ่ม)<input type="datetime-local" value={deadline} onChange={e => setDeadline(e.target.value)} /></label>
      <button ref={saveRef} className="btn-secondary" disabled={busy}>{busy ? "กำลังบันทึก…" : "บันทึกการตั้งค่า"}</button>
      {message && <p role={message.ok ? "status" : "alert"} ref={messageRef} tabIndex={-1}>{message.text}</p>}
    </form>
  );
}
