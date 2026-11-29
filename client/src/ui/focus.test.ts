import { describe, expect, it, vi } from "vitest";
import { chooseFocusTarget } from "./focus";

const el = (connected: boolean) => ({ isConnected: connected, focus: vi.fn() });

describe("QA-1 focus after action", () => {
  const body = { tag: "body" };

  it("moves focus to the first connected candidate when focus fell back to <body>", () => {
    const message = el(true);
    const heading = el(true);
    expect(chooseFocusTarget(body, body, [message, heading])).toBe(message);
  });

  it("skips candidates that are no longer in the document and falls back to the next one", () => {
    const removed = el(false);
    const heading = el(true);
    expect(chooseFocusTarget(body, body, [null, removed, heading])).toBe(heading);
    expect(chooseFocusTarget(null, body, [undefined, heading])).toBe(heading);
  });

  it("treats a disabled or detached activeElement as lost focus", () => {
    const heading = el(true);
    expect(chooseFocusTarget({ disabled: true, isConnected: true }, body, [heading])).toBe(heading);
    expect(chooseFocusTarget({ disabled: false, isConnected: false }, body, [heading])).toBe(heading);
  });

  it("leaves focus alone when the user already moved it to another element", () => {
    const somewhereElse = { tag: "a", disabled: false, isConnected: true };
    expect(chooseFocusTarget(somewhereElse, body, [el(true)])).toBeNull();
  });

  it("returns null when no candidate is connected", () => {
    expect(chooseFocusTarget(body, body, [el(false), null])).toBeNull();
  });
});
