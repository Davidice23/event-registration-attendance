import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getAttendanceSummary } from "./roster";
import { AttendanceSummaryView } from "../ui/OrganizerRoster";

const eventId = "0b8f6c2e-1d3a-4e5f-9a7b-2c4d6e8f0a1b";
const empty = { eventId, capacity: 5, activeRegistrations: 0, checkedIn: 0, notCheckedIn: 0 };
const three = { eventId, capacity: 5, activeRegistrations: 3, checkedIn: 2, notCheckedIn: 1 };

afterEach(() => vi.unstubAllGlobals());

describe("F-08 attendance summary", () => {
  it.each([empty, three])("reads the owner's summary once with the event ID", async data => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(getAttendanceSummary(eventId)).resolves.toEqual(data);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(`/api/organizer/events/${eventId}/attendance-summary`);
  });

  it("reports the server error without retrying", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { code: "NOT_FOUND", message: "Event not found." } }), { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(getAttendanceSummary(eventId)).rejects.toMatchObject({ name: "AuthApiError", code: "NOT_FOUND" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not display an inconsistent response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { ...three, notCheckedIn: 2 } }), { status: 200 })));
    await expect(getAttendanceSummary(eventId)).rejects.toThrow("Invalid attendance summary response.");
  });

  it.each([empty, three])("renders all four actual values including zero", data => {
    const html = renderToStaticMarkup(createElement(AttendanceSummaryView, { summary: data, loading: false, error: null }));
    expect(html).toContain(`<dt>ผู้ลงทะเบียน ACTIVE</dt><dd>${data.activeRegistrations}</dd>`);
    expect(html).toContain(`<dt>เช็กชื่อแล้ว</dt><dd>${data.checkedIn}</dd>`);
    expect(html).toContain(`<dt>ยังไม่เช็กชื่อ</dt><dd>${data.notCheckedIn}</dd>`);
    expect(html).toContain(`<dt>ที่นั่ง</dt><dd>${data.capacity}</dd>`);
  });

  it("keeps the last counts visible during refresh and explains loading", () => {
    const loading = renderToStaticMarkup(createElement(AttendanceSummaryView, { summary: three, loading: true, error: null }));
    expect(loading).toContain("กำลังอัปเดตสรุปการเข้าร่วม");
    expect(loading).toContain(`<dd>${three.checkedIn}</dd>`);
    expect(loading).toContain('aria-busy="true"');
  });

  it("keeps last known counts visible with an explicit refresh error", () => {
    const error = renderToStaticMarkup(createElement(AttendanceSummaryView, { summary: three, loading: false, error: "โหลดสรุปไม่สำเร็จ" }));
    expect(error).toContain("โหลดสรุปไม่สำเร็จ");
    expect(error).toContain('role="alert"');
    expect(error).toContain(`<dd>${three.checkedIn}</dd>`);
  });
});
