import { AuthApiError, type ApiErrorPayload } from "./auth";

export interface OrganizerRosterEntry {
  registrationId: string;
  participantDisplayName: string;
  registeredAt: string;
  /** F-07: ISO-8601 UTC check-in time, or null when not checked in. */
  checkedInAt: string | null;
}

export interface CheckInResult {
  registrationId: string;
  checkedInAt: string;
}

export interface AttendanceSummary {
  eventId: string;
  capacity: number;
  activeRegistrations: number;
  checkedIn: number;
  notCheckedIn: number;
}

/** Fetch the authenticated owner's summary once; callers decide when to refresh. */
export async function getAttendanceSummary(eventId: string): Promise<AttendanceSummary> {
  const response = await fetch(`/api/organizer/events/${encodeURIComponent(eventId)}/attendance-summary`);
  if (!response.ok) {
    let code = "UNKNOWN_ERROR";
    let message = "The request could not be completed.";
    try {
      const payload = await response.json() as ApiErrorPayload;
      if (payload.error) ({ code, message } = payload.error);
    } catch { /* Preserve the safe fallback. */ }
    throw new AuthApiError(message, code);
  }
  const payload = await response.json() as { data?: AttendanceSummary };
  const data = payload.data;
  if (!data || data.eventId !== eventId ||
      ![data.capacity, data.activeRegistrations, data.checkedIn, data.notCheckedIn].every(value => Number.isSafeInteger(value) && value >= 0) ||
      data.checkedIn + data.notCheckedIn !== data.activeRegistrations) {
    throw new Error("Invalid attendance summary response.");
  }
  return data;
}

/** The check-in POST may or may not have committed (network failure, 5xx, unreadable 200): reload, never retry. */
export class CheckInOutcomeUnknownError extends Error {
  constructor() {
    super("The outcome of the check-in is unknown.");
    this.name = "CheckInOutcomeUnknownError";
  }
}

export async function getOrganizerRoster(eventId: string): Promise<OrganizerRosterEntry[]> {
  const response = await fetch(`/api/organizer/events/${encodeURIComponent(eventId)}/registrations`);
  if (!response.ok) {
    let code = "UNKNOWN_ERROR";
    let message = "The request could not be completed.";
    try {
      const payload = await response.json() as ApiErrorPayload;
      if (payload.error) {
        code = payload.error.code;
        message = payload.error.message;
      }
    } catch { /* Preserve the safe fallback. */ }
    throw new AuthApiError(message, code);
  }
  const payload = await response.json() as { data: OrganizerRosterEntry[] };
  return payload.data;
}

/**
 * F-07: one POST with {} for the owning Organizer. 4xx answers become AuthApiError with the server code;
 * anything uncertain becomes CheckInOutcomeUnknownError so the caller reloads the roster instead of retrying.
 */
export async function checkInRegistration(eventId: string, registrationId: string): Promise<CheckInResult> {
  let response: Response;
  try {
    response = await fetch(`/api/organizer/events/${encodeURIComponent(eventId)}/registrations/${encodeURIComponent(registrationId)}/check-in`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
  } catch {
    throw new CheckInOutcomeUnknownError();
  }
  if (response.status >= 500) throw new CheckInOutcomeUnknownError();
  if (!response.ok) {
    let code = "UNKNOWN_ERROR";
    let message = "The request could not be completed.";
    try {
      const payload = await response.json() as ApiErrorPayload;
      if (payload.error) ({ code, message } = payload.error);
    } catch { /* Preserve the safe fallback. */ }
    throw new AuthApiError(message, code);
  }
  try {
    const payload = await response.json() as { data?: CheckInResult };
    const data = payload.data;
    if (!data || data.registrationId !== registrationId || typeof data.checkedInAt !== "string") throw new Error("unexpected body");
    return data;
  } catch {
    throw new CheckInOutcomeUnknownError();
  }
}
