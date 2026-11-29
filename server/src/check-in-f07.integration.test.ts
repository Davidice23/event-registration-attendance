import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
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
});
