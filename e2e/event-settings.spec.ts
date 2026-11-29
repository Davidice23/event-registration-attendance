import { expect, test, type Page } from "@playwright/test";
import { closePool, createEvent, eventCard, insertRegistration, resetDatabase, signIn } from "./fixtures";

// F-06 Organizer UI (PR #62). Fixture events start 2027-01-15T03:00:00Z (10:00 ICT).
const PATCH_EVENT = /\/api\/events\/[0-9a-f-]{36}$/;
let users: Awaited<ReturnType<typeof resetDatabase>>;

test.beforeEach(async () => { users = await resetDatabase(); });
test.afterAll(async () => { await closePool(); });

async function saveSettings(page: Page, title: string) {
  const response = page.waitForResponse(r => PATCH_EVENT.test(r.url()) && r.request().method() === "PATCH");
  await eventCard(page, title).getByRole("button", { name: "บันทึกการตั้งค่า" }).click();
  return response;
}

test("F-06 UI: organizer is refused below ACTIVE, reduces capacity to ACTIVE, and sets then clears the deadline", async ({ page }) => {
  const title = "F-06 Settings Workshop";
  const eventId = await createEvent(users.organizerA, title, 3);
  await insertRegistration(eventId, users.participantA);
  await insertRegistration(eventId, users.participantB);

  let patches = 0;
  page.on("request", request => { if (request.method() === "PATCH" && PATCH_EVENT.test(request.url())) patches += 1; });

  await signIn(page, "organizerA");
  const card = eventCard(page, title);
  await expect(card).toContainText("2 / 3");
  await expect(card).toContainText("เปิดรับ");

  // Below ACTIVE: one PATCH, a Thai rejection, nothing saved.
  await card.getByLabel("จำนวนที่นั่ง").fill("1");
  const refused = await saveSettings(page, title);
  expect(refused.status()).toBe(409);
  expect((await refused.json()).error.code).toBe("CAPACITY_BELOW_ACTIVE");
  await expect(card.getByRole("alert")).toHaveText("จำนวนที่นั่งต้องไม่น้อยกว่าจำนวนผู้ที่สมัครอยู่");
  expect(patches).toBe(1);
  await page.reload();
  await expect(eventCard(page, title)).toContainText("2 / 3");

  // Equal to ACTIVE is allowed; the card turns full and the confirmation stays visible.
  await eventCard(page, title).getByLabel("จำนวนที่นั่ง").fill("2");
  const reduced = await saveSettings(page, title);
  expect(reduced.status()).toBe(200);
  expect((await reduced.json()).data).toMatchObject({ capacity: 2, activeCount: 2 });
  await expect(eventCard(page, title).getByRole("status")).toHaveText("บันทึกแล้ว");
  await expect(eventCard(page, title)).toContainText("2 / 2");
  await expect(eventCard(page, title)).toContainText("เต็ม");

  // Set a deadline (Bangkok input → UTC instant), then clear it with an empty field (null).
  await eventCard(page, title).getByLabel(/ปิดรับสมัคร/).fill("2027-01-14T18:00");
  const withDeadline = await saveSettings(page, title);
  expect(withDeadline.request().postDataJSON()).toEqual({ registrationClosesAt: "2027-01-14T11:00:00.000Z" });
  expect((await withDeadline.json()).data.registrationClosesAt).toBe("2027-01-14T11:00:00.000Z");

  await eventCard(page, title).getByLabel(/ปิดรับสมัคร/).fill("");
  const cleared = await saveSettings(page, title);
  expect(cleared.request().postDataJSON()).toEqual({ registrationClosesAt: null });
  expect((await cleared.json()).data.registrationClosesAt).toBeNull();
  expect(patches).toBe(4);

  await page.reload();
  await expect(eventCard(page, title)).toContainText("2 / 2");
  await expect(eventCard(page, title).getByLabel(/ปิดรับสมัคร/)).toHaveValue("");
});

test("F-06 UI: a 5xx PATCH reloads the list and is not retried; the form works by keyboard at 375px", async ({ page }) => {
  const title = "F-06 Uncertain Save";
  await createEvent(users.organizerA, title, 3);
  await page.setViewportSize({ width: 375, height: 812 });

  let patches = 0;
  let listReadsAfterPatch = 0;
  await page.route(PATCH_EVENT, async route => {
    if (route.request().method() !== "PATCH") return route.continue();
    patches += 1;
    await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "TEMPORARILY_UNAVAILABLE", message: "Unavailable" } }) });
  });
  page.on("request", request => {
    if (patches > 0 && request.method() === "GET" && /\/api\/organizer\/events$/.test(request.url())) listReadsAfterPatch += 1;
  });

  await signIn(page, "organizerA");
  const capacity = eventCard(page, title).getByLabel("จำนวนที่นั่ง");
  await capacity.focus();
  await capacity.fill("5");
  await capacity.press("Enter"); // keyboard submit
  // The form reloads the list (the card re-renders), so the outcome is reported at workspace level.
  await expect(page.getByText("ไม่แน่ใจว่าบันทึกการตั้งค่าสำเร็จหรือไม่ จึงโหลดรายการกิจกรรมใหม่แล้ว โปรดตรวจค่าก่อนลองอีกครั้ง")).toBeVisible();
  await expect(eventCard(page, title).getByLabel("จำนวนที่นั่ง")).toHaveValue("3");
  await expect.poll(() => listReadsAfterPatch).toBeGreaterThanOrEqual(1);
  expect(patches).toBe(1);

  const width = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, view: window.innerWidth }));
  expect(width.doc).toBeLessThanOrEqual(width.view);
});
