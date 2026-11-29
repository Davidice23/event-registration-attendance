import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import type { MyRegistration } from "../api/registrations";
import { RegistrationCard } from "./MyRegistrations";

const registration: MyRegistration = {
  id: "registration-1",
  registeredAt: "2026-11-20T10:00:00.000Z",
  status: "ACTIVE",
  cancelledAt: null,
  event: { id: "event-1", title: "Workshop", description: "Details", startsAt: "2026-12-20T10:00:00.000Z", location: "Room", capacity: 10, registrationClosesAt: null, activeCount: 1, isOpen: true },
};

describe("registration history", () => {
  it("labels an active registration as registered", () => {
    const html = renderToStaticMarkup(createElement(RegistrationCard, { registration }));
    expect(html).toContain("สมัครแล้ว");
    expect(html).not.toContain("ยกเลิกแล้ว");
  });

  it("labels cancelled history and shows its cancellation time", () => {
    const html = renderToStaticMarkup(createElement(RegistrationCard, { registration: { ...registration, status: "CANCELLED", cancelledAt: "2026-11-21T10:00:00.000Z" } }));
    expect(html).toContain("ยกเลิกแล้ว");
    expect(html).toContain("ยกเลิกเมื่อ");
    expect(html).not.toContain("สมัครแล้ว");
  });
});
