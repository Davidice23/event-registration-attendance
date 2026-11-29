import { expect, test } from "@playwright/test";
import {
  closePool, countRegistrations, createEvent, eventCard, eventIdByTitle, insertRegistration,
  resetDatabase, signIn, signOut,
} from "./fixtures";

/**
 * Browser E2E for F-03/F-04 (contract §§4–5) — T-13 / T-14 from the Sprint 1 STS.
 */

const REGISTER_POST = /\/api\/events\/[0-9a-f-]{36}\/registrations$/;
const MY_REGISTRATIONS_GET = /\/api\/my\/registrations$/;

let users: Awaited<ReturnType<typeof resetDatabase>>;

function bangkokDateTimeInputAfterHours(hours: number): string {
  const parts = new Map(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(Date.now() + hours * 60 * 60 * 1000)).map(part => [part.type, part.value] as const));
  const part = (name: string) => parts.get(name) ?? "";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

test.beforeEach(async () => {
  users = await resetDatabase();
});

test.afterAll(async () => {
  await closePool();
});

test("AC-13: organizer sees the localized error when publishing less than 24 hours ahead", async ({ page }) => {
  const title = "Too Soon Workshop";
  await signIn(page, "organizerA");
  await page.getByLabel("ชื่อกิจกรรม").fill(title);
  await page.getByLabel("รายละเอียด").fill("Hands-on session");
  await page.getByLabel("วันและเวลา (เวลาไทย ICT, UTC+7)").fill(bangkokDateTimeInputAfterHours(23));
  await page.getByLabel("สถานที่").fill("Hall A");
  await page.getByLabel("จำนวนที่นั่ง").fill("2");
  await page.getByRole("button", { name: "เผยแพร่กิจกรรม" }).click();

  await expect(page.getByRole("alert")).toHaveText("เวลาเริ่มต้องห่างจากตอนนี้อย่างน้อย 24 ชั่วโมง");
  await expect(page.getByLabel("ชื่อกิจกรรม")).toHaveValue(title);
  await expect(page.getByText("เผยแพร่กิจกรรมแล้ว")).toHaveCount(0);
  await expect(eventCard(page, title)).toHaveCount(0);
});

