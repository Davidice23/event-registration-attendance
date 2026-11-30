import { Prisma, RegistrationStatus, type PrismaClient } from "../generated/prisma/client.js";
import { EVENT_LOCK_TIMEOUT_MS, lockEventForUpdate } from "./lock.js";
import { isTransientDatabaseError } from "../registrations/service.js";

export interface CheckInResult {
  registrationId: string;
  checkedInAt: string;
}

export type CheckInErrorCode = "NOT_FOUND" | "VALIDATION_ERROR" | "EVENT_NOT_STARTED" | "TEMPORARILY_UNAVAILABLE";

export class CheckInError extends Error {
  public readonly code: CheckInErrorCode;

  constructor(code: CheckInErrorCode, message: string) {
    super(message);
    this.name = "CheckInError";
    this.code = code;
  }
}

export const CHECK_IN_ERROR_STATUS: Record<CheckInErrorCode, number> = {
  NOT_FOUND: 404,
  VALIDATION_ERROR: 400,
  EVENT_NOT_STARTED: 409,
  TEMPORARILY_UNAVAILABLE: 503,
};

const NOT_FOUND_MESSAGE = "Registration not found.";

function isEmptyJsonObject(value: unknown): boolean {
  return typeof value === "object" && value !== null && !Array.isArray(value) && Object.keys(value).length === 0;
}

export interface CheckInInput {
  eventId: string;
  registrationId: string;
  organizerId: string;
  body: unknown;
}

/**
 * F-07 check-in (contract v1.0 §3): owner-scoped Event lookup → shared Event lock → registration re-read
 * under the lock → one 404 for a missing/foreign event, a missing/other-event registration or a CANCELLED
 * one → body must be {} → 409 EVENT_NOT_STARTED before startsAt → idempotent write. The clock is read once
 * after the lock; a second check-in returns the stored time unchanged.
 */
export async function checkInRegistration(
  prisma: PrismaClient,
  { eventId, registrationId, organizerId, body }: CheckInInput,
  clock: () => Date = () => new Date(),
): Promise<CheckInResult> {
  try {
    return await prisma.$transaction(
      async tx => {
        const owned = await tx.event.findFirst({ where: { id: eventId, organizerId }, select: { id: true } });
        if (!owned) throw new CheckInError("NOT_FOUND", NOT_FOUND_MESSAGE);
        const event = await lockEventForUpdate(tx, eventId);
        if (!event) throw new CheckInError("NOT_FOUND", NOT_FOUND_MESSAGE);

        const registration = await tx.registration.findFirst({
          where: { id: registrationId, eventId, status: RegistrationStatus.ACTIVE },
          select: { id: true, checkedInAt: true },
        });
        if (!registration) throw new CheckInError("NOT_FOUND", NOT_FOUND_MESSAGE);

        if (!isEmptyJsonObject(body)) {
          throw new CheckInError("VALIDATION_ERROR", "Request body must be an empty JSON object.");
        }

        const now = clock();
        if (now.getTime() < event.startsAt.getTime()) {
          throw new CheckInError("EVENT_NOT_STARTED", "This event has not started yet.");
        }

        if (registration.checkedInAt) {
          return { registrationId: registration.id, checkedInAt: registration.checkedInAt.toISOString() };
        }
        // The Event lock serialises check-ins; the IS NULL guard keeps the first time even if it did not.
        await tx.registration.updateMany({ where: { id: registration.id, checkedInAt: null }, data: { checkedInAt: now } });
        const saved = await tx.registration.findUniqueOrThrow({ where: { id: registration.id }, select: { checkedInAt: true } });
        return { registrationId: registration.id, checkedInAt: saved.checkedInAt!.toISOString() };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        maxWait: EVENT_LOCK_TIMEOUT_MS,
        timeout: EVENT_LOCK_TIMEOUT_MS * 2,
      },
    );
  } catch (error) {
    if (error instanceof CheckInError) throw error;
    if (isTransientDatabaseError(error)) {
      throw new CheckInError("TEMPORARILY_UNAVAILABLE", "Check-in is temporarily unavailable. Reload the roster before retrying.");
    }
    throw error;
  }
}
