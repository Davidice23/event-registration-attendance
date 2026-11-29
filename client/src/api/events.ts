import { AuthApiError, type ApiErrorPayload } from "./auth";

export interface EventSummary {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  location: string;
  capacity: number;
  /** F-06: organizer cutoff (ISO-8601 UTC) or null when the event start is the cutoff. */
  registrationClosesAt: string | null;
  /** F-06: ACTIVE registrations only. */
  activeCount: number;
  /** F-06: open by time only; a full event can still be open. */
  isOpen: boolean;
}

export type PublishEventInput = Pick<EventSummary, "title" | "description" | "startsAt" | "location" | "capacity"> & { registrationClosesAt?: string | null };

/** F-06 PATCH body: omit a key to keep it; `registrationClosesAt: null` clears the override. */
export interface EventSettingsInput {
  capacity?: number;
  registrationClosesAt?: string | null;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    let code = "UNKNOWN_ERROR";
    let message = "The request could not be completed.";
    let fields: Record<string, string> | undefined;
    try {
      const payload = (await response.json()) as ApiErrorPayload;
      if (payload.error) {
        code = payload.error.code;
        message = payload.error.message;
        fields = payload.error.fields;
      }
    } catch { /* Keep the safe fallback. */ }
    throw new AuthApiError(message, code, fields);
  }
  const payload = (await response.json()) as { data: T };
  return payload.data;
}

export function publishEvent(input: PublishEventInput): Promise<EventSummary> {
  return request<EventSummary>("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function getEvents(): Promise<EventSummary[]> {
  return request<EventSummary[]>("/api/events");
}

export function getOrganizerEvents(): Promise<EventSummary[]> {
  return request<EventSummary[]>("/api/organizer/events");
}

/** The PATCH may or may not have committed (network failure, 5xx or unreadable success); reload, never retry. */
export class SettingsOutcomeUnknownError extends Error {
  constructor() {
    super("The outcome of the settings update is unknown.");
    this.name = "SettingsOutcomeUnknownError";
  }
}

/**
 * F-06: owner-only update of capacity and/or registration deadline. Sends exactly one PATCH.
 * 4xx rejections become AuthApiError with the server code and fields; anything uncertain becomes
 * SettingsOutcomeUnknownError so the caller reloads instead of retrying.
 */
export async function updateEventSettings(eventId: string, input: EventSettingsInput): Promise<EventSummary> {
  let response: Response;
  try {
    response = await fetch(`/api/events/${encodeURIComponent(eventId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    throw new SettingsOutcomeUnknownError();
  }
  if (response.status >= 500) throw new SettingsOutcomeUnknownError();
  if (!response.ok) {
    let code = "UNKNOWN_ERROR";
    let message = "The request could not be completed.";
    let fields: Record<string, string> | undefined;
    try {
      const payload = (await response.json()) as ApiErrorPayload;
      if (payload.error) ({ code, message, fields } = payload.error);
    } catch { /* Keep the safe fallback. */ }
    throw new AuthApiError(message, code, fields);
  }
  try {
    const payload = (await response.json()) as { data?: EventSummary };
    if (!payload.data || payload.data.id !== eventId) throw new Error("unexpected body");
    return payload.data;
  } catch {
    throw new SettingsOutcomeUnknownError();
  }
}