test("T-13 / AC-11: organizer publishes, participant registers, and organizer later reads the roster", async ({ page }) => {
  const title = "E2E Journey Workshop";

  // Organizer A publishes through the UI.
  await signIn(page, "organizerA");
  await expect(page).toHaveURL(/\/organizer\/events$/);
  await page.getByLabel("ชื่อกิจกรรม").fill(title);
  await page.getByLabel("รายละเอียด").fill("Hands-on session");
  await page.getByLabel("วันและเวลา (เวลาไทย ICT, UTC+7)").fill(bangkokDateTimeInputAfterHours(48));
  await page.getByLabel("สถานที่").fill("Hall A");
  await page.getByLabel("จำนวนที่นั่ง").fill("2");
  await page.getByRole("button", { name: "เผยแพร่กิจกรรม" }).click();
  await expect(page.getByText("เผยแพร่กิจกรรมแล้ว")).toBeVisible();
  await expect(eventCard(page, title)).toBeVisible();
  await signOut(page);
  const eventId = await eventIdByTitle(title);

  // Participant A registers from /events.
  await signIn(page, "participantA");
  await expect(page).toHaveURL(/\/events$/);
  const card = eventCard(page, title);
  await expect(card.getByRole("button", { name: "สมัคร", exact: true })).toBeEnabled();

  // Success must appear only after the POST answered AND /my/registrations was re-read.
  // Hold the first list read that starts after the POST answer and check nothing claims success meanwhile.
  let posts = 0;
  let postAnswered = false;
  let release!: () => void;
  const released = new Promise<void>(resolve => { release = resolve; });
  let heldReadArrived!: () => void;
  const heldRead = new Promise<void>(resolve => { heldReadArrived = resolve; });
  await page.route(REGISTER_POST, async route => {
    posts += 1;
    const response = await route.fetch();
    postAnswered = true;
    await route.fulfill({ response });
  });
  await page.route(MY_REGISTRATIONS_GET, async route => {
    if (postAnswered) {
      heldReadArrived();
      await released;
    }
    await route.continue();
  });
  const successText = page.getByText(`สมัครกิจกรรม “${title}” สำเร็จแล้ว`);
  await card.getByRole("button", { name: "สมัคร", exact: true }).click();
  await heldRead;
  await page.waitForTimeout(300);
  await expect(successText).toHaveCount(0);
  release();
  await expect(successText).toBeVisible();
  expect(posts).toBe(1);
  await page.unrouteAll({ behavior: "wait" });
  await expect(card.getByRole("button", { name: "สมัครแล้ว" })).toBeDisabled();
  expect(await countRegistrations(eventId, users.participantA)).toBe(1);

  // My Registrations shows it, and still does after a full page refresh.
  await page.getByRole("link", { name: "รายการของฉัน" }).click();
  await expect(page).toHaveURL(/\/my\/registrations$/);
  const list = page.getByRole("list", { name: "รายการที่สมัคร" });
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await expect(list).toContainText(title);
  await page.reload();
  await expect(page).toHaveURL(/\/my\/registrations$/);
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await expect(list).toContainText(title);

  // After logout the protected page cannot be reached without signing in again.
  await signOut(page);
  await page.goto("/my/registrations");
  await expect(page.getByRole("heading", { name: "Sign In" })).toBeVisible();
  await expect(page.getByRole("list", { name: "รายการที่สมัคร" })).toHaveCount(0);
  expect((await page.request.get("/api/my/registrations")).status()).toBe(401);

  // The organizer can later return and read only the event's persisted roster.
  await signIn(page, "organizerA");
  await expect(page).toHaveURL(/\/organizer\/events$/);
  await eventCard(page, title).getByRole("button", { name: "ดูรายชื่อผู้ลงทะเบียน" }).click();
  await expect(page).toHaveURL(new RegExp(`/organizer/events/${eventId}/registrations$`));
  const roster = page.getByRole("list", { name: "รายชื่อผู้ลงทะเบียน" });
  await expect(roster.getByRole("listitem")).toHaveCount(1);
  await expect(roster).toContainText("Participant A");
  await expect(roster.locator("time")).toHaveAttribute("datetime", /Z$/);
});

test("T-14 (F-03 part): registering the same event again shows the duplicate reason and adds no row", async ({ page, context }) => {
  const title = "E2E Duplicate Seminar";
  const eventId = await createEvent(users.organizerA, title, 5);
  await signIn(page, "participantA");

  // A second tab in the same session registers first, leaving this tab's view stale.
  const otherTab = await context.newPage();
  await otherTab.goto("/events");
  await expect(page.getByRole("button", { name: "Sign out of your account" })).toBeVisible();
  await eventCard(otherTab, title).getByRole("button", { name: "สมัคร", exact: true }).click();
  await expect(otherTab.getByText(`สมัครกิจกรรม “${title}” สำเร็จแล้ว`)).toBeVisible();
  await otherTab.close();

  const staleButton = eventCard(page, title).getByRole("button", { name: "สมัคร", exact: true });
  await expect(staleButton).toBeEnabled();
  await staleButton.click();
  await expect(page.getByText(`คุณสมัครกิจกรรม “${title}” ไว้แล้ว ระบบไม่ได้สร้างรายการซ้ำ`)).toBeVisible();
  await expect(page.getByText("เต็มแล้ว")).toHaveCount(0);
  await expect(eventCard(page, title).getByRole("button", { name: "สมัครแล้ว" })).toBeDisabled();
  expect(await countRegistrations(eventId, users.participantA)).toBe(1);

  await page.getByRole("link", { name: "รายการของฉัน" }).click();
  await expect(page.getByRole("list", { name: "รายการที่สมัคร" }).getByRole("listitem")).toHaveCount(1);
});

