import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
import pg from "pg";
import { createApp } from "./app.js";
import { createSession } from "./auth/service.js";
import { createPrismaClient } from "./db.js";
import { Role, type PrismaClient } from "./generated/prisma/client.js";
import { isDuplicateRegistrationViolation } from "./registrations/service.js";

const appOrigin = "http://127.0.0.1:5173";
const passwordHash = "$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHQ$RdescudvJCsgqlfreOJRomJKitBgyAzG0qnqvsjfAZU";
const MISSING_EVENT_ID = "9f1c2d3e-4b5a-4c6d-8e7f-0a1b2c3d4e5f";
const EVENT_START = Date.parse("2026-12-01T02:00:00Z");
const BEFORE_EVENT = EVENT_START - 1_000;

interface RunningApp {
  origin: string;
  prisma: PrismaClient;
  close: () => Promise<void>;
}

/** Starts the real Express app on a loopback port. `applicationName` tags its DB backends in pg_stat_activity. */
async function startApp(applicationName?: string, clock = () => new Date(BEFORE_EVENT)): Promise<RunningApp> {
  const url = new URL(process.env.DATABASE_URL!);
  if (applicationName) url.searchParams.set("application_name", applicationName);
  const prisma = createPrismaClient(url.href);
  const server: Server = createServer(createApp({ prisma, appOrigin, secureCookies: false, clock }));
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected a loopback test server address.");
  return {
    origin: `http://127.0.0.1:${address.port}`,
    prisma,
    close: async () => {
      await new Promise<void>((resolve, reject) => server.close(error => (error ? reject(error) : resolve())));
      await prisma.$disconnect();
    },
  };
}

