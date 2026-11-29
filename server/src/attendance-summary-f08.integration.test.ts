import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import { createApp } from "./app.js";
import { createSession } from "./auth/service.js";
import { createPrismaClient } from "./db.js";
import { Role, type PrismaClient } from "./generated/prisma/client.js";

// F-08 contract v1.0: run only through the guarded runner against a dedicated test DB.
describe("Sprint 3 F-08 — attendance summary (PostgreSQL)", () => {
  let server: Server;
  let origin: string;
  let prisma: PrismaClient;
  let organizerId: string;
  let participants: string[];
  let cookieOwner: string;
  let cookieOther: string;
  let cookieParticipant: string;
  let userIds: string[] = [];
  let eventIds: string[] = [];
  let registrationOffset = 0;
  const appOrigin = "http://127.0.0.1:5173";
  const base = new Date("2026-12-10T00:00:00.000Z");
  const startsAt = new Date(base.getTime() + 48 * 60 * 60 * 1000);
  let now = base;
  const passwordHash = "$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHQ$RdescudvJCsgqlfreOJRomJKitBgyAzG0qnqvsjfAZU";
  const missingId = "9f1c2d3e-4b5a-4c6d-8e7f-0a1b2c3d4e5f";

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL must be supplied by the guarded integration runner.");
    prisma = createPrismaClient();
    server = createServer(createApp({ prisma, appOrigin, secureCookies: false, clock: () => now }));
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected a loopback test server address.");
    origin = `http://127.0.0.1:${address.port}`;
  });

  beforeEach(async () => {
    now = base;
    userIds = [];
    eventIds = [];
    registrationOffset = 0;
    const tag = randomUUID();
    const createUser = async (name: string, role: Role) => {
      const user = await prisma.user.create({ data: { email: `f08-${tag}-${name}@example.test`, displayName: name, role, passwordHash } });
      userIds.push(user.id);
      return user;
    };
    const owner = await createUser("owner", Role.ORGANIZER);
    const other = await createUser("other", Role.ORGANIZER);
    const ps = await Promise.all(Array.from({ length: 8 }, (_, i) => createUser(`participant-${i}`, Role.PARTICIPANT)));
    organizerId = owner.id;
    participants = ps.map(p => p.id);
    cookieOwner = `sid=${(await createSession(prisma, owner.id)).token}`;
    cookieOther = `sid=${(await createSession(prisma, other.id)).token}`;
    cookieParticipant = `sid=${(await createSession(prisma, participants[0])).token}`;
  });

  afterEach(async () => {
    // Only remove fixtures made by this suite; never wipe unrelated rows.
    if (eventIds.length) {
      await prisma.registration.deleteMany({ where: { eventId: { in: eventIds } } });
      await prisma.event.deleteMany({ where: { id: { in: eventIds } } });
    }
    if (userIds.length) {
      await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
  });

  afterAll(async () => {
    if (server) await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    if (prisma) await prisma.$disconnect();
  });

  async function createEvent(capacity = 8) {
    const event = await prisma.event.create({ data: { organizerId, title: "F-08 test", description: "Synthetic", startsAt, location: "Test room", capacity } });
    eventIds.push(event.id);
    return event;
  }

  async function register(eventId: string, participantId: string, cancelled = false) {
    registrationOffset += 1;
    return prisma.registration.create({ data: {
      eventId, participantId, registeredAt: new Date(base.getTime() + registrationOffset * 1000),
      ...(cancelled ? { status: "CANCELLED" as const, cancelledAt: base } : {}),
    } });
  }

  function summary(eventId: string, cookie?: string, query = "") {
    return fetch(`${origin}/api/organizer/events/${eventId}/attendance-summary${query}`, {
      headers: cookie ? { Cookie: cookie } : {},
    });
  }

  function checkIn(eventId: string, registrationId: string) {
    return fetch(`${origin}/api/organizer/events/${eventId}/registrations/${registrationId}/check-in`, {
      method: "POST", headers: { Origin: appOrigin, "Content-Type": "application/json", Cookie: cookieOwner }, body: "{}",
    });
  }

  it("S3-T09: counts ACTIVE registrations, excludes CANCELLED, and returns zeroes for an empty event", async () => {
    const event = await createEvent();
    const empty = await summary(event.id, cookieOwner);
    expect(empty.status).toBe(200);
    expect(empty.headers.get("cache-control")).toBe("no-store");
    expect(await empty.json()).toEqual({ data: { eventId: event.id, capacity: 8, activeRegistrations: 0, checkedIn: 0, notCheckedIn: 0 } });

    const active = await Promise.all(participants.slice(0, 3).map(id => register(event.id, id)));
    await register(event.id, participants[3], true);
    now = startsAt;
    for (const registration of active.slice(0, 2)) expect((await checkIn(event.id, registration.id)).status).toBe(200);
    const response = await summary(event.id, cookieOwner);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ data: { eventId: event.id, capacity: 8, activeRegistrations: 3, checkedIn: 2, notCheckedIn: 1 } });
  });

  it("S3-T10: enforces auth, role, UUID, query and ownership order with no-store and no existence leak", async () => {
    const event = await createEvent();
    const cases = [
      { label: "anonymous", id: event.id, cookie: undefined, query: "", status: 401 },
      { label: "participant", id: event.id, cookie: cookieParticipant, query: "", status: 403 },
      { label: "bad UUID", id: "not-a-uuid", cookie: cookieOwner, query: "", status: 400, body: { error: { code: "VALIDATION_ERROR", message: "Event ID must be a UUID." } } },
      { label: "unexpected query", id: event.id, cookie: cookieOwner, query: "?extra=1", status: 400, body: { error: { code: "VALIDATION_ERROR", message: "Query parameters are not accepted." } } },
      { label: "UUID before query", id: "not-a-uuid", cookie: cookieOwner, query: "?extra=1", status: 400, body: { error: { code: "VALIDATION_ERROR", message: "Event ID must be a UUID." } } },
      { label: "query before owner lookup", id: event.id, cookie: cookieOther, query: "?extra=1", status: 400, body: { error: { code: "VALIDATION_ERROR", message: "Query parameters are not accepted." } } },
    ];
    for (const testCase of cases) {
      const response = await summary(testCase.id, testCase.cookie, testCase.query);
      expect(response.status, testCase.label).toBe(testCase.status);
      expect(response.headers.get("cache-control"), testCase.label).toBe("no-store");
      if (testCase.body) expect(await response.json()).toEqual(testCase.body);
    }
    const other = await summary(event.id, cookieOther);
    const missing = await summary(missingId, cookieOwner);
    for (const response of [other, missing]) {
      expect(response.status).toBe(404);
      expect(response.headers.get("cache-control")).toBe("no-store");
    }
    const expected = { error: { code: "NOT_FOUND", message: "Event not found." } };
    expect(await other.json()).toEqual(expected);
    expect(await missing.json()).toEqual(expected);
    const owner = await summary(event.id, cookieOwner);
    expect(owner.status).toBe(200);
    expect(owner.headers.get("cache-control")).toBe("no-store");
    expect(await owner.json()).toEqual({ data: { eventId: event.id, capacity: 8, activeRegistrations: 0, checkedIn: 0, notCheckedIn: 0 } });
  });

  it("S3-T11: every concurrent summary is internally consistent while multiple check-ins run", async () => {
    const event = await createEvent();
    const registrations = await Promise.all(participants.map(id => register(event.id, id)));
    now = startsAt;

    // Issue all check-ins and reads concurrently, then wait for every request before asserting.
    const writes = registrations.map(row => checkIn(event.id, row.id));
    const reads = Array.from({ length: 24 }, () => summary(event.id, cookieOwner));
    const [writeResponses, readResponses] = await Promise.all([Promise.all(writes), Promise.all(reads)]);
    for (const response of writeResponses) expect(response.status).toBe(200);
    for (const response of readResponses) {
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
      const { data } = await response.json() as { data: { eventId: string; capacity: number; activeRegistrations: number; checkedIn: number; notCheckedIn: number } };
      expect(Object.keys(data).sort()).toEqual(["activeRegistrations", "capacity", "checkedIn", "eventId", "notCheckedIn"]);
      expect(data.eventId).toBe(event.id);
      expect(data.capacity).toBe(8);
      expect(data.activeRegistrations).toBe(8);
      expect(data.activeRegistrations).toBe(data.checkedIn + data.notCheckedIn);
      expect(data.checkedIn).toBeLessThanOrEqual(data.activeRegistrations);
      expect(data.checkedIn).toBeGreaterThanOrEqual(0);
      expect(data.notCheckedIn).toBeGreaterThanOrEqual(0);
    }
    const final = await summary(event.id, cookieOwner);
    expect(final.status).toBe(200);
    const active = await prisma.registration.count({ where: { eventId: event.id, status: "ACTIVE" } });
    const checked = await prisma.registration.count({ where: { eventId: event.id, status: "ACTIVE", checkedInAt: { not: null } } });
    expect(await final.json()).toEqual({ data: { eventId: event.id, capacity: 8, activeRegistrations: active, checkedIn: checked, notCheckedIn: active - checked } });
    expect(checked).toBe(registrations.length);
  }, 30_000);
});
