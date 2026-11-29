import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import pg from "pg";

const clients: pg.Client[] = [];

afterAll(async () => {
  await Promise.all(clients.map(client => client.end().catch(() => undefined)));
});

describe("F-05 migration upgrade from Sprint 1", () => {
  it("preserves seeded IDs/timestamps and installs only the ACTIVE partial unique index", async () => {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL must be supplied by the guarded integration runner.");
    const schema = `f05_upgrade_${process.pid}_${randomUUID().replaceAll("-", "")}`;
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL, application_name: "f05-migration-upgrade-test" });
    clients.push(client);
    await client.connect();

    try {
      await client.query(`CREATE SCHEMA "${schema}"`);
      await client.query(`SET search_path TO "${schema}"`);
      await client.query(`
        CREATE TABLE "events" (
          "id" UUID PRIMARY KEY,
          "startsAt" TIMESTAMPTZ(6) NOT NULL
        );
        CREATE TABLE "registrations" (
          "id" UUID PRIMARY KEY,
          "eventId" UUID NOT NULL,
          "participantId" UUID NOT NULL,
          "registeredAt" TIMESTAMPTZ(6) NOT NULL DEFAULT now()
        );
        CREATE UNIQUE INDEX "registrations_eventId_participantId_key"
          ON "registrations"("eventId", "participantId");
      `);

      const eventId = "11111111-1111-4111-8111-111111111111";
      const registrationId = "22222222-2222-4222-8222-222222222222";
      const participantId = "33333333-3333-4333-8333-333333333333";
      const registeredAt = "2026-11-28T14:15:16.123456Z";
      await client.query(`INSERT INTO "events" ("id", "startsAt") VALUES ($1, $2)`, [eventId, "2026-12-20T10:00:00Z"]);
      await client.query(
        `INSERT INTO "registrations" ("id", "eventId", "participantId", "registeredAt") VALUES ($1, $2, $3, $4)`,
        [registrationId, eventId, participantId, registeredAt],
      );

      const migrationUrl = new URL("../../prisma/migrations/20261129000000_sprint2_f05_foundation/migration.sql", import.meta.url);
      const migration = await readFile(migrationUrl, "utf8");
      await client.query(migration);

      const preserved = await client.query(
        `SELECT r."id", r."eventId", r."participantId", r."registeredAt", r."status"::text, r."cancelledAt", e."registrationClosesAt"
         FROM "registrations" r JOIN "events" e ON e."id" = r."eventId" WHERE r."id" = $1`,
        [registrationId],
      );
      expect(preserved.rows).toHaveLength(1);
      expect(preserved.rows[0]).toMatchObject({
        id: registrationId,
        eventId,
        participantId,
        status: "ACTIVE",
        cancelledAt: null,
        registrationClosesAt: null,
      });
      expect(new Date(preserved.rows[0].registeredAt).toISOString()).toBe(new Date(registeredAt).toISOString());

      const indexes = await client.query(
        `SELECT index_class.relname AS indexname, pg_get_expr(index_info.indpred, index_info.indrelid) AS predicate
         FROM pg_index AS index_info
         JOIN pg_class AS index_class ON index_class.oid = index_info.indexrelid
         JOIN pg_class AS table_class ON table_class.oid = index_info.indrelid
         JOIN pg_namespace AS namespace ON namespace.oid = table_class.relnamespace
         WHERE namespace.nspname = $1 AND table_class.relname = 'registrations'`,
        [schema],
      );
      const activeIndex = indexes.rows.find((row: { indexname: string }) => row.indexname === "registrations_active_eventId_participantId_key");
      expect(activeIndex?.predicate).toContain("ACTIVE");
      expect(indexes.rows.some((row: { indexname: string }) => row.indexname === "registrations_eventId_participantId_key")).toBe(false);
    } finally {
      await client.query("ROLLBACK").catch(() => undefined);
      await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`).catch(() => undefined);
    }
  }, 20_000);
});
