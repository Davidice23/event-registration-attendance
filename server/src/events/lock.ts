import { Prisma, type PrismaClient } from "../generated/prisma/client.js";

/** Upper bound a transaction may wait for an event row lock before PostgreSQL aborts it (55P03). */
export const EVENT_LOCK_TIMEOUT_MS = 5_000;

export type LockedEventRow = {
  id: string;
  title: string;
  description: string;
  startsAt: Date;
  registrationClosesAt: Date | null;
  location: string;
  capacity: number;
};

type EventLockClient = Prisma.TransactionClient | PrismaClient;

/**
 * Serializes all business operations that change or consume an event's registration capacity.
 * Call only inside a transaction; F-03/F-05/F-06 must share this lock and timeout policy.
 */
export async function lockEventForUpdate(tx: EventLockClient, eventId: string): Promise<LockedEventRow | null> {
  await tx.$executeRawUnsafe(`SET LOCAL lock_timeout = '${EVENT_LOCK_TIMEOUT_MS}ms'`);
  const rows = await tx.$queryRaw<LockedEventRow[]>`
    SELECT "id", "title", "description", "startsAt", "registrationClosesAt", "location", "capacity"
    FROM "events"
    WHERE "id" = ${eventId}::uuid
    FOR UPDATE`;
  return rows[0] ?? null;
}

export function effectiveRegistrationCutoff(event: Pick<LockedEventRow, "registrationClosesAt" | "startsAt">): Date {
  return event.registrationClosesAt ?? event.startsAt;
}
