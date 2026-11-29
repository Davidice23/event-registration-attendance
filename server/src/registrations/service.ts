import { Prisma, RegistrationStatus, type PrismaClient } from "../generated/prisma/client.js";
import type { EventSummary } from "../events/service.js";
import { effectiveRegistrationCutoff, EVENT_LOCK_TIMEOUT_MS, lockEventForUpdate, type LockedEventRow } from "../events/lock.js";
import { RegistrationError } from "./errors.js";

export { EVENT_LOCK_TIMEOUT_MS } from "../events/lock.js";

export interface MyRegistration {
  id: string;
  registeredAt: string;
  status: RegistrationStatus;
  cancelledAt: string | null;
  event: EventSummary;
}

export interface RegisterForEventInput {
  eventId: string;
  participantId: string;
}

export interface CancelMyRegistrationInput {
  registrationId: string;
  participantId: string;
  body: unknown;
  bodyWasProvided: boolean;
}

const ACTIVE_REGISTRATION_INDEX = "registrations_active_eventId_participantId_key";

const eventSummarySelect = { id: true, title: true, description: true, startsAt: true, location: true, capacity: true } as const;

function toEventSummary(event: LockedEventRow): EventSummary {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    startsAt: event.startsAt.toISOString(),
    location: event.location,
    capacity: Number(event.capacity),
  };
}

function toMyRegistration(registration: {
  id: string;
  registeredAt: Date;
  status: RegistrationStatus;
  cancelledAt: Date | null;
}, event: LockedEventRow): MyRegistration {
  return {
    id: registration.id,
    registeredAt: registration.registeredAt.toISOString(),
    status: registration.status,
    cancelledAt: registration.cancelledAt?.toISOString() ?? null,
    event: toEventSummary(event),
  };
}

function isEmptyJsonObject(value: unknown): boolean {
  return typeof value === "object" && value !== null && !Array.isArray(value) && Object.keys(value).length === 0;
}

/** The driver-adapter cause attached by @prisma/adapter-pg (`meta.driverAdapterError.cause`). */
function driverCause(error: unknown): Record<string, unknown> | undefined {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return undefined;
  const adapterError = error.meta?.driverAdapterError as { cause?: Record<string, unknown> } | undefined;
  return adapterError?.cause;
}

/**
 * True only for a unique violation of registrations(eventId, participantId).
 * Other constraints or database failures are never reported as ALREADY_REGISTERED (contract §1).
 */
export function isDuplicateRegistrationViolation(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") return false;
  const constraint = driverCause(error)?.constraint as { index?: unknown; fields?: unknown } | undefined;
  if (constraint?.index === ACTIVE_REGISTRATION_INDEX) return true;
  const fields = constraint?.fields ?? error.meta?.target;
  return Array.isArray(fields) && fields.length === 2 && fields.includes("eventId") && fields.includes("participantId");
}

/** Lock wait timeout (55P03), lost connection, pool exhaustion or interactive-transaction expiry. */
export function isTransientDatabaseError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) return true;
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  if (["P1001", "P1002", "P1008", "P1017", "P2024", "P2028"].includes(error.code)) return true;
  const cause = driverCause(error);
  return cause?.originalCode === "55P03" || cause?.kind === "DatabaseNotReachable" || cause?.kind === "SocketTimeout";
}

/**
 * Registers the session participant for an event (F-03/F-05).
 * All business checks happen under the shared Event row lock; clock is sampled once after lock.
 */
