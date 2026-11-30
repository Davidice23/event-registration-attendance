import { expect, test } from "@playwright/test";
import { closePool, createEvent, eventCard, insertRegistration, resetDatabase, signIn } from "./fixtures";

// QA-6 (roster names its event) and QA-8 (focus after saving settings); docs/sprints/sprint-3/rc2-manual-qa.md.
const APP_TITLE = "Event Registration and Attendance";
const PATCH_EVENT = /\/api\/events\/[0-9a-f-]{36}$/;
const STARTED = "2026-01-15T03:00:00Z";
let users: Awaited<ReturnType<typeof resetDatabase>>;

test.beforeEach(async () => { users = await resetDatabase(); });
test.afterAll(async () => { await closePool(); });

test("QA-6: each roster button names its event; the roster heading and tab title name the opened event and are restored on leaving", async ({ page }) => {
  const morning = await createEvent(users.organizerA, "QA-6 Morning Workshop", 5, STARTED);
  await createEvent(users.organizerA, "QA-6 Evening Seminar", 5, STARTED);
  await insertRegistration(morning, users.participantA);

  await signIn(page, "organizerA");
  await expect(page).toHaveTitle(APP_TITLE);
  const openMorning = page.getByRole("button", { name: "ดูรายชื่อผู้ลงทะเบียน QA-6 Morning Workshop", exact: true });
  await expect(openMorning).toHaveText("ดูรายชื่อผู้ลงทะเบียน");
  await expect(page.getByRole("button", { name: "ดูรายชื่อผู้ลงทะเบียน QA-6 Evening Seminar", exact: true })).toHaveCount(1);

  await openMorning.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`/organizer/events/${morning}/registrations$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("รายชื่อผู้ลงทะเบียน: QA-6 Morning Workshop");
  await expect(page.locator(".roster-event-meta")).toContainText("Hall");
  await expect(page).toHaveTitle(`รายชื่อผู้ลงทะเบียน: QA-6 Morning Workshop – ${APP_TITLE}`);
  await expect(page.getByText("QA-6 Evening Seminar")).toHaveCount(0);

  // A deep link / reload still names the event (it is re-read from the owner's list, not navigation state).
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("รายชื่อผู้ลงทะเบียน: QA-6 Morning Workshop");

  // Back to the event list (button and browser Back): the tab title no longer names the roster's event.
  await page.getByRole("button", { name: "กลับไปกิจกรรมของฉัน" }).click();
  await expect(page).toHaveURL(/\/organizer\/events$/);
  await expect(page).toHaveTitle(APP_TITLE);
  await page.getByRole("button", { name: "ดูรายชื่อผู้ลงทะเบียน QA-6 Evening Seminar", exact: true }).click();
  await expect(page).toHaveTitle(`รายชื่อผู้ลงทะเบียน: QA-6 Evening Seminar – ${APP_TITLE}`);
  await page.goBack();
  await expect(page).toHaveURL(/\/organizer\/events$/);
  await expect(page).toHaveTitle(APP_TITLE);
});

test("QA-6: another owner's roster link shows no event name or title and stays refused", async ({ page }) => {
  const foreign = await createEvent(users.organizerB, "QA-6 Other Owner Event", 5, STARTED);
  await insertRegistration(foreign, users.participantA);

  await signIn(page, "organizerA");
  await page.goto(`/organizer/events/${foreign}/registrations`);
  await expect(page.getByRole("alert")).toHaveText("ไม่พบกิจกรรมนี้ หรือคุณไม่มีสิทธิ์ดูรายชื่อผู้ลงทะเบียน");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("รายชื่อผู้ลงทะเบียน");
  await expect(page).toHaveTitle(`รายชื่อผู้ลงทะเบียน – ${APP_TITLE}`);
  await expect(page.getByText("QA-6 Other Owner Event")).toHaveCount(0);
  await expect(page.getByText("Participant A")).toHaveCount(0);
});

test("QA-8: saving settings from the button by keyboard keeps focus on the outcome for both error and success", async ({ page }) => {
  const title = "QA-8 Settings Workshop";
  const eventId = await createEvent(users.organizerA, title, 3);
  await insertRegistration(eventId, users.participantA);
  await insertRegistration(eventId, users.participantB);

  await signIn(page, "organizerA");
  const card = eventCard(page, title);
  const save = card.getByRole("button", { name: "บันทึกการตั้งค่า" });

  await card.getByLabel("จำนวนที่นั่ง").fill("1");
  await save.focus();
  await page.keyboard.press("Enter");
  const refused = card.getByRole("alert");
  await expect(refused).toHaveText("จำนวนที่นั่งต้องไม่น้อยกว่าจำนวนผู้ที่สมัครอยู่");
  await expect(refused).toBeFocused();

  await card.getByLabel("จำนวนที่นั่ง").fill("2");
  await save.focus();
  await page.keyboard.press("Enter");
  const saved = card.getByRole("status");
  await expect(saved).toHaveText("บันทึกแล้ว");
  await expect(saved).toBeFocused();
  await expect(card).toContainText("2 / 2");
  // Tab continues from the outcome to the next control instead of restarting at the top of the page.
  await page.keyboard.press("Tab");
  await expect(card.getByRole("button", { name: /^ดูรายชื่อผู้ลงทะเบียน/ })).toBeFocused();
});

test("QA-8: focus the user keeps or moves elsewhere is not taken by the outcome", async ({ page }) => {
  const title = "QA-8 Own Focus";
  await createEvent(users.organizerA, title, 3);
  await page.route(PATCH_EVENT, async route => {
    if (route.request().method() !== "PATCH") return route.continue();
    await new Promise(resolve => setTimeout(resolve, 600));
    await route.continue();
  });

  await signIn(page, "organizerA");
  const card = eventCard(page, title);
  const capacity = card.getByLabel("จำนวนที่นั่ง");
  await capacity.fill("4");
  await capacity.press("Enter"); // submit from the field: focus never left it
  await expect(card.getByRole("status")).toHaveText("บันทึกแล้ว");
  await expect(capacity).toBeFocused();

  await capacity.fill("5");
  await card.getByRole("button", { name: "บันทึกการตั้งค่า" }).focus();
  await page.keyboard.press("Enter");
  const deadline = card.getByLabel(/ปิดรับสมัคร/);
  await deadline.focus(); // user moves on while the save is in flight
  await expect(card).toContainText("0 / 5");
  await expect(card.getByRole("status")).toHaveText("บันทึกแล้ว");
  await expect(deadline).toBeFocused();
});

test("QA-8: an uncertain save that reloads the list moves focus to the workspace notice", async ({ page }) => {
  const title = "QA-8 Uncertain";
  await createEvent(users.organizerA, title, 3);
  await page.route(PATCH_EVENT, async route => {
    if (route.request().method() !== "PATCH") return route.continue();
    await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "TEMPORARILY_UNAVAILABLE", message: "Unavailable" } }) });
  });

  await signIn(page, "organizerA");
  const card = eventCard(page, title);
  await card.getByLabel("จำนวนที่นั่ง").fill("5");
  await card.getByRole("button", { name: "บันทึกการตั้งค่า" }).focus();
  await page.keyboard.press("Enter");
  const notice = page.getByRole("status").filter({ hasText: "ไม่แน่ใจว่าบันทึกการตั้งค่าสำเร็จหรือไม่" });
  await expect(notice).toBeVisible();
  await expect(notice).toBeFocused();
  await expect(eventCard(page, title).getByLabel("จำนวนที่นั่ง")).toHaveValue("3");
});