function register(app: RunningApp, eventId: string, cookie?: string, body: unknown = {}, query = "") {
  return fetch(`${app.origin}/api/events/${eventId}/registrations${query}`, {
    method: "POST",
    headers: { Origin: appOrigin, "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  });
}

function myRegistrations(app: RunningApp, cookie?: string, query = "") {
  return fetch(`${app.origin}/api/my/registrations${query}`, { headers: cookie ? { Cookie: cookie } : {} });
}

function cancel(app: RunningApp, registrationId: string, cookie?: string, body: unknown = {}, sendBody = true) {
  return fetch(`${app.origin}/api/my/registrations/${registrationId}/cancel`, {
    method: "POST",
    headers: { Origin: appOrigin, "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    ...(sendBody ? { body: JSON.stringify(body) } : {}),
  });
}

async function ids(response: Response): Promise<string[]> {
  expect(response.status).toBe(200);
  return ((await response.json()).data as Array<{ id: string }>).map(r => r.id);
}

describe("Sprint 1 F-03 — Register & My Registrations (PostgreSQL)", () => {
  let app: RunningApp;
  let prisma: PrismaClient;
  let organizer: string;
  let participantA: string;
  let participantB: string;
  let participantC: string;
  let cookieOrganizer: string;
  let cookieA: string;
  let cookieB: string;
  let cookieC: string;
  let now = BEFORE_EVENT;

  async function createEvent(capacity: number, title = "Workshop", registrationClosesAt?: Date | null) {
    return prisma.event.create({
      data: { organizerId: organizer, title, description: "Intro", startsAt: new Date(EVENT_START), location: "Hall A", capacity, registrationClosesAt },
    });
  }

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL must be supplied by the guarded integration runner.");
    app = await startApp(undefined, () => new Date(now));
    prisma = app.prisma;
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  beforeEach(async () => {
    now = BEFORE_EVENT;
    await prisma.registration.deleteMany();
    await prisma.session.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    const [o, a, b, c] = await Promise.all([
      prisma.user.create({ data: { email: "organizer@example.test", displayName: "Organizer", role: Role.ORGANIZER, passwordHash } }),
      prisma.user.create({ data: { email: "participant-a@example.test", displayName: "Participant A", role: Role.PARTICIPANT, passwordHash } }),
      prisma.user.create({ data: { email: "participant-b@example.test", displayName: "Participant B", role: Role.PARTICIPANT, passwordHash } }),
      prisma.user.create({ data: { email: "participant-c@example.test", displayName: "Participant C", role: Role.PARTICIPANT, passwordHash } }),
    ]);
    organizer = o.id; participantA = a.id; participantB = b.id; participantC = c.id;
    cookieOrganizer = `sid=${(await createSession(prisma, organizer)).token}`;
    cookieA = `sid=${(await createSession(prisma, participantA)).token}`;
    cookieB = `sid=${(await createSession(prisma, participantB)).token}`;
    cookieC = `sid=${(await createSession(prisma, participantC)).token}`;
  });

  it.each([
    { label: "1 ms before", offset: -1, status: 201, rows: 1 },
    { label: "at", offset: 0, status: 409, rows: 0 },
    { label: "1 ms after", offset: 1, status: 409, rows: 0 },
  ])("S2-T05: registration $label the fallback cutoff", async ({ offset, status, rows }) => {
    const event = await createEvent(1, "Fallback cutoff");
    now = EVENT_START + offset;
    const response = await register(app, event.id, cookieA);

    expect(response.status).toBe(status);
    if (status === 409) {
      expect(await response.json()).toEqual({ error: { code: "REGISTRATION_CLOSED", message: "Registration for this event is closed." } });
    }
    expect(await prisma.registration.count({ where: { eventId: event.id } })).toBe(rows);
  });

  it.each([
    { label: "1 ms before", offset: -1, status: 201, rows: 1 },
    { label: "at", offset: 0, status: 409, rows: 0 },
    { label: "1 ms after", offset: 1, status: 409, rows: 0 },
  ])("S2-T05: registration $label an explicit cutoff", async ({ offset, status, rows }) => {
    const closeAt = new Date(EVENT_START - 60_000);
    const event = await createEvent(1, "Explicit cutoff", closeAt);
    now = closeAt.getTime() + offset;
    const response = await register(app, event.id, cookieA);

    expect(response.status).toBe(status);
    if (status === 409) {
      expect(await response.json()).toEqual({ error: { code: "REGISTRATION_CLOSED", message: "Registration for this event is closed." } });
    }
    expect(await prisma.registration.count({ where: { eventId: event.id, status: "ACTIVE" } })).toBe(rows);
  });

  it.each([{ label: "at", offset: 0 }, { label: "1 ms after", offset: 1 }])(
    "S2-T05: cancellation $label the fallback cutoff leaves the registration active",
    async ({ offset }) => {
      const event = await createEvent(1, "Cancellation cutoff");
      const seeded = await prisma.registration.create({ data: { eventId: event.id, participantId: participantA } });
      now = EVENT_START + offset;
      const response = await cancel(app, seeded.id, cookieA);

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ error: { code: "REGISTRATION_CLOSED", message: "Registration for this event is closed." } });
      const mine = await myRegistrations(app, cookieA);
      expect(mine.status).toBe(200);
      expect((await mine.json()).data).toMatchObject([{ id: seeded.id, status: "ACTIVE", cancelledAt: null }]);
    },
  );

  it.each([
    { label: "1 ms before", offset: -1, status: 200, state: "CANCELLED" },
    { label: "at", offset: 0, status: 409, state: "ACTIVE" },
    { label: "1 ms after", offset: 1, status: 409, state: "ACTIVE" },
  ])("S2-T05: cancellation $label an explicit cutoff", async ({ offset, status, state }) => {
    const closeAt = new Date(EVENT_START - 60_000);
    const event = await createEvent(1, "Explicit cancellation cutoff", closeAt);
    const seeded = await prisma.registration.create({ data: { eventId: event.id, participantId: participantA } });
    now = closeAt.getTime() + offset;
    const response = await cancel(app, seeded.id, cookieA);

    expect(response.status).toBe(status);
    if (status === 200) {
      expect((await response.json()).data).toMatchObject({ id: seeded.id, status: state, cancelledAt: new Date(now).toISOString() });
    } else {
      expect(await response.json()).toEqual({ error: { code: "REGISTRATION_CLOSED", message: "Registration for this event is closed." } });
    }
    expect(await prisma.registration.findUnique({ where: { id: seeded.id } })).toMatchObject({ status: state });
  });

  it("S2-T01/T02/T04: cancellation frees a seat, preserves history, and cannot cancel a later registration", async () => {
    const event = await createEvent(1, "Cancel and register again");
    const initial = await register(app, event.id, cookieA);
    expect(initial.status).toBe(201);
    const { data: original } = await initial.json();

    now = EVENT_START - 1;
    const cancelled = await cancel(app, original.id, cookieA);
    expect(cancelled.status).toBe(200);
    const oldRecord = { id: original.id, registeredAt: original.registeredAt, status: "CANCELLED", cancelledAt: new Date(now).toISOString() };
    expect((await cancelled.json()).data).toMatchObject(oldRecord);

    const readRoster = () => fetch(`${app.origin}/api/organizer/events/${event.id}/registrations`, { headers: { Cookie: cookieOrganizer } });
    const emptyRoster = await readRoster();
    expect(emptyRoster.status).toBe(200);
    expect(await emptyRoster.json()).toEqual({ data: [] });

    const reRegistered = await register(app, event.id, cookieA);
    expect(reRegistered.status).toBe(201);
    const { data: next } = await reRegistered.json();
    expect(next.id).not.toBe(original.id);
    expect(next).toMatchObject({ status: "ACTIVE", cancelledAt: null });

    now = EVENT_START; // An already-cancelled ID wins over the cutoff and never changes the new ID.
    const repeat = await cancel(app, original.id, cookieA);
    expect(repeat.status).toBe(409);
    expect(await repeat.json()).toEqual({ error: { code: "ALREADY_CANCELLED", message: "This registration is already cancelled." } });

    const restarted = await startApp(undefined, () => new Date(now));
    try {
      const mine = await myRegistrations(restarted, cookieA);
      expect(mine.status).toBe(200);
      expect((await mine.json()).data).toMatchObject([{ id: next.id, status: "ACTIVE", cancelledAt: null }, oldRecord]);
      expect(await prisma.registration.count({ where: { eventId: event.id } })).toBe(2);
      const roster = await readRoster();
      expect(roster.status).toBe(200);
      expect(await roster.json()).toEqual({ data: [{ registrationId: next.id, participantDisplayName: "Participant A", registeredAt: next.registeredAt, checkedInAt: null }] });
    } finally {
      await restarted.close();
    }
  });

  it("T-07 / AC-07: registers once, reads back via a new request, and 404s a missing event without a row", async () => {
    const event = await createEvent(5);

    const created = await register(app, event.id, cookieA);
    expect(created.status).toBe(201);
    expect(created.headers.get("cache-control")).toBe("no-store");
    const { data: registration } = await created.json();
    expect(registration).toEqual({
      id: expect.any(String),
      registeredAt: expect.stringMatching(/Z$/),
      status: "ACTIVE",
      cancelledAt: null,
      // Revised for F-06 (contract v1.0): EventSummary also carries the deadline, ACTIVE count and time-based isOpen.
      event: {
        id: event.id, title: "Workshop", description: "Intro", startsAt: "2026-12-01T02:00:00.000Z", location: "Hall A", capacity: 5,
        registrationClosesAt: null, activeCount: 1, isOpen: true,
      },
    });

    const readBack = await myRegistrations(app, cookieA);
    expect(readBack.headers.get("cache-control")).toBe("no-store");
    const { data: list } = await readBack.json();
    expect(list).toEqual([registration]);
    expect(await prisma.registration.findMany({ where: { participantId: participantA } })).toHaveLength(1);

    const missing = await register(app, MISSING_EVENT_ID, cookieA);
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ error: { code: "NOT_FOUND", message: "Event not found." } });
    const malformed = await register(app, "not-a-uuid", cookieA);
    expect(malformed.status).toBe(400);
    expect((await malformed.json()).error.code).toBe("VALIDATION_ERROR");
    expect(await prisma.registration.count()).toBe(1);
  });

  it("returns my registrations ordered registeredAt DESC, id DESC", async () => {
    const [first, second] = [await createEvent(5, "First"), await createEvent(5, "Second")];
    const older = await prisma.registration.create({ data: { eventId: first.id, participantId: participantA, registeredAt: new Date("2026-11-01T00:00:00Z") } });
    const newer = await prisma.registration.create({ data: { eventId: second.id, participantId: participantA, registeredAt: new Date("2026-11-02T00:00:00Z") } });
    expect(await ids(await myRegistrations(app, cookieA))).toEqual([newer.id, older.id]);
  });

  it("S2-T12: orders ACTIVE before newer CANCELLED records and breaks timestamp ties by id DESC", async () => {
    const activeEvent = await createEvent(5, "Active registration");
    const cancelledEvent = await createEvent(5, "Cancelled history");
    const activeTime = new Date("2026-11-01T00:00:00.000Z");
    const cancelledTime = new Date("2026-11-02T00:00:00.000Z");
    const lowActiveId = "10000000-0000-4000-8000-000000000001";
    const highActiveId = "20000000-0000-4000-8000-000000000002";
    const lowCancelledId = "30000000-0000-4000-8000-000000000003";
    const highCancelledId = "40000000-0000-4000-8000-000000000004";

    // ACTIVE rows must belong to different events; history can share an event.
    const secondActiveEvent = await createEvent(5, "Second active registration");
    await prisma.registration.create({ data: { id: lowActiveId, eventId: activeEvent.id, participantId: participantA, registeredAt: activeTime } });
    await prisma.registration.create({ data: { id: highActiveId, eventId: secondActiveEvent.id, participantId: participantA, registeredAt: activeTime } });
    for (const id of [lowCancelledId, highCancelledId]) {
      await prisma.registration.create({ data: { id, eventId: cancelledEvent.id, participantId: participantA, registeredAt: cancelledTime, status: "CANCELLED", cancelledAt: cancelledTime } });
    }

    const response = await myRegistrations(app, cookieA);
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(data.map((row: { id: string; status: string }) => ({ id: row.id, status: row.status }))).toEqual([
      { id: highActiveId, status: "ACTIVE" },
      { id: lowActiveId, status: "ACTIVE" },
      { id: highCancelledId, status: "CANCELLED" },
      { id: lowCancelledId, status: "CANCELLED" },
    ]);
  });

  it("S2-T10: the partial unique index allows history rows but rejects a second ACTIVE row", async () => {
    const event = await createEvent(5, "Partial unique");
    const first = await prisma.registration.create({ data: { eventId: event.id, participantId: participantA } });
    const duplicateError = await prisma.registration.create({ data: { eventId: event.id, participantId: participantA } }).catch(error => error);
    expect(duplicateError).toMatchObject({ code: "P2002" });
    expect(isDuplicateRegistrationViolation(duplicateError)).toBe(true);

    const primaryKeyError = await prisma.registration.create({
      data: { id: first.id, eventId: event.id, participantId: participantC },
    }).catch(error => error);
    expect(primaryKeyError).toMatchObject({ code: "P2002" });
    expect(isDuplicateRegistrationViolation(primaryKeyError)).toBe(false);

    const cancelledAt = new Date("2026-11-30T00:00:00.000Z");
    await prisma.registration.update({ where: { id: first.id }, data: { status: "CANCELLED", cancelledAt } });
    const reactivated = await prisma.registration.create({ data: { eventId: event.id, participantId: participantA } });
    await prisma.registration.update({ where: { id: reactivated.id }, data: { status: "CANCELLED", cancelledAt } });
    const secondCancelled = await prisma.registration.create({ data: { eventId: event.id, participantId: participantA, status: "CANCELLED", cancelledAt } });
    const active = await prisma.registration.create({ data: { eventId: event.id, participantId: participantA } });
    expect(reactivated.id).not.toBe(first.id);
    expect(active.status).toBe("ACTIVE");
    expect(secondCancelled.status).toBe("CANCELLED");
    expect(await prisma.registration.count({ where: { eventId: event.id, participantId: participantA, status: "CANCELLED" } })).toBe(3);

    const catalog = await prisma.$queryRaw<Array<{ indexname: string; predicate: string | null }>>`
      SELECT index_class.relname AS indexname, pg_get_expr(index_info.indpred, index_info.indrelid) AS predicate
      FROM pg_index AS index_info
      JOIN pg_class AS index_class ON index_class.oid = index_info.indexrelid
      WHERE index_info.indrelid = '"registrations"'::regclass
        AND index_class.relname IN (
          'registrations_active_eventId_participantId_key',
          'registrations_eventId_participantId_key'
        )`;
    expect(catalog).toHaveLength(1);
    expect(catalog[0].indexname).toBe("registrations_active_eventId_participantId_key");
    expect(catalog[0].predicate).toContain("status");
    expect(catalog[0].predicate).toContain("ACTIVE");
  });

  it("cancellation keeps foreign/missing IDs indistinguishable before body validation", async () => {
    const event = await createEvent(2, "No ownership leak");
    const created = await register(app, event.id, cookieA);
    const registration = (await created.json()).data;
    const missingId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

    const foreign = await cancel(app, registration.id, cookieB, { participantId: participantA });
    const missing = await cancel(app, missingId, cookieB, { participantId: participantA });
    expect(foreign.status).toBe(404);
    expect(await foreign.json()).toEqual(await missing.json());

    const invalidBody = await cancel(app, registration.id, cookieA, { participantId: participantB });
    expect(invalidBody.status).toBe(400);
    expect(await invalidBody.json()).toEqual({ error: { code: "VALIDATION_ERROR", message: "Request body must be an empty JSON object." } });
    expect(await prisma.registration.findUnique({ where: { id: registration.id } })).toMatchObject({ status: "ACTIVE", cancelledAt: null });

    const noBody = await cancel(app, registration.id, cookieA, {}, false);
    expect(noBody.status).toBe(400);
    expect(await prisma.registration.findUnique({ where: { id: registration.id } })).toMatchObject({ status: "ACTIVE", cancelledAt: null });
  });

  it("cancellation preserves auth/role before UUID validation", async () => {
    const anonymous = await cancel(app, "not-a-uuid");
    expect(anonymous.status).toBe(401);
    expect(await anonymous.json()).toMatchObject({ error: { code: "UNAUTHENTICATED" } });

    const organizer = await cancel(app, "not-a-uuid", cookieOrganizer);
    expect(organizer.status).toBe(403);
    expect(await organizer.json()).toMatchObject({ error: { code: "FORBIDDEN" } });

    const participant = await cancel(app, "not-a-uuid", cookieA);
    expect(participant.status).toBe(400);
    expect(await participant.json()).toEqual({ error: { code: "VALIDATION_ERROR", message: "Registration ID must be a UUID." } });
  });

  it("T-08 / AC-08: sequential and concurrent duplicates return ALREADY_REGISTERED without extra rows, even when full", async () => {
    const full = await createEvent(1, "Capacity one");
    expect((await register(app, full.id, cookieA)).status).toBe(201);
    const repeat = await register(app, full.id, cookieA);
    expect(repeat.status).toBe(409);
    expect((await repeat.json()).error.code).toBe("ALREADY_REGISTERED"); // duplicate wins over full
    expect(await prisma.registration.count({ where: { eventId: full.id } })).toBe(1);

    const other = await createEvent(3, "Concurrent pair");
    const pair = await Promise.all([register(app, other.id, cookieA), register(app, other.id, cookieA)]);
    const outcomes = await Promise.all(pair.map(async r => ({ status: r.status, code: r.status === 201 ? "CREATED" : (await r.json()).error.code })));
    expect(outcomes.map(o => o.status).sort()).toEqual([201, 409]);
    expect(outcomes.find(o => o.status === 409)?.code).toBe("ALREADY_REGISTERED");
    expect(await prisma.registration.count({ where: { eventId: other.id, participantId: participantA } })).toBe(1);
    expect(await prisma.registration.count({ where: { eventId: other.id } })).toBe(1); // no extra seat consumed
  });

  it("T-09 / AC-09: both requests contend on the same event row lock; exactly one 201 and one EVENT_FULL", async () => {
    // Capacity 2 with one existing registration from C → exactly one seat left for A and B.
    const event = await createEvent(2, "Last seat");
    const seeded = await prisma.registration.create({ data: { eventId: event.id, participantId: participantC } });

    const tag = `t09-${process.pid}-${Date.now()}`;
    const appA = await startApp(`${tag}-A`);
    const appB = await startApp(`${tag}-B`);
    const controller = new pg.Client({ connectionString: process.env.DATABASE_URL, application_name: `${tag}-controller` });
    const observer = new pg.Client({ connectionString: process.env.DATABASE_URL, application_name: `${tag}-observer` });
    let controllerOpen = false;

    try {
      await Promise.all([controller.connect(), observer.connect()]);
      const controllerPid: number = (await controller.query("SELECT pg_backend_pid() AS pid")).rows[0].pid;
      await controller.query("BEGIN");
      controllerOpen = true;
      const lockedRow = await controller.query(`SELECT ctid::text AS ctid FROM "events" WHERE "id" = $1 FOR UPDATE`, [event.id]);
      expect(lockedRow.rowCount).toBe(1);
      const [, page, tuple] = /^\((\d+),(\d+)\)$/.exec(lockedRow.rows[0].ctid)!;

      // Fire both registrations through the real route, each via its own app instance and session.
      const pendingA = register(appA, event.id, cookieA);
      const pendingB = register(appB, event.id, cookieB);

      // Instrumentation: wait until both request backends are blocked and their blocker chain reaches the controller.
      type Waiter = { pid: number; application_name: string; query: string; wait_event_type: string | null; blockers: number[] };
      let waiters: Waiter[] = [];
      let proven = false;
      const deadline = Date.now() + 4_000; // must stay below the service's 5s lock_timeout
      while (!proven && Date.now() < deadline) {
        waiters = (await observer.query<Waiter>(
          `SELECT pid, application_name, query, wait_event_type, pg_blocking_pids(pid) AS blockers
             FROM pg_stat_activity
            WHERE application_name IN ($1, $2) AND state = 'active'`,
          [`${tag}-A`, `${tag}-B`],
        )).rows;
        const byPid = new Map(waiters.map(w => [w.pid, w]));
        const reachesController = (start: Waiter) => {
          const seen = new Set<number>();
          const queue = [...start.blockers];
          while (queue.length) {
            const pid = queue.shift()!;
            if (pid === controllerPid) return true;
            if (seen.has(pid) || !byPid.has(pid)) continue; // only follow the queue of the two requests
            seen.add(pid);
            queue.push(...byPid.get(pid)!.blockers);
          }
          return false;
        };
        const apps = new Set(waiters.map(w => w.application_name));
        proven = waiters.length === 2 && apps.size === 2
          && waiters.every(w => w.wait_event_type === "Lock" && /FROM "events"[\s\S]*FOR UPDATE/.test(w.query) && reachesController(w));
        if (!proven) await new Promise(resolve => setTimeout(resolve, 25));
      }
      expect(proven, `Lock contention not proven. Observed waiters: ${JSON.stringify(waiters)}`).toBe(true);
      expect(new Set(waiters.map(w => w.pid)).size).toBe(2); // two distinct backend PIDs

      // Same event: the tuple lock queue is on the controller-locked events row (same ctid), held/awaited by A/B.
      const tupleLocks = (await observer.query<{ pid: number; granted: boolean }>(
        `SELECT l.pid, l.granted FROM pg_locks l
          WHERE l.locktype = 'tuple' AND l.relation = '"events"'::regclass AND l.page = $1 AND l.tuple = $2`,
        [Number(page), Number(tuple)],
      )).rows;
      const waiterPids = waiters.map(w => w.pid);
      expect(tupleLocks.length).toBeGreaterThan(0);
      expect(tupleLocks.every(l => waiterPids.includes(l.pid))).toBe(true);

      // Release the lock; neither request may have completed while it was held.
      await controller.query("ROLLBACK");
      controllerOpen = false;
      const responses = await Promise.all([pendingA, pendingB]);
      const outcomes = await Promise.all(responses.map(async (r, i) => ({ who: i === 0 ? "A" : "B", status: r.status, body: await r.json() })));

      expect(outcomes.map(o => o.status).sort()).toEqual([201, 409]);
      const winner = outcomes.find(o => o.status === 201)!;
      const loser = outcomes.find(o => o.status === 409)!;
      expect(loser.body).toEqual({ error: { code: "EVENT_FULL", message: "This event is full." } });

      const rows = await prisma.registration.findMany({ where: { eventId: event.id } });
      expect(rows).toHaveLength(event.capacity);
      expect(rows.map(r => r.id)).toContain(seeded.id);
      expect(rows.map(r => r.id)).toContain(winner.body.data.id);

      const retry = await register(loser.who === "A" ? appA : appB, event.id, loser.who === "A" ? cookieA : cookieB);
      expect(retry.status).toBe(409);
      expect((await retry.json()).error.code).toBe("EVENT_FULL");
      expect(await prisma.registration.count({ where: { eventId: event.id } })).toBe(event.capacity);
    } finally {
      if (controllerOpen) await controller.query("ROLLBACK").catch(() => undefined);
      await Promise.allSettled([controller.end(), observer.end(), appA.close(), appB.close()]);
    }
  }, 20_000);

  it("S2-T09 / S2-AC02 / S2-AC04: registration and capacity reduction contend on the Event lock; ACTIVE never exceeds capacity", async () => {
    // Capacity 2 with C already ACTIVE. A registers while the owner reduces capacity to 1 at the same time.
    // Either order is valid, but exactly one request may succeed and the committed state must satisfy ACTIVE <= capacity.
    const event = await createEvent(2, "Register vs reduce");
    await prisma.registration.create({ data: { eventId: event.id, participantId: participantC } });

    const tag = `s2t09-${process.pid}-${Date.now()}`;
    const appRegister = await startApp(`${tag}-register`);
    const appPatch = await startApp(`${tag}-patch`);
    const controller = new pg.Client({ connectionString: process.env.DATABASE_URL, application_name: `${tag}-controller` });
    const observer = new pg.Client({ connectionString: process.env.DATABASE_URL, application_name: `${tag}-observer` });
    let controllerOpen = false;

    try {
      await Promise.all([controller.connect(), observer.connect()]);
      const controllerPid: number = (await controller.query("SELECT pg_backend_pid() AS pid")).rows[0].pid;
      await controller.query("BEGIN");
      controllerOpen = true;
      expect((await controller.query(`SELECT 1 FROM "events" WHERE "id" = $1 FOR UPDATE`, [event.id])).rowCount).toBe(1);

      const pendingRegister = register(appRegister, event.id, cookieA);
      const pendingPatch = fetch(`${appPatch.origin}/api/events/${event.id}`, {
        method: "PATCH",
        headers: { Origin: appOrigin, "Content-Type": "application/json", Cookie: cookieOrganizer },
        body: JSON.stringify({ capacity: 1 }),
      });

      // Prove both requests are blocked on the shared Event row lock before releasing it.
      type Waiter = { pid: number; application_name: string; query: string; wait_event_type: string | null; blockers: number[] };
      let waiters: Waiter[] = [];
      const deadline = Date.now() + 4_000; // below the service's 5s lock_timeout
      // Each request must be waiting on the controller: directly, or behind the other request in the
      // same Event tuple-lock queue (PostgreSQL reports the queued waiter as blocked by the first one).
      const reachesController = (start: Waiter) => {
        const byPid = new Map(waiters.map(w => [w.pid, w]));
        const seen = new Set<number>();
        const queue = [...start.blockers];
        while (queue.length) {
          const pid = queue.shift()!;
          if (pid === controllerPid) return true;
          if (seen.has(pid) || !byPid.has(pid)) continue;
          seen.add(pid);
          queue.push(...byPid.get(pid)!.blockers);
        }
        return false;
      };
      const blockedOnEvent = () => waiters.length === 2
        && new Set(waiters.map(w => w.application_name)).size === 2
        && waiters.every(w => w.wait_event_type === "Lock" && /FROM "events"[\s\S]*FOR UPDATE/.test(w.query) && reachesController(w));
      while (Date.now() < deadline) {
        waiters = (await observer.query<Waiter>(
          `SELECT pid, application_name, query, wait_event_type, pg_blocking_pids(pid) AS blockers
             FROM pg_stat_activity WHERE application_name IN ($1, $2) AND state = 'active'`,
          [`${tag}-register`, `${tag}-patch`],
        )).rows;
        if (blockedOnEvent()) break;
        await new Promise(resolve => setTimeout(resolve, 25));
      }
      expect(blockedOnEvent(), `Lock contention not proven. Observed: ${JSON.stringify(waiters)}`).toBe(true);
      for (const name of [`${tag}-register`, `${tag}-patch`]) {
        const waiter = waiters.find(w => w.application_name === name);
        expect(waiter && reachesController(waiter), `${name} is not blocked by the controller's Event lock`).toBe(true);
      }

      await controller.query("ROLLBACK");
      controllerOpen = false;
      const [registerResponse, patchResponse] = await Promise.all([pendingRegister, pendingPatch]);
      const registerBody = await registerResponse.json();
      const patchBody = await patchResponse.json();
      const outcome = { register: registerResponse.status, patch: patchResponse.status };

      const saved = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      const active = await prisma.registration.count({ where: { eventId: event.id, status: "ACTIVE" } });
      expect(active).toBeLessThanOrEqual(saved.capacity);

      if (outcome.register === 201) {
        // Registration won the lock: the reduction must be refused and nothing changes.
        expect(outcome).toEqual({ register: 201, patch: 409 });
        expect(patchBody).toEqual({ error: { code: "CAPACITY_BELOW_ACTIVE", message: "Capacity cannot be lower than the number of active registrations." } });
        expect({ capacity: saved.capacity, active }).toEqual({ capacity: 2, active: 2 });
      } else {
        // Reduction won the lock: the registration must find the event full and add no row.
        expect(outcome).toEqual({ register: 409, patch: 200 });
        expect(registerBody).toEqual({ error: { code: "EVENT_FULL", message: "This event is full." } });
        expect(patchBody.data).toMatchObject({ capacity: 1, activeCount: 1 });
        expect({ capacity: saved.capacity, active }).toEqual({ capacity: 1, active: 1 });
      }
    } finally {
      if (controllerOpen) await controller.query("ROLLBACK").catch(() => undefined);
      await Promise.allSettled([controller.end(), observer.end(), appRegister.close(), appPatch.close()]);
    }
  }, 20_000);

  it("S2-AC01 / S2-AC04 concurrency: cancellation and capacity reduction contend on the Event lock; ACTIVE never exceeds capacity", async () => {
    // Capacity 2 with A and B ACTIVE. A cancels while the owner reduces capacity to 1 at the same time.
    // Cancellation is valid in either order. The reduction succeeds only if the cancellation committed first.
    const event = await createEvent(2, "Cancel vs reduce");
    const target = await prisma.registration.create({ data: { eventId: event.id, participantId: participantA } });
    await prisma.registration.create({ data: { eventId: event.id, participantId: participantB } });

    const tag = `cancelcap-${process.pid}-${Date.now()}`;
    const appCancel = await startApp(`${tag}-cancel`);
    const appPatch = await startApp(`${tag}-patch`);
    const controller = new pg.Client({ connectionString: process.env.DATABASE_URL, application_name: `${tag}-controller` });
    const observer = new pg.Client({ connectionString: process.env.DATABASE_URL, application_name: `${tag}-observer` });
    let controllerOpen = false;

    try {
      await Promise.all([controller.connect(), observer.connect()]);
      const controllerPid: number = (await controller.query("SELECT pg_backend_pid() AS pid")).rows[0].pid;
      await controller.query("BEGIN");
      controllerOpen = true;
      expect((await controller.query(`SELECT 1 FROM "events" WHERE "id" = $1 FOR UPDATE`, [event.id])).rowCount).toBe(1);

      const pendingCancel = cancel(appCancel, target.id, cookieA);
      const pendingPatch = fetch(`${appPatch.origin}/api/events/${event.id}`, {
        method: "PATCH",
        headers: { Origin: appOrigin, "Content-Type": "application/json", Cookie: cookieOrganizer },
        body: JSON.stringify({ capacity: 1 }),
      });

      // Both requests must be waiting on the controller's Event lock: directly, or queued behind each other.
      type Waiter = { pid: number; application_name: string; query: string; wait_event_type: string | null; blockers: number[] };
      let waiters: Waiter[] = [];
      const reachesController = (start: Waiter) => {
        const byPid = new Map(waiters.map(w => [w.pid, w]));
        const seen = new Set<number>();
        const queue = [...start.blockers];
        while (queue.length) {
          const pid = queue.shift()!;
          if (pid === controllerPid) return true;
          if (seen.has(pid) || !byPid.has(pid)) continue;
          seen.add(pid);
          queue.push(...byPid.get(pid)!.blockers);
        }
        return false;
      };
      const blockedOnEvent = () => waiters.length === 2
        && new Set(waiters.map(w => w.application_name)).size === 2
        && waiters.every(w => w.wait_event_type === "Lock" && /FROM "events"[\s\S]*FOR UPDATE/.test(w.query) && reachesController(w));
      const deadline = Date.now() + 4_000; // below the service's 5s lock_timeout
      while (Date.now() < deadline) {
        waiters = (await observer.query<Waiter>(
          `SELECT pid, application_name, query, wait_event_type, pg_blocking_pids(pid) AS blockers
             FROM pg_stat_activity WHERE application_name IN ($1, $2) AND state = 'active'`,
          [`${tag}-cancel`, `${tag}-patch`],
        )).rows;
        if (blockedOnEvent()) break;
        await new Promise(resolve => setTimeout(resolve, 25));
      }
      expect(blockedOnEvent(), `Lock contention not proven. Observed: ${JSON.stringify(waiters)}`).toBe(true);
      for (const name of [`${tag}-cancel`, `${tag}-patch`]) {
        const waiter = waiters.find(w => w.application_name === name);
        expect(waiter && reachesController(waiter), `${name} is not blocked by the controller's Event lock`).toBe(true);
      }

      await controller.query("ROLLBACK");
      controllerOpen = false;
      const [cancelResponse, patchResponse] = await Promise.all([pendingCancel, pendingPatch]);
      const cancelBody = await cancelResponse.json();
      const patchBody = await patchResponse.json();

      // The cancellation never depends on capacity, so it succeeds in either order.
      expect(cancelResponse.status).toBe(200);
      expect(cancelBody.data).toMatchObject({ id: target.id, status: "CANCELLED" });

      const saved = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      const active = await prisma.registration.count({ where: { eventId: event.id, status: "ACTIVE" } });
      expect(active).toBe(1);
      expect(active).toBeLessThanOrEqual(saved.capacity);

      if (patchResponse.status === 200) {
        // Cancellation won the lock: the reduction saw one ACTIVE row and was allowed.
        expect(patchBody.data).toMatchObject({ capacity: 1, activeCount: 1 });
        expect(saved.capacity).toBe(1);
      } else {
        // Reduction won the lock: it saw two ACTIVE rows and was refused without writing.
        expect(patchResponse.status).toBe(409);
        expect(patchBody).toEqual({ error: { code: "CAPACITY_BELOW_ACTIVE", message: "Capacity cannot be lower than the number of active registrations." } });
        expect(saved.capacity).toBe(2);
      }
    } finally {
      if (controllerOpen) await controller.query("ROLLBACK").catch(() => undefined);
      await Promise.allSettled([controller.end(), observer.end(), appCancel.close(), appPatch.close()]);
    }
  }, 20_000);

  // Third planned Sprint 2 concurrency pair (contract v1.0; Issue #55): registration vs cancellation.
  // The lock order between the two waiters is not controlled, so each case lists every outcome the
  // contract allows and checks the invariants that must hold in either order.
  it.each([
    {
      label: "another participant registers for the last seat while A cancels",
      registrant: "B" as const,
      allowed: [
        { cancel: 200, register: 201, registerCode: null, active: ["B"] },          // cancel committed first: seat freed
        { cancel: 200, register: 409, registerCode: "EVENT_FULL", active: [] },      // register locked first: still full
      ],
    },
    {
      label: "A re-registers while cancelling the same registration",
      registrant: "A" as const,
      allowed: [
        { cancel: 200, register: 201, registerCode: null, active: ["A"] },                // cancel first: new ACTIVE row for A
        { cancel: 200, register: 409, registerCode: "ALREADY_REGISTERED", active: [] },   // register first: duplicate, then cancelled
      ],
    },
  ])("S2-AC01 / S2-AC02 concurrency: registration vs cancellation on the Event lock — $label", async ({ registrant, allowed }) => {
    // Capacity 1 and A already ACTIVE, so the event is full until A's cancellation commits.
    const event = await createEvent(1, "Register vs cancel");
    const target = await prisma.registration.create({ data: { eventId: event.id, participantId: participantA } });
    const registrantId = registrant === "A" ? participantA : participantB;
    const registrantCookie = registrant === "A" ? cookieA : cookieB;

    const tag = `regcancel-${registrant}-${process.pid}-${Date.now()}`;
    const appCancel = await startApp(`${tag}-cancel`);
    const appRegister = await startApp(`${tag}-register`);
    const controller = new pg.Client({ connectionString: process.env.DATABASE_URL, application_name: `${tag}-controller` });
    const observer = new pg.Client({ connectionString: process.env.DATABASE_URL, application_name: `${tag}-observer` });
    let controllerOpen = false;

    try {
      await Promise.all([controller.connect(), observer.connect()]);
      const controllerPid: number = (await controller.query("SELECT pg_backend_pid() AS pid")).rows[0].pid;
      await controller.query("BEGIN");
      controllerOpen = true;
      expect((await controller.query(`SELECT 1 FROM "events" WHERE "id" = $1 FOR UPDATE`, [event.id])).rowCount).toBe(1);

      const pendingCancel = cancel(appCancel, target.id, cookieA);
      const pendingRegister = register(appRegister, event.id, registrantCookie);

      // Both requests must be waiting on the controller's Event lock: directly, or queued behind each other.
      type Waiter = { pid: number; application_name: string; query: string; wait_event_type: string | null; blockers: number[] };
      let waiters: Waiter[] = [];
      const reachesController = (start: Waiter) => {
        const byPid = new Map(waiters.map(w => [w.pid, w]));
        const seen = new Set<number>();
        const queue = [...start.blockers];
        while (queue.length) {
          const pid = queue.shift()!;
          if (pid === controllerPid) return true;
          if (seen.has(pid) || !byPid.has(pid)) continue;
          seen.add(pid);
          queue.push(...byPid.get(pid)!.blockers);
        }
        return false;
      };
      const isBlocked = (name: string) => {
        const waiter = waiters.find(w => w.application_name === name);
        return Boolean(waiter && waiter.wait_event_type === "Lock" && /FROM "events"[\s\S]*FOR UPDATE/.test(waiter.query) && reachesController(waiter));
      };
      const names = [`${tag}-cancel`, `${tag}-register`];
      const deadline = Date.now() + 4_000; // below the service's 5 s lock_timeout
      while (Date.now() < deadline) {
        waiters = (await observer.query<Waiter>(
          `SELECT pid, application_name, query, wait_event_type, pg_blocking_pids(pid) AS blockers
             FROM pg_stat_activity WHERE application_name = ANY($1) AND state = 'active'`,
          [names],
        )).rows;
        if (names.every(isBlocked)) break;
        await new Promise(resolve => setTimeout(resolve, 25));
      }
      for (const name of names) {
        expect(isBlocked(name), `${name} is not blocked by the controller Event lock: ${JSON.stringify(waiters)}`).toBe(true);
      }

      await controller.query("ROLLBACK");
      controllerOpen = false;
      const [cancelResponse, registerResponse] = await Promise.all([pendingCancel, pendingRegister]);
      const cancelBody = await cancelResponse.json();
      const registerBody = await registerResponse.json();

      const rows = await prisma.registration.findMany({ where: { eventId: event.id }, select: { id: true, participantId: true, status: true } });
      const activeOwners = rows.filter(row => row.status === "ACTIVE").map(row => (row.participantId === participantA ? "A" : "B")).sort();
      const observed = {
        cancel: cancelResponse.status,
        register: registerResponse.status,
        registerCode: registerResponse.status === 201 ? null : registerBody.error.code,
        active: activeOwners,
      };
      expect(allowed, `unexpected outcome ${JSON.stringify(observed)}`).toContainEqual(observed);

      // Invariants in every order: the target row is CANCELLED and kept as history, ACTIVE never exceeds
      // capacity, and no participant has more than one ACTIVE row for the event.
      expect(cancelBody.data).toMatchObject({ id: target.id, status: "CANCELLED" });
      expect(rows.find(row => row.id === target.id)?.status).toBe("CANCELLED");
      expect(activeOwners.length).toBeLessThanOrEqual(event.capacity);
      expect(new Set(activeOwners).size).toBe(activeOwners.length);
      if (observed.register === 201) {
        expect(registerBody.data.id).not.toBe(target.id);
        expect(rows.find(row => row.id === registerBody.data.id)).toMatchObject({ participantId: registrantId, status: "ACTIVE" });
      }
    } finally {
      if (controllerOpen) await controller.query("ROLLBACK").catch(() => undefined);
      await Promise.allSettled([controller.end(), observer.end(), appCancel.close(), appRegister.close()]);
    }
  }, 20_000);

  it("T-10 / AC-10: denies anonymous/organizer/spoofing and keeps each participant's rows owner-scoped", async () => {
    const [eventA, eventB, target] = [await createEvent(5, "A's event"), await createEvent(5, "B's event"), await createEvent(5, "Target")];
    const regA = (await (await register(app, eventA.id, cookieA)).json()).data;
    const regB = (await (await register(app, eventB.id, cookieB)).json()).data;
    const snapshotA = [regA.id];
    const snapshotB = [regB.id];
    const rowsBefore = await prisma.registration.count();

    const anonymous = await register(app, target.id);
    expect(anonymous.status).toBe(401);
    expect((await anonymous.json()).error.code).toBe("UNAUTHENTICATED");
    const asOrganizer = await register(app, target.id, cookieOrganizer);
    expect(asOrganizer.status).toBe(403);
    expect((await asOrganizer.json()).error.code).toBe("FORBIDDEN");

    expect(await ids(await myRegistrations(app, cookieB))).toEqual(snapshotB);
    const spoofBody = await register(app, target.id, cookieB, { participantId: participantA });
    expect(spoofBody.status).toBe(400);
    expect((await spoofBody.json()).error.code).toBe("VALIDATION_ERROR");
    const spoofQuery = await register(app, target.id, cookieB, {}, `?participantId=${participantA}`);
    expect(spoofQuery.status).toBe(400);
    const readOther = await myRegistrations(app, cookieB, `?participantId=${participantA}`);
    expect(readOther.status).toBe(400);
    const readOtherBody = await readOther.text();
    expect(readOtherBody).not.toContain(regA.id);

    expect(await prisma.registration.count()).toBe(rowsBefore);
    expect(await prisma.registration.count({ where: { eventId: target.id } })).toBe(0);

    const bAfter = await myRegistrations(app, cookieB);
    const bText = await bAfter.clone().text();
    expect(await ids(bAfter)).toEqual(snapshotB);
    for (const leaked of [regA.id, eventA.id, participantA, "participant-a@example.test", "Participant A"]) expect(bText).not.toContain(leaked);
    expect(await ids(await myRegistrations(app, cookieA))).toEqual(snapshotA);

    expect((await myRegistrations(app)).status).toBe(401);
    expect((await myRegistrations(app, cookieOrganizer)).status).toBe(403);
    expect(await ids(await myRegistrations(app, cookieC))).toEqual([]); // C has none; isolation is proven by A/B above
  });

  it("T-12 / AC-07: registration persists across an app restart against the same database", async () => {
    const event = await createEvent(3, "Persistent");
    const before = (await (await register(app, event.id, cookieA)).json()).data;

    const first = await startApp();
    expect(await ids(await myRegistrations(first, cookieA))).toEqual([before.id]);
    await first.close(); // stop the app process' server and its DB pool

    const restarted = await startApp(); // fresh client + server, no seeding
    try {
      const { data } = await (await myRegistrations(restarted, cookieA)).json();
      expect(data).toEqual([before]);
      const events = await (await fetch(`${restarted.origin}/api/events`, { headers: { Cookie: cookieA } })).json();
      expect(events.data.map((e: { id: string }) => e.id)).toContain(event.id);
      const roster = await fetch(`${restarted.origin}/api/organizer/events/${event.id}/registrations`, { headers: { Cookie: cookieOrganizer } });
      expect(roster.status).toBe(200);
      expect(await roster.json()).toEqual({ data: [{ registrationId: before.id, participantDisplayName: "Participant A", registeredAt: before.registeredAt, checkedInAt: null }] });
    } finally {
      await restarted.close();
    }
  });
});

