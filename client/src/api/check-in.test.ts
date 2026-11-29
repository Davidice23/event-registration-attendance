import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthApiError } from "./auth";
import { CheckInOutcomeUnknownError, checkInRegistration } from "./roster";
import { describeCheckInFailure } from "../ui/OrganizerRoster";

const EVENT_ID = "0b8f6c2e-1d3a-4e5f-9a7b-2c4d6e8f0a1b";
const REGISTRATION_ID = "12345678-1234-4234-8234-123456789012";
const URL = `/api/organizer/events/${EVENT_ID}/registrations/${REGISTRATION_ID}/check-in`;

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

afterEach(() => vi.unstubAllGlobals());

describe("F-07 checkInRegistration", () => {
  it("sends exactly one POST with {} and returns the server time", async () => {
    const data = { registrationId: REGISTRATION_ID, checkedInAt: "2027-01-15T03:00:00.000Z" };
    const fetchMock = vi.fn().mockResolvedValue(json(200, { data }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(checkInRegistration(EVENT_ID, REGISTRATION_ID)).resolves.toEqual(data);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(URL, expect.objectContaining({ method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }));
  });

  it.each([
    [409, "EVENT_NOT_STARTED", false],
    [404, "NOT_FOUND", true],
    [401, "UNAUTHENTICATED", false],
    [403, "FORBIDDEN", false],
  ])("keeps %i %s as a definite answer (reload=%s) without repeating the POST", async (status, code, reload) => {
    const fetchMock = vi.fn().mockResolvedValue(json(status, { error: { code, message: "x" } }));
    vi.stubGlobal("fetch", fetchMock);
    const cause = await checkInRegistration(EVENT_ID, REGISTRATION_ID).catch(error => error);
    expect(cause).toBeInstanceOf(AuthApiError);
    expect(cause.code).toBe(code);
    expect(describeCheckInFailure(cause).reload).toBe(reload);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["503", () => Promise.resolve(json(503, { error: { code: "TEMPORARILY_UNAVAILABLE", message: "x" } }))],
    ["500", () => Promise.resolve(json(500, { error: { code: "INTERNAL_ERROR", message: "x" } }))],
    ["network failure", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["unreadable 200", () => Promise.resolve(new Response("not json", { status: 200 }))],
    ["mismatched 200", () => Promise.resolve(json(200, { data: { registrationId: "other", checkedInAt: "2027-01-15T03:00:00.000Z" } }))],
  ])("treats %s as an unknown outcome: one POST, reload, no retry", async (_label, reply) => {
    const fetchMock = vi.fn().mockImplementation(reply);
    vi.stubGlobal("fetch", fetchMock);
    const cause = await checkInRegistration(EVENT_ID, REGISTRATION_ID).catch(error => error);
    expect(cause).toBeInstanceOf(CheckInOutcomeUnknownError);
    expect(describeCheckInFailure(cause)).toMatchObject({ reload: true, text: expect.stringContaining("ไม่แน่ใจ") });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