test("T-14 / AC-12: a Participant cannot read or open an organizer roster", async ({ page }) => {
  const title = "E2E Private Organizer Roster";
  const eventId = await createEvent(users.organizerA, title, 3);
  await insertRegistration(eventId, users.participantA);
  await signIn(page, "participantA");

  const response = await page.request.get(`/api/organizer/events/${eventId}/registrations`);
  expect(response.status()).toBe(403);
  expect(await response.text()).not.toContain("Participant A");

  await page.goto(`/organizer/events/${eventId}/registrations`);
  await expect(page).toHaveURL(/\/events$/);
  await expect(page.getByRole("list", { name: "รายชื่อผู้ลงทะเบียน" })).toHaveCount(0);
  await expect(page.locator(".roster-entry")).toHaveCount(0);
});

test("F-04 UI: an empty roster is distinct from an event that is missing or not owned", async ({ page }) => {
  const eventId = await createEvent(users.organizerA, "E2E Empty Organizer Roster", 2);
  await signIn(page, "organizerA");

  await page.goto(`/organizer/events/${eventId}/registrations`);
  await expect(page.getByRole("status").filter({ hasText: "ยังไม่มีผู้ลงทะเบียนในกิจกรรมนี้" })).toHaveText("ยังไม่มีผู้ลงทะเบียนในกิจกรรมนี้");
  await expect(page.getByRole("list", { name: "รายชื่อผู้ลงทะเบียน" })).toHaveCount(0);

  await page.goto("/organizer/events/9f1c2d3e-4b5a-4c6d-8e7f-0a1b2c3d4e5f/registrations");
  await expect(page.getByRole("alert").filter({ hasText: "ไม่พบกิจกรรมนี้ หรือคุณไม่มีสิทธิ์ดูรายชื่อผู้ลงทะเบียน" })).toHaveText("ไม่พบกิจกรรมนี้ หรือคุณไม่มีสิทธิ์ดูรายชื่อผู้ลงทะเบียน");
  await expect(page.getByRole("alert")).toHaveCount(1);
  await expect(page.getByRole("status").filter({ hasText: "ยังไม่มีผู้ลงทะเบียนในกิจกรรมนี้" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "สรุปการเข้าร่วม" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "ลองโหลดสรุปอีกครั้ง" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "ลองโหลดอีกครั้ง" })).toHaveCount(0);
});

