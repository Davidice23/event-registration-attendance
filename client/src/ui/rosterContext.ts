import type { EventSummary } from "../api/events";

/**
 * QA-6: the roster names the event it belongs to. The name comes only from the signed-in
 * organizer's own event list (GET /api/organizer/events, owner-scoped on the server), never from
 * the URL or navigation state, so another owner's event is never named and a stale link shows no name.
 */
export function findOwnedEvent(events: readonly EventSummary[], eventId: string): EventSummary | null {
  return events.find(event => event.id === eventId) ?? null;
}

export const ROSTER_HEADING = "รายชื่อผู้ลงทะเบียน";

export function rosterHeading(event: EventSummary | null): string {
  return event ? `${ROSTER_HEADING}: ${event.title}` : ROSTER_HEADING;
}

/** Browser tab title while the roster is open; the previous title is restored when the roster closes. */
export function rosterDocumentTitle(event: EventSummary | null, baseTitle: string): string {
  return event ? `${ROSTER_HEADING}: ${event.title} – ${baseTitle}` : `${ROSTER_HEADING} – ${baseTitle}`;
}

/** Accessible name of the card button: starts with the visible text (WCAG 2.5.3) and adds the event title. */
export function rosterButtonLabel(eventTitle: string): string {
  return `ดู${ROSTER_HEADING} ${eventTitle}`;
}
