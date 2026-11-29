import { RegistrationStatus } from "../generated/prisma/client.js";
import { effectiveRegistrationCutoff } from "./lock.js";

export interface EventSummary {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  location: string;
  capacity: number;
  /** F-06: organizer cutoff as ISO-8601 UTC, or null when the event start is the cutoff. */
  registrationClosesAt: string | null;
  /** F-06: ACTIVE registrations only; CANCELLED history never consumes a seat. */
  activeCount: number;
  /** F-06: open by time only (now < registrationClosesAt ?? startsAt); does not consider capacity. */
  isOpen: boolean;
}

export type EventSummarySource = {
  id: string;
  title: string;
  description: string;
  startsAt: Date;
  location: string;
  capacity: number;
  registrationClosesAt: Date | null;
};

/** Shared by every read that returns an EventSummary (F-02, F-03, F-05, F-06). */
export function toEventSummary(event: EventSummarySource, activeCount: number, now: Date): EventSummary {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    startsAt: event.startsAt.toISOString(),
    location: event.location,
    capacity: Number(event.capacity),
    registrationClosesAt: event.registrationClosesAt?.toISOString() ?? null,
    activeCount,
    isOpen: now.getTime() < effectiveRegistrationCutoff(event).getTime(),
  };
}

/** Prisma select for an EventSummary; `_count` counts ACTIVE registrations only. */
export const eventSummarySelect = {
  id: true,
  title: true,
  description: true,
  startsAt: true,
  location: true,
  capacity: true,
  registrationClosesAt: true,
  _count: { select: { registrations: { where: { status: RegistrationStatus.ACTIVE } } } },
} as const;

export type SelectedEventSummary = EventSummarySource & { _count: { registrations: number } };

export function selectedToEventSummary(event: SelectedEventSummary, now: Date): EventSummary {
  return toEventSummary(event, event._count.registrations, now);
}
