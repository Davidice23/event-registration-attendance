import { describe, expect, it } from "vitest";
import type { EventSummary } from "../api/events";
import { findOwnedEvent, rosterButtonLabel, rosterDocumentTitle, rosterHeading } from "./rosterContext";

const make = (id: string, title: string): EventSummary => ({
  id, title, description: "d", startsAt: "2027-01-15T03:00:00.000Z", location: "Hall", capacity: 5,
  registrationClosesAt: null, activeCount: 0, isOpen: true,
});
const workshop = make("0b8f6c2e-1d3a-4e5f-9a7b-2c4d6e8f0a1b", "Workshop A");
const seminar = make("1c9a7d3f-2e4b-4f60-8b8c-3d5e7f9a1b2c", "Seminar B");

describe("QA-6 roster names its event", () => {
  it("takes the event only from the organizer's own list and never guesses", () => {
    expect(findOwnedEvent([workshop, seminar], seminar.id)).toBe(seminar);
    // Another owner's event (or a stale link) is not in the owner-scoped list: no name is shown.
    expect(findOwnedEvent([workshop], seminar.id)).toBeNull();
    expect(findOwnedEvent([], workshop.id)).toBeNull();
  });

  it("puts the event title in the heading and tab title, with a generic fallback", () => {
    expect(rosterHeading(workshop)).toBe("รายชื่อผู้ลงทะเบียน: Workshop A");
    expect(rosterHeading(null)).toBe("รายชื่อผู้ลงทะเบียน");
    expect(rosterDocumentTitle(workshop, "App")).toBe("รายชื่อผู้ลงทะเบียน: Workshop A – App");
    expect(rosterDocumentTitle(null, "App")).toBe("รายชื่อผู้ลงทะเบียน – App");
  });

  it("gives each card button a distinct accessible name that starts with its visible text", () => {
    expect(rosterButtonLabel(workshop.title)).toBe("ดูรายชื่อผู้ลงทะเบียน Workshop A");
    expect(rosterButtonLabel(workshop.title).startsWith("ดูรายชื่อผู้ลงทะเบียน")).toBe(true);
    expect(rosterButtonLabel(workshop.title)).not.toBe(rosterButtonLabel(seminar.title));
  });
});
