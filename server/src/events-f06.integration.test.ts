import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
import { createApp } from "./app.js";
import { createSession } from "./auth/service.js";
import { createPrismaClient } from "./db.js";
import { Role, type PrismaClient } from "./generated/prisma/client.js";

// Sprint 2 F-06 — registration deadline and capacity management (S2-AC03 / S2-AC04 / S2-AC05 / S2-AC06).
describe("Sprint 2 F-06 — Deadline & Capacity Management API", () => {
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
  const T = new Date("2026-11-15T00:00:00.000Z");
  const at = (offsetMs: number) => new Date(T.getTime() + offsetMs);
  const STARTS_AT = at(48 * HOUR);
  let now = T;
  const passwordHash = "$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHQ$RdescudvJCsgqlfreOJRomJKitBgyAzG0qnqvsjfAZU";
  const MISSING_EVENT_ID = "9f1c2d3e-4b5a-4c6d-8e7f-0a1b2c3d4e5f";

  function send(method: string, path: string, body: unknown, cookie?: string) {
    return fetch(`${origin}${path}`, {
      method,
      headers: { Origin: appOrigin, "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
      body: JSON.stringify(body),
    });
  }

  async function createEvent(capacity = 5, activeRegistrations = 0) {
    const event = await prisma.event.create({
      data: { organizerId: organizerA, title: "Workshop", description: "Intro", startsAt: STARTS_AT, location: "Hall A", capacity },
    });
    for (const participantId of participants.slice(0, activeRegistrations)) {
      await prisma.registration.create({ data: { eventId: event.id, participantId } });
    }
    return event;
  }

  async function organizerEvent(eventId: string) {
    const response = await fetch(`${origin}/api/organizer/events`, { headers: { Cookie: cookieA } });
    expect(response.status).toBe(200);
    const { data } = await response.json() as { data: Array<Record<string, unknown>> };
    return data.find(event => event.id === eventId);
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
      prisma.user.create({ data: { email: "f06-organizer-a@example.test", displayName: "Organizer A", role: Role.ORGANIZER, passwordHash } }),
      prisma.user.create({ data: { email: "f06-organizer-b@example.test", displayName: "Organizer B", role: Role.ORGANIZER, passwordHash } }),
      ...[1, 2, 3].map(n => prisma.user.create({ data: { email: `f06-participant-${n}@example.test`, displayName: `Participant ${n}`, role: Role.PARTICIPANT, passwordHash } })),
    ]);
    organizerA = a.id;
    participants = ps.map(p => p.id);
    cookieA = `sid=${(await createSession(prisma, organizerA)).token}`;
    cookieB = `sid=${(await createSession(prisma, b.id)).token}`;
    cookieParticipant = `sid=${(await createSession(prisma, participants[0])).token}`;
  });

  it("S2-T06: POST /events stores an optional registrationClosesAt and exposes deadline fields on reads", async () => {
    const closesAt = at(30 * HOUR).toISOString();
    const response = await send("POST", "/api/events", { title: "Workshop", description: "Intro", startsAt: STARTS_AT.toISOString(), location: "Hall A", capacity: 2, registrationClosesAt: closesAt }, cookieA);
    expect(response.status).toBe(201);
    const { data: created } = await response.json();
    expect(created).toMatchObject({ registrationClosesAt: closesAt, activeCount: 0, isOpen: true });

    const withoutDeadline = await send("POST", "/api/events", { title: "No deadline", description: "Intro", startsAt: STARTS_AT.toISOString(), location: "Hall A", capacity: 2 }, cookieA);
    expect(withoutDeadline.status).toBe(201);
    expect((await withoutDeadline.json()).data).toMatchObject({ registrationClosesAt: null, isOpen: true });

    const invalid = await send("POST", "/api/events", { title: "Late deadline", description: "Intro", startsAt: STARTS_AT.toISOString(), location: "Hall A", capacity: 2, registrationClosesAt: at(48 * HOUR + 1).toISOString() }, cookieA);
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).error.fields).toHaveProperty("registrationClosesAt");
    expect(await prisma.event.count()).toBe(2);
  });

  it("S2-T07 / S2-AC04: capacity may equal ACTIVE count but not go below it; rejection writes nothing", async () => {
    const event = await createEvent(5, 3);

    const equal = await send("PATCH", `/api/events/${event.id}`, { capacity: 3 }, cookieA);
    expect(equal.status).toBe(200);
    expect(equal.headers.get("cache-control")).toBe("no-store");
    expect((await equal.json()).data).toMatchObject({ id: event.id, capacity: 3, activeCount: 3, registrationClosesAt: null });

    const below = await send("PATCH", `/api/events/${event.id}`, { capacity: 2 }, cookieA);
    expect(below.status).toBe(409);
    expect((await below.json()).error.code).toBe("CAPACITY_BELOW_ACTIVE");
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).capacity).toBe(3);
  });

  it("S2-T07 / S2-AC06: activeCount and the capacity floor ignore CANCELLED history", async () => {
    const event = await createEvent(5, 2);
    for (const participantId of participants) {
      await prisma.registration.create({ data: { eventId: event.id, participantId, status: "CANCELLED", cancelledAt: T } });
    }
    expect(await organizerEvent(event.id)).toMatchObject({ capacity: 5, activeCount: 2 });

    const reduced = await send("PATCH", `/api/events/${event.id}`, { capacity: 2 }, cookieA);
    expect(reduced.status).toBe(200);
    expect((await reduced.json()).data).toMatchObject({ capacity: 2, activeCount: 2 });
  });

  it("S2-T07 / S2-AC04: a PATCH with one failing rule saves neither field (atomic)", async () => {
    const event = await createEvent(5, 3);
    const response = await send("PATCH", `/api/events/${event.id}`, { capacity: 2, registrationClosesAt: at(30 * HOUR).toISOString() }, cookieA);
    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe("CAPACITY_BELOW_ACTIVE");
    expect(await organizerEvent(event.id)).toMatchObject({ capacity: 5, registrationClosesAt: null });
  });

  it("S2-T06 / S2-AC03: owner sets, reopens and clears the deadline before the event starts", async () => {
    const event = await createEvent(5);
    const closesAt = at(10 * HOUR).toISOString();
    const set = await send("PATCH", `/api/events/${event.id}`, { registrationClosesAt: closesAt }, cookieA);
    expect(set.status).toBe(200);
    expect((await set.json()).data).toMatchObject({ registrationClosesAt: closesAt, isOpen: true });

    now = at(10 * HOUR); // exactly at the cutoff: closed
    expect(await organizerEvent(event.id)).toMatchObject({ registrationClosesAt: closesAt, isOpen: false });

    const reopened = await send("PATCH", `/api/events/${event.id}`, { registrationClosesAt: at(20 * HOUR).toISOString() }, cookieA);
    expect(reopened.status).toBe(200);
    expect((await reopened.json()).data).toMatchObject({ isOpen: true });

    const cleared = await send("PATCH", `/api/events/${event.id}`, { registrationClosesAt: null }, cookieA);
    expect(cleared.status).toBe(200);
    expect((await cleared.json()).data).toMatchObject({ registrationClosesAt: null, isOpen: true });

    const pastDeadline = await send("PATCH", `/api/events/${event.id}`, { registrationClosesAt: at(10 * HOUR).toISOString() }, cookieA);
    expect(pastDeadline.status).toBe(400);
    expect((await pastDeadline.json()).error.fields).toHaveProperty("registrationClosesAt");
  });

  it("S2-T07 / S2-AC03: at startsAt a well-formed PATCH is rejected with EVENT_STARTED and nothing changes", async () => {
    const event = await createEvent(5);
    now = STARTS_AT;
    const response = await send("PATCH", `/api/events/${event.id}`, { capacity: 10, registrationClosesAt: at(10 * HOUR).toISOString() }, cookieA);
    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe("EVENT_STARTED");
    expect(await organizerEvent(event.id)).toMatchObject({ capacity: 5, registrationClosesAt: null, isOpen: false });
  });

  it("S2-T06: PATCH collects every field error and rejects an empty body", async () => {
    const event = await createEvent(5);
    const many = await send("PATCH", `/api/events/${event.id}`, { capacity: 0, registrationClosesAt: "2026-11-16T09:00:00", title: "x" }, cookieA);
    expect(many.status).toBe(400);
    const { error } = await many.json();
    expect(error).toMatchObject({ code: "VALIDATION_ERROR", message: "Event details are invalid." });
    expect(Object.keys(error.fields).sort()).toEqual(["capacity", "registrationClosesAt", "title"]);

    const empty = await send("PATCH", `/api/events/${event.id}`, {}, cookieA);
    expect(empty.status).toBe(400);
    expect((await empty.json()).error.fields).toHaveProperty("body");
    expect(await organizerEvent(event.id)).toMatchObject({ capacity: 5, registrationClosesAt: null });
  });

  it("S2-T08 / S2-AC05: only the owning Organizer can PATCH; other owners get 404 even for an invalid body", async () => {
    const event = await createEvent(5);
    const cases: Array<[string, string | undefined, unknown, number]> = [
      ["anonymous", undefined, { capacity: 9 }, 401],
      ["participant", cookieParticipant, { capacity: 9 }, 403],
      ["other organizer", cookieB, { capacity: 9 }, 404],
      ["other organizer, invalid body", cookieB, { capacity: 0 }, 404],
    ];
    for (const [label, cookie, body, status] of cases) {
      const response = await send("PATCH", `/api/events/${event.id}`, body, cookie);
      expect({ label, status: response.status }).toEqual({ label, status });
    }

    const missing = await send("PATCH", `/api/events/${MISSING_EVENT_ID}`, { capacity: 9 }, cookieA);
    expect(missing.status).toBe(404);
    const otherOwnerBody = await (await send("PATCH", `/api/events/${event.id}`, { capacity: 9 }, cookieB)).json();
    expect(otherOwnerBody).toEqual(await missing.json());

    const badId = await send("PATCH", "/api/events/not-a-uuid", { capacity: 9 }, cookieA);
    expect(badId.status).toBe(400);
    expect((await badId.json()).error.code).toBe("VALIDATION_ERROR");

    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).capacity).toBe(5);
  });
});
