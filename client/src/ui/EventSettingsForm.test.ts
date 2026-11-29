import { afterEach, describe, expect, it, vi } from "vitest";
import { buildSettingsChange, describeSettingsError, isUncertainSettingsOutcome, toBangkokLocalInput } from "./EventSettingsForm";
import { SettingsOutcomeUnknownError, updateEventSettings, type EventSummary } from "../api/events";
import { AuthApiError } from "../api/auth";

const event: EventSummary = {
  id: "0b8f6c2e-1d3a-4e5f-9a7b-2c4d6e8f0a1b", title: "Workshop", description: "Intro", startsAt: "2026-12-20T03:00:00.000Z",
  location: "Hall", capacity: 5, registrationClosesAt: "2026-12-19T10:00:00.000Z", activeCount: 2, isOpen: true,
};

afterEach(() => vi.unstubAllGlobals());

describe("F-06 organizer settings form", () => {
  it("shows the stored deadline in Bangkok time and sends only changed fields", () => {
    expect(toBangkokLocalInput(event.registrationClosesAt)).toBe("2026-12-19T17:00");
    expect(toBangkokLocalInput(null)).toBe("");
    expect(buildSettingsChange(event, "5", "2026-12-19T17:00")).toEqual({});
    expect(buildSettingsChange(event, "8", "2026-12-19T17:00")).toEqual({ capacity: 8 });
    expect(buildSettingsChange(event, "5", "2026-12-20T09:00")).toEqual({ registrationClosesAt: "2026-12-20T02:00:00.000Z" });
    expect(buildSettingsChange(event, "5", "")).toEqual({ registrationClosesAt: null });
  });

  it("maps server rejections to Thai messages and treats network failures as uncertain", () => {
    expect(describeSettingsError(new AuthApiError("x", "CAPACITY_BELOW_ACTIVE"))).toContain("ไม่น้อยกว่าจำนวนผู้ที่สมัครอยู่");
    expect(describeSettingsError(new AuthApiError("x", "EVENT_STARTED"))).toContain("กิจกรรมเริ่มแล้ว");
    expect(describeSettingsError(new AuthApiError("x", "VALIDATION_ERROR", { registrationClosesAt: "bad" }))).toContain("เวลาปิดรับ");
    expect(describeSettingsError(new TypeError("Failed to fetch"))).toContain("ไม่แน่ใจ");
  });

  it("sends one PATCH with only the changed fields", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { ...event, capacity: 8 } }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(updateEventSettings(event.id, { capacity: 8 })).resolves.toMatchObject({ capacity: 8 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(`/api/events/${event.id}`, expect.objectContaining({ method: "PATCH", body: JSON.stringify({ capacity: 8 }) }));
  });

  it.each([
    ["503", () => Promise.resolve(new Response(JSON.stringify({ error: { code: "TEMPORARILY_UNAVAILABLE", message: "x" } }), { status: 503 }))],
    ["500", () => Promise.resolve(new Response(JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "x" } }), { status: 500 }))],
    ["network failure", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["unreadable 200", () => Promise.resolve(new Response("not json", { status: 200 }))],
  ])("treats %s as an uncertain outcome: one PATCH, reload instead of retry", async (_label, reply) => {
    const fetchMock = vi.fn().mockImplementation(reply);
    vi.stubGlobal("fetch", fetchMock);
    const cause = await updateEventSettings(event.id, { capacity: 8 }).catch(error => error);
    expect(cause).toBeInstanceOf(SettingsOutcomeUnknownError);
    expect(isUncertainSettingsOutcome(cause)).toBe(true);
    expect(describeSettingsError(cause)).toContain("โหลดรายการใหม่");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps 4xx business rejections as definite answers that do not trigger a reload", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { code: "CAPACITY_BELOW_ACTIVE", message: "x" } }), { status: 409 })));
    const cause = await updateEventSettings(event.id, { capacity: 1 }).catch(error => error);
    expect(cause).toBeInstanceOf(AuthApiError);
    expect(cause.code).toBe("CAPACITY_BELOW_ACTIVE");
    expect(isUncertainSettingsOutcome(cause)).toBe(false);
  });
});
