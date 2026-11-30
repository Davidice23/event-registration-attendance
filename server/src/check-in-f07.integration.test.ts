import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
import pg from "pg";
import { createApp } from "./app.js";
import { createSession } from "./auth/service.js";
import { createPrismaClient } from "./db.js";
import { Role, type PrismaClient } from "./generated/prisma/client.js";

// Sprint 3 F-07 — organizer check-in (contract docs/sprints/sprint-3/f07-f08-contract.md v1.0; Issue #66).
describe("Sprint 3 F-07 — Check-in API (PostgreSQL)", () => {
  let server: Server;
  let origin: string;
  let prisma: PrismaClient;
  let organizerA: string;
  let participants: string[];
  let cookieA: string;
  let cookieB: string;
  let cookieParticipant: string;
  const appOrigin = "http://127.0.0.1:5173";
  const HOUR = 60 * 60 * 1000;
  const T = new Date("2026-12-10T00:00:00.000Z");
  const at = (offsetMs: number) => new Date(T.getTime() + offsetMs);
  const STARTS_AT = at(48 * HOUR);
  let now = T;
  const passwordHash = "$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHQ$RdescudvJCsgqlfreOJRomJKitBgyAzG0qnqvsjfAZU";
  const MISSING_ID = "9f1c2d3e-4b5a-4c6d-8e7f-0a1b2c3d4e5f";
  const REGISTRATION_NOT_FOUND = { error: { code: "NOT_FOUND", message: "Registration not found." } };

  function checkIn(eventId: string, registrationId: string, cookie?: string, body: unknown = {}) {
    return fetch(`${origin}/api/organizer/events/${eventId}/registrations/${registrationId}/check-in`, {
      method: "POST",
      headers: { Origin: appOrigin, "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
      body: JSON.stringify(body),
    });
  }

  async function roster(eventId: string) {
    const response = await fetch(`${origin}/api/organizer/events/${eventId}/registrations`, { headers: { Cookie: cookieA } });
    expect(response.status).toBe(200);
    return (await response.json()).data as Array<Record<string, unknown>>;
  }

  async function createEvent(title = "Check-in workshop") {
    return prisma.event.create({
      data: { organizerId: organizerA, title, description: "Intro", startsAt: STARTS_AT, location: "Hall A", capacity: 5 },
    });
  }

  let registeredOffset = 0;
  async function register(eventId: string, participantId: string) {
    // Distinct registeredAt values keep the roster order (registeredAt ASC, id ASC) deterministic.
    registeredOffset += 1;
    return prisma.registration.create({ data: { eventId, participantId, registeredAt: at(registeredOffset * 1000) } });
  }

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL must be supplied by the guarded integration runner.");
    prisma = createPrismaClient();
    server = createServer(createApp({ prisma, appOrigin, secureCookies: false, clock: () => now }));
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected a loopback test server address.");
    origin = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    if (server) await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    if (prisma) await prisma.$disconnect();
  });

  beforeEach(async () => {
    now = T;
    await prisma.registration.deleteMany();
    await prisma.session.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    const [a, b, ...ps] = await Promise.all([
      prisma.user.create({ data: { email: "f07-organizer-a@example.test", displayName: "Organizer A", role: Role.ORGANIZER, passwordHash } }),
      prisma.user.create({ data: { email: "f07-organizer-b@example.test", displayName: "Organizer B", role: Role.ORGANIZER, passwordHash } }),
      ...[1, 2].map(n => prisma.user.create({ data: { email: `f07-participant-${n}@example.test`, displayName: `Participant ${n}`, role: Role.PARTICIPANT, passwordHash } })),
    ]);
    organizerA = a.id;
    participants = ps.map(p => p.id);
    cookieA = `sid=${(await createSession(prisma, organizerA)).token}`;
    cookieB = `sid=${(await createSession(prisma, b.id)).token}`;
    cookieParticipant = `sid=${(await createSession(prisma, participants[0])).token}`;
  });

  it("S3-T01 / S3-AC01: check-in is refused 1 ms before startsAt and accepted exactly at startsAt with the server time", async () => {
    const event = await createEvent();
    const registration = await register(event.id, participants[0]);

    now = new Date(STARTS_AT.getTime() - 1);
    const early = await checkIn(event.id, registration.id, cookieA);
    expect(early.status).toBe(409);
    expect(early.headers.get("cache-control")).toBe("no-store");
    expect(await early.json()).toEqual({ error: { code: "EVENT_NOT_STARTED", message: "This event has not started yet." } });
    expect((await roster(event.id))[0]).toMatchObject({ registrationId: registration.id, checkedInAt: null });

    now = STARTS_AT;
    const onTime = await checkIn(event.id, registration.id, cookieA);
    expect(onTime.status).toBe(200);
    expect(onTime.headers.get("cache-control")).toBe("no-store");
    expect(await onTime.json()).toEqual({ data: { registrationId: registration.id, checkedInAt: STARTS_AT.toISOString() } });
  });

  it("S3-T02 / S3-AC01: the roster shows checkedInAt (null until checked in) and keeps it on a new request", async () => {
    const event = await createEvent();
    const first = await register(event.id, participants[0]);
    const second = await register(event.id, participants[1]);

    const before = await roster(event.id);
    expect(Object.keys(before[0]).sort()).toEqual(["checkedInAt", "participantDisplayName", "registeredAt", "registrationId"]);
    expect(before.map(entry => entry.checkedInAt)).toEqual([null, null]);

    now = at(49 * HOUR);
    expect((await checkIn(event.id, first.id, cookieA)).status).toBe(200);
    now = at(50 * HOUR);
    const after = await roster(event.id);
    expect(after).toEqual([
      expect.objectContaining({ registrationId: first.id, checkedInAt: at(49 * HOUR).toISOString() }),
      expect.objectContaining({ registrationId: second.id, checkedInAt: null }),
    ]);
  });

  it("S3-T03 / S3-AC02: a repeated check-in returns 200 with the original time and writes nothing new", async () => {
    const event = await createEvent();
    const registration = await register(event.id, participants[0]);

    now = at(49 * HOUR);
    const first = await checkIn(event.id, registration.id, cookieA);
    expect(first.status).toBe(200);
    const original = (await first.json()).data.checkedInAt;
    expect(original).toBe(at(49 * HOUR).toISOString());

    now = at(51 * HOUR);
    const repeat = await checkIn(event.id, registration.id, cookieA);
    expect(repeat.status).toBe(200);
    expect(await repeat.json()).toEqual({ data: { registrationId: registration.id, checkedInAt: original } });
    expect((await roster(event.id))[0]).toMatchObject({ checkedInAt: original });
  });

  it("S3-T04 / S3-AC03: auth, role and ownership are enforced; another owner's event is indistinguishable from a missing one", async () => {
    const event = await createEvent();
    const registration = await register(event.id, participants[0]);
    now = STARTS_AT;

    const cases: Array<[string, string | undefined, number]> = [
      ["anonymous", undefined, 401],
      ["participant", cookieParticipant, 403],
      ["other organizer", cookieB, 404],
    ];
    for (const [label, cookie, status] of cases) {
      const response = await checkIn(event.id, registration.id, cookie);
      expect({ label, status: response.status, cache: response.headers.get("cache-control") }).toEqual({ label, status, cache: "no-store" });
    }

    const otherOwner = await checkIn(event.id, registration.id, cookieB);
    const missingEvent = await checkIn(MISSING_ID, registration.id, cookieA);
    expect(missingEvent.status).toBe(404);
    expect(await otherOwner.json()).toEqual(await missingEvent.json());

    const badEvent = await checkIn("not-a-uuid", registration.id, cookieA);
    expect(badEvent.status).toBe(400);
    expect(await badEvent.json()).toEqual({ error: { code: "VALIDATION_ERROR", message: "Event ID must be a UUID." } });
    const badRegistration = await checkIn(event.id, "not-a-uuid", cookieA);
    expect(badRegistration.status).toBe(400);
    expect(await badRegistration.json()).toEqual({ error: { code: "VALIDATION_ERROR", message: "Registration ID must be a UUID." } });

    expect((await roster(event.id))[0]).toMatchObject({ checkedInAt: null });
  });

  it("S3-T05 / S3-AC03: missing, other-event and CANCELLED registrations get the same 404 before the body is checked", async () => {
    const event = await createEvent("Mine");
    const otherEvent = await createEvent("Also mine");
    const active = await register(event.id, participants[0]);
    const elsewhere = await register(otherEvent.id, participants[1]);
    const cancelled = await prisma.registration.create({
      data: { eventId: event.id, participantId: participants[1], status: "CANCELLED", cancelledAt: T },
    });
    now = STARTS_AT;

    for (const [label, registrationId] of [["missing", MISSING_ID], ["other event", elsewhere.id], ["cancelled", cancelled.id]] as const) {
      const response = await checkIn(event.id, registrationId, cookieA, { unexpected: true });
      expect({ label, status: response.status, body: await response.json() }).toEqual({ label, status: 404, body: REGISTRATION_NOT_FOUND });
    }

    const otherOwnerBadBody = await checkIn(event.id, active.id, cookieB, { participantId: participants[0] });
    expect(otherOwnerBadBody.status).toBe(404);
    expect(await otherOwnerBadBody.json()).toEqual(REGISTRATION_NOT_FOUND);

    const badBody = await checkIn(event.id, active.id, cookieA, { checkedInAt: "2026-12-12T00:00:00Z" });
    expect(badBody.status).toBe(400);
    expect(await badBody.json()).toEqual({ error: { code: "VALIDATION_ERROR", message: "Request body must be an empty JSON object." } });

    expect(await roster(event.id)).toEqual([expect.objectContaining({ registrationId: active.id, checkedInAt: null })]);
  });

  // ---- Concurrency (S3-T07, S3-T08): extra app instances share the mutable test clock `now`. ----

  async function startApp(applicationName: string) {
    const url = new URL(process.env.DATABASE_URL!);
    url.searchParams.set("application_name", applicationName);
    const client = createPrismaClient(url.href);
    const instance: Server = createServer(createApp({ prisma: client, appOrigin, secureCookies: false, clock: () => now }));
    await new Promise<void>(resolve => instance.listen(0, "127.0.0.1", resolve));
    const address = instance.address();
    if (!address || typeof address === "string") throw new Error("Expected a loopback test server address.");
    return {
      origin: `http://127.0.0.1:${address.port}`,
      close: async () => {
        await new Promise<void>((resolve, reject) => instance.close(error => error ? reject(error) : resolve()));
        await client.$disconnect();
      },
    };
  }

  /**
   * Holds the Event row lock from a controller connection. `proveBlocked` waits until every named app backend
   * is blocked on it (directly, or queued behind the other request in the same tuple-lock queue).
   */
  async function holdEventLock(eventId: string, names: string[]) {
    const controller = new pg.Client({ connectionString: process.env.DATABASE_URL, application_name: `${names[0]}-controller` });
    const observer = new pg.Client({ connectionString: process.env.DATABASE_URL, application_name: `${names[0]}-observer` });
    await Promise.all([controller.connect(), observer.connect()]);
    const controllerPid: number = (await controller.query("SELECT pg_backend_pid() AS pid")).rows[0].pid;
    await controller.query("BEGIN");
    expect((await controller.query(`SELECT 1 FROM "events" WHERE "id" = $1 FOR UPDATE`, [eventId])).rowCount).toBe(1);
    let released = false;
    const release = async () => {
      if (released) return;
      released = true;
      await controller.query("ROLLBACK").catch(() => undefined);
      await Promise.allSettled([controller.end(), observer.end()]);
    };

    type Waiter = { pid: number; application_name: string; query: string; wait_event_type: string | null; blockers: number[] };
    const proveBlocked = async () => {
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
    };
    return { proveBlocked, release };
  }

  function postCheckIn(appOriginUrl: string, eventId: string, registrationId: string) {
    return fetch(`${appOriginUrl}/api/organizer/events/${eventId}/registrations/${registrationId}/check-in`, {
      method: "POST",
      headers: { Origin: appOrigin, "Content-Type": "application/json", Cookie: cookieA },
      body: "{}",
    });
  }

  it("S3-T07 / S3-AC02: two concurrent check-ins of one registration both answer 200 with a single checkedInAt", async () => {
    const event = await createEvent("Concurrent check-in");
    const registration = await register(event.id, participants[0]);
    now = STARTS_AT;
    const tag = `s3t07-${process.pid}-${Date.now()}`;
    const appA = await startApp(`${tag}-a`);
    const appB = await startApp(`${tag}-b`);
    const lock = await holdEventLock(event.id, [`${tag}-a`, `${tag}-b`]);
    try {
      const pendingA = postCheckIn(appA.origin, event.id, registration.id);
      const pendingB = postCheckIn(appB.origin, event.id, registration.id);
      await lock.proveBlocked();

      now = at(49 * HOUR); // the clock is read after the lock, so the first writer stores this time
      await lock.release();
      const responses = await Promise.all([pendingA, pendingB]);
      const bodies = await Promise.all(responses.map(r => r.json()));
      expect(responses.map(r => r.status)).toEqual([200, 200]);
      expect(bodies[0]).toEqual({ data: { registrationId: registration.id, checkedInAt: at(49 * HOUR).toISOString() } });
      expect(bodies[1]).toEqual(bodies[0]);
      expect((await roster(event.id))[0]).toMatchObject({ registrationId: registration.id, checkedInAt: at(49 * HOUR).toISOString() });
    } finally {
      await lock.release();
      await Promise.allSettled([appA.close(), appB.close()]);
    }
  }, 20_000);

  // Lock order between the two waiters is not controlled, so each case lists every outcome the contract allows:
  // - at startsAt: cancellation is closed whichever goes first, and check-in succeeds on the still-ACTIVE row.
  // - 1 ms before: cancellation succeeds whichever goes first; check-in gets EVENT_NOT_STARTED if it locks first,
  //   or the same 404 as any CANCELLED registration if the cancellation committed first.
  it.each([
    { label: "released at startsAt", releaseOffsetMs: 0, cancel: [[409, "REGISTRATION_CLOSED"]], checkIn: [[200, null]], finalStatus: "ACTIVE", checkedIn: true },
    { label: "released 1 ms before startsAt", releaseOffsetMs: -1, cancel: [[200, null]], checkIn: [[409, "EVENT_NOT_STARTED"], [404, "NOT_FOUND"]], finalStatus: "CANCELLED", checkedIn: false },
  ] as Array<{ label: string; releaseOffsetMs: number; cancel: Array<[number, string | null]>; checkIn: Array<[number, string | null]>; finalStatus: string; checkedIn: boolean }>)("S3-T08 / S3-AC03: check-in vs cancellation waiting on the Event lock ($label) never leaves a checked-in CANCELLED row", async ({ releaseOffsetMs, cancel: allowedCancel, checkIn: allowedCheckIn, finalStatus, checkedIn }) => {
    const event = await createEvent("Check-in vs cancel");
    const registration = await register(event.id, participants[0]);
    now = new Date(STARTS_AT.getTime() - 10); // both requests arrive before startsAt
    const tag = `s3t08-${process.pid}-${Date.now()}`;
    const appCheckIn = await startApp(`${tag}-checkin`);
    const appCancel = await startApp(`${tag}-cancel`);
    const lock = await holdEventLock(event.id, [`${tag}-checkin`, `${tag}-cancel`]);
    try {
      const pendingCheckIn = postCheckIn(appCheckIn.origin, event.id, registration.id);
      const pendingCancel = fetch(`${appCancel.origin}/api/my/registrations/${registration.id}/cancel`, {
        method: "POST",
        headers: { Origin: appOrigin, "Content-Type": "application/json", Cookie: cookieParticipant },
        body: "{}",
      });
      await lock.proveBlocked();

      // Both services read the clock after the lock, so the time at release decides both outcomes in either order.
      now = new Date(STARTS_AT.getTime() + releaseOffsetMs);
      await lock.release();
      const [checkInResponse, cancelResponse] = await Promise.all([pendingCheckIn, pendingCancel]);
      const outcome = async (response: Response): Promise<[number, string | null]> =>
        [response.status, response.status >= 400 ? (await response.json()).error.code : null];
      const cancelOutcome = await outcome(cancelResponse);
      const checkInOutcome = await outcome(checkInResponse);
      expect(allowedCancel, `unexpected cancellation outcome ${JSON.stringify(cancelOutcome)}`).toContainEqual(cancelOutcome);
      expect(allowedCheckIn, `unexpected check-in outcome ${JSON.stringify(checkInOutcome)}`).toContainEqual(checkInOutcome);

      const saved = await prisma.registration.findUniqueOrThrow({ where: { id: registration.id } });
      expect({ status: saved.status, checkedIn: saved.checkedInAt !== null }).toEqual({ status: finalStatus, checkedIn });
      // Invariant in every order: no CANCELLED registration of this event carries a check-in time.
      expect(await prisma.registration.count({ where: { eventId: event.id, status: "CANCELLED", checkedInAt: { not: null } } })).toBe(0);
    } finally {
      await lock.release();
      await Promise.allSettled([appCheckIn.close(), appCancel.close()]);
    }
  }, 20_000);
});