test("F-03 UI: a full event shows EVENT_FULL, distinct from the duplicate message, and adds no row", async ({ page }) => {
  const title = "E2E Full Lab";
  const eventId = await createEvent(users.organizerA, title, 1);
  await insertRegistration(eventId, users.participantB);
  await signIn(page, "participantA");

  await eventCard(page, title).getByRole("button", { name: "สมัคร", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText(`กิจกรรม “${title}” เต็มแล้ว สมัครไม่สำเร็จ`);
  await expect(page.getByText("ไว้แล้ว")).toHaveCount(0);
  await expect(eventCard(page, title).getByRole("button", { name: "เต็มแล้ว" })).toBeDisabled();
  expect(await countRegistrations(eventId)).toBe(1);
  expect(await countRegistrations(eventId, users.participantA)).toBe(0);
});

test("F-03 UI: response lost after commit — checks own list first, reports success, never re-POSTs", async ({ page }) => {
  const title = "E2E Lost Response";
  const eventId = await createEvent(users.organizerA, title, 3);
  await signIn(page, "participantA");

  let posts = 0;
  await page.route(REGISTER_POST, async route => {
    posts += 1;
    await route.fetch(); // the server commits the registration…
    await route.abort("connectionreset"); // …but the browser never sees the answer.
  });
  const listReloaded = page.waitForRequest(request => request.method() === "GET" && MY_REGISTRATIONS_GET.test(request.url()));
  await eventCard(page, title).getByRole("button", { name: "สมัคร", exact: true }).click();
  await listReloaded;
  await expect(page.getByText(`ตรวจรายการของคุณแล้ว: การสมัคร “${title}” สำเร็จ`)).toBeVisible();
  await expect(eventCard(page, title).getByRole("button", { name: "สมัครแล้ว" })).toBeDisabled();
  await page.waitForTimeout(500);
  expect(posts).toBe(1);
  expect(await countRegistrations(eventId, users.participantA)).toBe(1);
});

test("F-03 UI: request failed before commit — checks own list, says it is not there, lets the user decide", async ({ page }) => {
  const title = "E2E Failed Request";
  const eventId = await createEvent(users.organizerA, title, 3);
  await signIn(page, "participantA");

  let posts = 0;
  await page.route(REGISTER_POST, async route => {
    posts += 1;
    await route.abort("connectionrefused");
  });
  const listReloaded = page.waitForRequest(request => request.method() === "GET" && MY_REGISTRATIONS_GET.test(request.url()));
  await eventCard(page, title).getByRole("button", { name: "สมัคร", exact: true }).click();
  await listReloaded;
  await expect(page.getByRole("alert")).toHaveText(`ไม่แน่ใจว่าคำขอสมัคร “${title}” สำเร็จหรือไม่ ตรวจรายการของคุณแล้วยังไม่พบ หากต้องการให้กดสมัครอีกครั้ง`);
  await expect(eventCard(page, title).getByRole("button", { name: "สมัคร", exact: true })).toBeEnabled();
  await page.waitForTimeout(500);
  expect(posts).toBe(1);
  expect(await countRegistrations(eventId, users.participantA)).toBe(0);
});

test("F-03 UI: POST succeeds but the follow-up My Registrations read fails — no confirmed success is claimed", async ({ page }) => {
  const title = "E2E Unconfirmed Read";
  const eventId = await createEvent(users.organizerA, title, 3);
  await signIn(page, "participantA");

  let posts = 0;
  let postAnswered = false;
  let failedReads = 0;
  await page.route(REGISTER_POST, async route => {
    posts += 1;
    const response = await route.fetch();
    postAnswered = true;
    await route.fulfill({ response });
  });
  await page.route(MY_REGISTRATIONS_GET, async route => {
    if (postAnswered && failedReads === 0) {
      failedReads += 1;
      await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "TEMPORARILY_UNAVAILABLE", message: "x" } }) });
      return;
    }
    await route.continue();
  });

  const card = eventCard(page, title);
  await card.getByRole("button", { name: "สมัคร", exact: true }).click();
  await expect(page.getByText("สมัครแล้วแต่ยังยืนยันรายการไม่ได้—กรุณาตรวจรายการของฉัน")).toBeVisible();
  // Not presented as a confirmed success.
  await expect(page.locator(".registration-feedback")).not.toHaveClass(/registration-feedback-success/);
  await expect(page.getByText(`สมัครกิจกรรม “${title}” สำเร็จแล้ว`)).toHaveCount(0);
  // Registering stays blocked until the participant re-checks their own list.
  await expect(card.getByRole("button")).toBeDisabled();
  expect(failedReads).toBe(1);
  expect(posts).toBe(1);
  expect(await countRegistrations(eventId, users.participantA)).toBe(1);

  await page.getByRole("button", { name: "ตรวจรายการของฉัน" }).click();
  await expect(card.getByRole("button", { name: "สมัครแล้ว" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "ตรวจรายการของฉัน" })).toHaveCount(0);
  expect(posts).toBe(1);
});

test("Dev login helper fills the demo email only and moves focus to the password", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Fills the email address only.")).toBeVisible();
  await page.getByRole("button", { name: "Participant A email" }).click();
  await expect(page.getByLabel("Email Address")).toHaveValue("participant-a@example.test");
  await expect(page.getByLabel("Password")).toHaveValue("");
  await expect(page.getByLabel("Password")).toBeFocused();
});
