import type { PrismaClient } from "../generated/prisma/client.js";
import { RegistrationStatus } from "../generated/prisma/client.js";

export interface OrganizerRosterEntry {
  registrationId: string;
  participantDisplayName: string;
  registeredAt: string;
  /** F-07: ISO-8601 UTC time of check-in, or null when not checked in. */
  checkedInAt: string | null;
}

/**
 * Lists only registrations for an event owned by the authenticated organizer.
 * The ownership predicate is part of the first lookup so a missing event and an
 * event owned by somebody else are indistinguishable to the caller.
 */
export async function listOrganizerRoster(
  prisma: PrismaClient,
  eventId: string,
  organizerId: string,
): Promise<OrganizerRosterEntry[] | null> {
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizerId },
    select: { id: true },
  });
  if (!event) return null;

  const registrations = await prisma.registration.findMany({
    where: { eventId: event.id, status: RegistrationStatus.ACTIVE },
    orderBy: [{ registeredAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      registeredAt: true,
      checkedInAt: true,
      participant: { select: { displayName: true } },
    },
  });

  return registrations.map(registration => ({
    registrationId: registration.id,
    participantDisplayName: registration.participant.displayName,
    registeredAt: registration.registeredAt.toISOString(),
    checkedInAt: registration.checkedInAt?.toISOString() ?? null,
  }));
}
