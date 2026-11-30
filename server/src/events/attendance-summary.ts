import type { PrismaClient } from "../generated/prisma/client.js";

export interface AttendanceSummary {
  eventId: string;
  capacity: number;
  activeRegistrations: number;
  checkedIn: number;
  notCheckedIn: number;
}

/** Read owner, capacity and both counts in one PostgreSQL statement/snapshot. */
export async function getAttendanceSummary(
  prisma: PrismaClient,
  eventId: string,
  organizerId: string,
): Promise<AttendanceSummary | null> {
  const rows = await prisma.$queryRaw<Array<{
    eventId: string;
    capacity: number;
    activeRegistrations: bigint;
    checkedIn: bigint;
  }>>`
    SELECT e."id" AS "eventId", e."capacity",
           COUNT(r."id") AS "activeRegistrations",
           COUNT(r."id") FILTER (WHERE r."checkedInAt" IS NOT NULL) AS "checkedIn"
      FROM "events" e
      LEFT JOIN "registrations" r ON r."eventId" = e."id" AND r."status" = 'ACTIVE'
     WHERE e."id" = ${eventId}::uuid AND e."organizerId" = ${organizerId}::uuid
     GROUP BY e."id", e."capacity"
  `;
  const row = rows[0];
  if (!row) return null;
  const activeRegistrations = Number(row.activeRegistrations);
  const checkedIn = Number(row.checkedIn);
  if (!Number.isSafeInteger(activeRegistrations) || !Number.isSafeInteger(checkedIn)) {
    throw new Error("Attendance count exceeds the safe integer range.");
  }
  return {
    eventId: row.eventId,
    capacity: row.capacity,
    activeRegistrations,
    checkedIn,
    notCheckedIn: activeRegistrations - checkedIn,
  };
}
