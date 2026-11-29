import { readdir, readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import pg from "pg";

// S3-T12 / S3-AC05 — F-07 migration upgrade from the Sprint 2 schema (contract v1.0 §4; Issue #66).
const migrationsDir = new URL("../../prisma/migrations/", import.meta.url);
const F05_MIGRATION = "20261129000000_sprint2_f05_foundation";
const clients: pg.Client[] = [];

afterAll(async () => {
  await Promise.all(clients.map(client => client.end().catch(() => undefined)));
});

describe("F-07 migration upgrade from Sprint 2", () => {
  it("S3-T12: adds a null checkedInAt, keeps rows, the ACTIVE partial unique and status CHECK, and rejects a checked-in CANCELLED row", async () => {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL must be supplied by the guarded integration runner.");
    const f07Migration = (await readdir(migrationsDir)).find(name => /sprint3_f07/.test(name));
    expect(f07Migration, "an F-07 migration directory (…_sprint3_f07_…) must exist").toBeDefined();

    const schema = `f07_upgrade_${process.pid}_${randomUUID().replaceAll("-", "")}`;
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL, application_name: "f07-migration-upgrade-test" });
    clients.push(client);
    await client.connect();

    try {
      await client.query(`CREATE SCHEMA "${schema}"`);
      await client.query(`SET search_path TO "${schema}"`);
      // Sprint 1 shape of the two tables touched by the Sprint 2 and Sprint 3 migrations.
      await client.query(`
        CREATE TABLE "events" ("id" UUID PRIMARY KEY, "startsAt" TIMESTAMPTZ(6) NOT NULL);
        CREATE TABLE "registrations" (
          "id" UUID PRIMARY KEY,
          "eventId" UUID NOT NULL,
          "participantId" UUID NOT NULL,
          "registeredAt" TIMESTAMPTZ(6) NOT NULL DEFAULT now()
        );
        CREATE UNIQUE INDEX "registrations_eventId_participantId_key" ON "registrations"("eventId", "participantId");
      `);
      await client.query(await readFile(new URL(`${F05_MIGRATION}/migration.sql`, migrationsDir), "utf8"));

      const eventId = "11111111-1111-4111-8111-111111111111";
      const activeId = "22222222-2222-4222-8222-222222222222";
      const cancelledId = "44444444-4444-4444-8444-444444444444";
      const participantId = "33333333-3333-4333-8333-333333333333";
      const registeredAt = "2026-11-30T09:08:07.654321Z";
      await client.query(`INSERT INTO "events" ("id", "startsAt") VALUES ($1, $2)`, [eventId, "2026-12-20T10:00:00Z"]);
      await client.query(`INSERT INTO "registrations" ("id", "eventId", "participantId", "registeredAt") VALUES ($1, $2, $3, $4)`, [activeId, eventId, participantId, registeredAt]);
      await client.query(
        `INSERT INTO "registrations" ("id", "eventId", "participantId", "registeredAt", "status", "cancelledAt") VALUES ($1, $2, $3, $4, 'CANCELLED', $4)`,
        [cancelledId, eventId, participantId, "2026-11-29T09:00:00Z"],
      );

      await client.query(await readFile(new URL(`${f07Migration}/migration.sql`, migrationsDir), "utf8"));

      const rows = await client.query(
        `SELECT "id", "status"::text AS status, "registeredAt", "checkedInAt" FROM "registrations" ORDER BY "id"`,
      );
      expect(rows.rows.map((r: { id: string; status: string; checkedInAt: unknown }) => ({ id: r.id, status: r.status, checkedInAt: r.checkedInAt })))
        .toEqual([
          { id: activeId, status: "ACTIVE", checkedInAt: null },
          { id: cancelledId, status: "CANCELLED", checkedInAt: null },
        ]);
      expect(new Date(rows.rows[0].registeredAt).toISOString()).toBe(new Date(registeredAt).toISOString());

      const indexes = await client.query(
        `SELECT index_class.relname AS indexname, pg_get_expr(index_info.indpred, index_info.indrelid) AS predicate
         FROM pg_index AS index_info
         JOIN pg_class AS index_class ON index_class.oid = index_info.indexrelid
         JOIN pg_class AS table_class ON table_class.oid = index_info.indrelid
         JOIN pg_namespace AS namespace ON namespace.oid = table_class.relnamespace
         WHERE namespace.nspname = $1 AND table_class.relname = 'registrations'`,
        [schema],
      );
      expect(indexes.rows.find((row: { indexname: string }) => row.indexname === "registrations_active_eventId_participantId_key")?.predicate).toContain("ACTIVE");

      const rejected = await client.query(`UPDATE "registrations" SET "checkedInAt" = now() WHERE "id" = $1`, [cancelledId]).then(() => null, (error: { code?: string }) => error.code);
      expect(rejected, "CHECK must reject checkedInAt on a CANCELLED registration").toBe("23514");

      await client.query(`UPDATE "registrations" SET "checkedInAt" = $2 WHERE "id" = $1`, [activeId, "2026-12-20T10:05:00Z"]);
      const checkedIn = await client.query(`SELECT "checkedInAt" FROM "registrations" WHERE "id" = $1`, [activeId]);
      expect(new Date(checkedIn.rows[0].checkedInAt).toISOString()).toBe("2026-12-20T10:05:00.000Z");
    } finally {
      await client.query("ROLLBACK").catch(() => undefined);
      await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`).catch(() => undefined);
    }
  }, 20_000);
});