describe("Sprint 1 F-03 — database failures are not disguised", () => {
  let app: RunningApp;
  afterEach(async () => {
    if (app) await app.close();
  });

  it("returns 500 INTERNAL_ERROR with no-store when an unexpected DB error occurs", async () => {
    app = await startApp();
    const failing = new Proxy(app.prisma, {
      get(target, property) {
        if (property === "$transaction" || property === "registration") {
          return () => { throw new Error("Simulated registration database failure"); };
        }
        return Reflect.get(target, property);
      },
    });
    const server = createServer(createApp({ prisma: failing, appOrigin, secureCookies: false }));
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected a loopback test server address.");
    try {
      const user = await app.prisma.user.create({ data: { email: `failing-${Date.now()}@example.test`, displayName: "Failing", role: Role.PARTICIPANT, passwordHash } });
      const cookie = `sid=${(await createSession(app.prisma, user.id)).token}`;
      const failingApp = { origin: `http://127.0.0.1:${address.port}`, prisma: failing, close: async () => undefined } as RunningApp;
      for (const response of [await register(failingApp, MISSING_EVENT_ID, cookie), await myRegistrations(failingApp, cookie)]) {
        expect(response.status).toBe(500);
        expect(response.headers.get("cache-control")).toBe("no-store");
        const body = await response.json();
        expect(body.error.code).toBe("INTERNAL_ERROR");
        expect(JSON.stringify(body)).not.toMatch(/Simulated|SELECT|registration database/);
      }
    } finally {
      await new Promise<void>((resolve, reject) => server.close(error => (error ? reject(error) : resolve())));
    }
  });
});
