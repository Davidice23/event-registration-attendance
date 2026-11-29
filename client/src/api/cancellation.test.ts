import { afterEach, describe, expect, it, vi } from "vitest";
import { cancelRegistration, UnknownOutcomeError } from "./registrations";

const REGISTRATION_ID = "12345678-1234-4234-8234-123456789012";
const registration = {
  id: REGISTRATION_ID,
  registeredAt: "2026-11-20T10:00:00.000Z",
  status: "CANCELLED",
  cancelledAt: "2026-11-21T10:00:00.000Z",
  event: { id: "event-1", title: "Workshop", description: "Details", startsAt: "2026-12-20T10:00:00.000Z", location: "Room", capacity: 10 },
};

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

afterEach(() => vi.unstubAllGlobals());

describe("cancelRegistration", () => {
  it("sends exactly one POST with an empty JSON object and returns the cancelled record", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { data: registration }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(cancelRegistration(REGISTRATION_ID)).resolves.toEqual(registration);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(`/api/my/registrations/${REGISTRATION_ID}/cancel`, expect.objectContaining({
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
    }));
  });

  it.each([
    [409, "ALREADY_CANCELLED"],
    [409, "REGISTRATION_CLOSED"],
    [404, "NOT_FOUND"],
    [401, "UNAUTHENTICATED"],
    [403, "FORBIDDEN"],
  ])("surfaces %i %s to the caller without repeating the mutation", async (status, code) => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(status, { error: { code, message: "rejected" } }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(cancelRegistration(REGISTRATION_ID)).rejects.toMatchObject({ name: "AuthApiError", code });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("marks a lost connection as an unknown outcome and never retries", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);
    await expect(cancelRegistration(REGISTRATION_ID)).rejects.toBeInstanceOf(UnknownOutcomeError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("marks a 503 response as an unknown outcome and never retries", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(503, { error: { code: "TEMPORARILY_UNAVAILABLE", message: "retry later" } }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(cancelRegistration(REGISTRATION_ID)).rejects.toBeInstanceOf(UnknownOutcomeError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("marks an unreadable success response as an unknown outcome and never retries", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("not json", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(cancelRegistration(REGISTRATION_ID)).rejects.toBeInstanceOf(UnknownOutcomeError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["missing data", {}],
    ["wrong registration id", { data: { ...registration, id: "different-registration" } }],
    ["still active", { data: { ...registration, status: "ACTIVE", cancelledAt: null } }],
    ["missing cancellation timestamp", { data: { ...registration, cancelledAt: null } }],
  ])("marks a 200 response with %s as unknown and never retries", async (_label, body) => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, body));
    vi.stubGlobal("fetch", fetchMock);
    await expect(cancelRegistration(REGISTRATION_ID)).rejects.toBeInstanceOf(UnknownOutcomeError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
