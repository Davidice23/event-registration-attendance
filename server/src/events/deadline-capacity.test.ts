import { describe, expect, it } from "vitest";
import * as service from "./service.js";

// Sprint 2 F-06 (S2-AC03 / S2-AC04 / S2-AC07): registration deadline and capacity rules.
// Fixed clock T; startsAt is always after T + 24h so BR-06 (Lab 7) stays satisfied.
const T = new Date("2026-11-15T00:00:00.000Z");
const HOUR = 60 * 60 * 1000;
const at = (offsetMs: number) => new Date(T.getTime() + offsetMs).toISOString();
const STARTS_AT = at(48 * HOUR);
const valid = { title: "Workshop", description: "Intro", startsAt: STARTS_AT, location: "Hall A", capacity: 10 };

type Fields = Record<string, string> | undefined;
type UpdateResult = { value?: { capacity?: number; registrationClosesAt?: string | null }; fields?: Fields };
type UpdateValidator = (body: unknown, context: { now: Date; startsAt: Date }) => UpdateResult;

function validateUpdateEvent(body: unknown, context: { now: Date; startsAt: Date }): UpdateResult {
  const fn = (service as unknown as { validateUpdateEvent?: UpdateValidator }).validateUpdateEvent;
  if (typeof fn !== "function") throw new Error("validateUpdateEvent is not implemented (F-06)");
  return fn(body, context);
}

const beforeStart = { now: T, startsAt: new Date(STARTS_AT) };

describe("S2-T06 F-06 POST /events registrationClosesAt validation", () => {
  it("accepts an omitted or null deadline as no override (effective cutoff = startsAt)", () => {
    expect(service.validateCreateEvent(valid, T).value).toMatchObject({ registrationClosesAt: null });
    expect(service.validateCreateEvent({ ...valid, registrationClosesAt: null }, T).value).toMatchObject({ registrationClosesAt: null });
  });

  it("accepts a deadline in (now, startsAt], including exactly startsAt", () => {
    expect(service.validateCreateEvent({ ...valid, registrationClosesAt: at(24 * HOUR) }, T).value)
      .toMatchObject({ registrationClosesAt: at(24 * HOUR) });
    expect(service.validateCreateEvent({ ...valid, registrationClosesAt: STARTS_AT }, T).value)
      .toMatchObject({ registrationClosesAt: STARTS_AT });
  });

  it.each([
    ["offset-less", "2026-11-16T09:00:00"],
    ["not a date", "tomorrow"],
    ["impossible calendar date", "2026-02-30T10:00:00Z"],
    ["non-string", 1_700_000_000_000],
    ["equal to now", at(0)],
    ["before now", at(-1)],
    ["after startsAt", at(48 * HOUR + 1)],
  ])("rejects a %s deadline with a field error", (_label, registrationClosesAt) => {
    const result = service.validateCreateEvent({ ...valid, registrationClosesAt }, T);
    expect(result.value).toBeUndefined();
    expect(result.fields?.registrationClosesAt).toEqual(expect.any(String));
    expect(result.fields?.registrationClosesAt).not.toBe("Unexpected field.");
  });

  it("S2-AC07: keeps the BR-06 lead-time message unchanged while also reporting the deadline", () => {
    const result = service.validateCreateEvent({ ...valid, startsAt: at(24 * HOUR - 1), registrationClosesAt: "bad" }, T);
    expect(result.fields).toMatchObject({
      startsAt: "Must be at least 24 hours after the current server time.",
      registrationClosesAt: expect.any(String),
    });
    expect(result.fields?.registrationClosesAt).not.toBe("Unexpected field.");
  });
});

describe("S2-T06 / S2-T07 F-06 PATCH /events/:id body validation", () => {
  it("accepts capacity alone, deadline alone, both, and null to clear the deadline", () => {
    expect(validateUpdateEvent({ capacity: 3 }, beforeStart).value).toEqual({ capacity: 3 });
    expect(validateUpdateEvent({ registrationClosesAt: at(30 * HOUR) }, beforeStart).value).toEqual({ registrationClosesAt: at(30 * HOUR) });
    expect(validateUpdateEvent({ capacity: 2_147_483_647, registrationClosesAt: null }, beforeStart).value)
      .toEqual({ capacity: 2_147_483_647, registrationClosesAt: null });
  });

  it.each([
    ["empty object", {}],
    ["array", [{ capacity: 3 }]],
    ["null body", null],
  ])("rejects an %s with a body error", (_label, body) => {
    const result = validateUpdateEvent(body, beforeStart);
    expect(result.value).toBeUndefined();
    expect(result.fields).toHaveProperty("body");
  });

  it("rejects unknown fields, including owner spoofing and immutable event fields", () => {
    const result = validateUpdateEvent({ capacity: 3, organizerId: "spoof", title: "Renamed" }, beforeStart);
    expect(result.value).toBeUndefined();
    expect(result.fields).toMatchObject({ organizerId: "Unexpected field.", title: "Unexpected field." });
  });

  it.each([0, -1, 1.5, "3", null, 2_147_483_648])("rejects capacity %s", capacity => {
    expect(validateUpdateEvent({ capacity }, beforeStart).fields).toHaveProperty("capacity");
  });

  it("collects every field error in one result instead of stopping at the first", () => {
    const result = validateUpdateEvent({ capacity: 0, registrationClosesAt: "2026-11-16T09:00:00", extra: true }, beforeStart);
    expect(result.value).toBeUndefined();
    expect(Object.keys(result.fields ?? {}).sort()).toEqual(["capacity", "extra", "registrationClosesAt"]);
  });

  it("S2-T06: before start, a deadline must satisfy now < deadline <= startsAt", () => {
    expect(validateUpdateEvent({ registrationClosesAt: at(0) }, beforeStart).fields).toHaveProperty("registrationClosesAt");
    expect(validateUpdateEvent({ registrationClosesAt: at(1) }, beforeStart).value).toEqual({ registrationClosesAt: at(1) });
    expect(validateUpdateEvent({ registrationClosesAt: STARTS_AT }, beforeStart).value).toEqual({ registrationClosesAt: STARTS_AT });
    expect(validateUpdateEvent({ registrationClosesAt: at(48 * HOUR + 1) }, beforeStart).fields).toHaveProperty("registrationClosesAt");
  });

  it("S2-T07: once started, a well-formed deadline is not range-checked so the service can answer EVENT_STARTED", () => {
    const started = { now: new Date(STARTS_AT), startsAt: new Date(STARTS_AT) };
    expect(validateUpdateEvent({ registrationClosesAt: at(1) }, started).value).toEqual({ registrationClosesAt: at(1) });
    expect(validateUpdateEvent({ registrationClosesAt: "not-a-date" }, started).fields).toHaveProperty("registrationClosesAt");
  });
});
