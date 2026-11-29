import { expect, test } from "@playwright/test";
import { closePool, createEvent, insertRegistration, resetDatabase, signIn } from "./fixtures";

// S3-T06 — F-07 roster check-in UI (contract docs/sprints/sprint-3/f07-f08-contract.md v1.0; Issue #66).
const CHECK_IN_POST = /\/api\/organizer\/events\/[0-9a-f-]{36}\/registrations\/[0-9a-f-]{36}\/check-in$/;
const ROSTER_GET = /\/api\/organizer\/events\/[0-9a-f-]{36}\/registrations$/;
const STARTED = "2026-01-15T03:00:00Z"; // already started for the real server clock
let users: Awaited<ReturnType<typeof resetDatabase>>;

test.beforeEach(async () => { users = await resetDatabase(); });
test.afterAll(async () => { await closePool(); });

test("S3-T06: organizer checks in by keyboard; the time persists after reload and others stay unchecked (375px)", async ({ page }) => {
  const eventId = await createEvent(users.organizerA, "F-07 Started Workshop", 5, STARTED);
  await insertRegistration(eventId, users.participantA);
  await insertRegistration(eventId, users.participantB);
  await page.setViewportSize({ width: 375, height: 812 });

  let posts = 0;
  page.on("request", request => { if (request.method() === "POST" && CHECK_IN_POST.test(request.url())) posts += 1; });

  await signIn(page, "organizerA");
  await page.goto(`/organizer/events/${eventId}/registrations`);
  const checkInA = page.getByRole("button", { name: "เช็กชื่อ Participant A" });
  await expect(checkInA).toBeEnabled();
  await checkInA.focus();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("status").filter({ hasText: "เช็กชื่อ Participant A แล้ว" })).toBeVisible();
  const rowA = page.locator("li.roster-entry", { hasText: "Participant A" });
  await expect(rowA).toContainText("เช็กชื่อแล้วเมื่อ");
  await expect(page.getByRole("button", { name: "เช็กชื่อ Participant A" })).toHaveCount(0);
  expect(posts).toBe(1);

  await page.reload();
  await expect(page.locator("li.roster-entry", { hasText: "Participant A" })).toContainText("เช็กชื่อแล้วเมื่อ");
  await expect(page.getByRole("button", { name: "เช็กชื่อ Participant B" })).toBeEnabled();
  const width = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, view: window.innerWidth }));
  expect(width.doc).toBeLessThanOrEqual(width.view);
});

test("S3-T06: before the event starts the server refuses check-in and the roster stays unchanged", async ({ page }) => {
  const eventId = await createEvent(users.organizerA, "F-07 Future Workshop", 5);
  await insertRegistration(eventId, users.participantA);
  let posts = 0;
  page.on("request", request => { if (request.method() === "POST" && CHECK_IN_POST.test(request.url())) posts += 1; });

  await signIn(page, "organizerA");
  await page.goto(`/organizer/events/${eventId}/registrations`);
  await page.getByRole("button", { name: "เช็กชื่อ Participant A" }).click();
  await expect(page.getByRole("alert")).toHaveText("ยังเช็กชื่อไม่ได้ กิจกรรมยังไม่เริ่ม");
  await expect(page.getByRole("button", { name: "เช็กชื่อ Participant A" })).toBeEnabled();
  expect(posts).toBe(1);
});

test("S3-T06: a 5xx check-in is not retried; the roster is reloaded to show the real state", async ({ page }) => {
  const eventId = await createEvent(users.organizerA, "F-07 Uncertain Check-in", 5, STARTED);
  await insertRegistration(eventId, users.participantA);
  let posts = 0;
  let rosterReadsAfterPost = 0;
  await page.route(CHECK_IN_POST, async route => {
    posts += 1;
    await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "TEMPORARILY_UNAVAILABLE", message: "Unavailable" } }) });
  });
  page.on("request", request => {
    if (posts > 0 && request.method() === "GET" && ROSTER_GET.test(request.url())) rosterReadsAfterPost += 1;
  });

  await signIn(page, "organizerA");
  await page.goto(`/organizer/events/${eventId}/registrations`);
  await page.getByRole("button", { name: "เช็กชื่อ Participant A" }).click();
  await expect(page.getByRole("alert")).toContainText("ไม่แน่ใจว่าเช็กชื่อสำเร็จหรือไม่");
  await expect.poll(() => rosterReadsAfterPost).toBeGreaterThanOrEqual(1);
  await expect(page.getByRole("button", { name: "เช็กชื่อ Participant A" })).toBeEnabled();
  expect(posts).toBe(1);
});