export async function registerForEvent(
  prisma: PrismaClient,
  { eventId, participantId }: RegisterForEventInput,
  clock: () => Date = () => new Date(),
): Promise<MyRegistration> {
  try {
    return await prisma.$transaction(
      async tx => {
        const event = await lockEventForUpdate(tx, eventId);
        if (!event) throw new RegistrationError("NOT_FOUND", "Event not found.");

        const now = clock();
        const existing = await tx.registration.findFirst({
          where: { eventId, participantId, status: RegistrationStatus.ACTIVE },
          select: { id: true },
        });
        // Preserve the established duplicate-before-closed precedence.
        if (existing) throw new RegistrationError("ALREADY_REGISTERED", "You are already registered for this event.");

        if (now.getTime() >= effectiveRegistrationCutoff(event).getTime()) {
          throw new RegistrationError("REGISTRATION_CLOSED", "Registration for this event is closed.");
        }

        const activeCount = await tx.registration.count({ where: { eventId, status: RegistrationStatus.ACTIVE } });
        if (activeCount >= event.capacity) throw new RegistrationError("EVENT_FULL", "This event is full.");

        const registration = await tx.registration.create({
          data: { eventId, participantId },
          select: { id: true, registeredAt: true, status: true, cancelledAt: true },
        });
        return toMyRegistration(registration, event);
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        maxWait: EVENT_LOCK_TIMEOUT_MS,
        timeout: EVENT_LOCK_TIMEOUT_MS * 2,
      },
    );
  } catch (error) {
    if (error instanceof RegistrationError) throw error;
    if (isDuplicateRegistrationViolation(error)) {
      throw new RegistrationError("ALREADY_REGISTERED", "You are already registered for this event.");
    }
    if (isTransientDatabaseError(error)) {
      throw new RegistrationError("TEMPORARILY_UNAVAILABLE", "Registration is temporarily unavailable. Check My Registrations before retrying.");
    }
    throw error;
  }
}

/**
 * Cancels one registration owned by the current participant. The Event lock serializes this with
 * new registrations and capacity changes. The target is re-read after the lock to handle races.
 */
export async function cancelMyRegistration(
  prisma: PrismaClient,
  { registrationId, participantId, body, bodyWasProvided }: CancelMyRegistrationInput,
  clock: () => Date = () => new Date(),
): Promise<MyRegistration> {
  try {
    return await prisma.$transaction(
      async tx => {
        const initial = await tx.registration.findFirst({
          where: { id: registrationId, participantId },
          select: { eventId: true },
        });
        if (!initial) throw new RegistrationError("NOT_FOUND", "Registration not found.");

        const event = await lockEventForUpdate(tx, initial.eventId);
        if (!event) throw new RegistrationError("NOT_FOUND", "Registration not found.");

        const registration = await tx.registration.findFirst({
          where: { id: registrationId, participantId },
          select: { id: true, registeredAt: true, status: true, cancelledAt: true },
        });
        if (!registration) throw new RegistrationError("NOT_FOUND", "Registration not found.");

        const now = clock();
        // Body validation intentionally follows the owner-scoped lookup and lock (no existence leak).
        if (!bodyWasProvided || !isEmptyJsonObject(body)) {
          throw new RegistrationError("VALIDATION_ERROR", "Request body must be an empty JSON object.");
        }
        if (registration.status === RegistrationStatus.CANCELLED) {
          throw new RegistrationError("ALREADY_CANCELLED", "This registration is already cancelled.");
        }
        if (now.getTime() >= effectiveRegistrationCutoff(event).getTime()) {
          throw new RegistrationError("REGISTRATION_CLOSED", "Registration for this event is closed.");
        }

        const cancelled = await tx.registration.update({
          where: { id: registration.id },
          data: { status: RegistrationStatus.CANCELLED, cancelledAt: now },
          select: { id: true, registeredAt: true, status: true, cancelledAt: true },
        });
        return toMyRegistration(cancelled, event);
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        maxWait: EVENT_LOCK_TIMEOUT_MS,
        timeout: EVENT_LOCK_TIMEOUT_MS * 2,
      },
    );
  } catch (error) {
    if (error instanceof RegistrationError) throw error;
    if (isTransientDatabaseError(error)) {
      throw new RegistrationError("TEMPORARILY_UNAVAILABLE", "Cancellation is temporarily unavailable. Check My Registrations before retrying.");
    }
    throw error;
  }
}

/** Returns the session owner's history, with ACTIVE first and newest records first within each status. */
export async function listMyRegistrations(prisma: PrismaClient, participantId: string): Promise<MyRegistration[]> {
  const rows = await prisma.registration.findMany({
    where: { participantId },
    orderBy: [{ status: "asc" }, { registeredAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      registeredAt: true,
      status: true,
      cancelledAt: true,
      event: { select: eventSummarySelect },
    },
  });
  return rows.map(row => toMyRegistration(row, { ...row.event, registrationClosesAt: null }));
}
