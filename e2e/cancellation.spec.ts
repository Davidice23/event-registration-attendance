import { expect, test } from "@playwright/test";
import { closePool, countRegistrations, createEvent, eventCard, insertRegistration, resetDatabase, signIn } from "./fixtures";

const CANCEL_POST = /\/api\/my\/registrations\/[0-9a-f-]{36}\/cancel$/;
let users: Awaited<ReturnType<typeof resetDatabase>>;

test.beforeEach(async () => { users = await resetDatabase(); });
test.afterAll(async () => { await closePool(); });

test("F-05: cancel and register again while preserving cancelled history", async ({ page }) => {
  const title = "Cancellation E2E Workshop";
  const eventId = await createEvent(users.organizerA, title, 2);
  await insertRegistration(eventId, users.participantA);
  await signIn(page, "participantA");
  await page.getByRole("link", { name: "รายการของฉัน" }).click();

  let posts = 0;
  await page.route(CANCEL_POST, async route => { posts += 1; await route.continue(); });
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: `ยกเลิกการสมัคร ${title}` }).click();
  await expect(page.getByText("ตรวจสอบแล้ว: รายการนี้ยกเลิกแล้ว")).toBeVisible();
  await expect(page.getByRole("heading", { name: "ประวัติที่ยกเลิก" })).toBeVisible();
  await expect(page.getByRole("button", { name: `ยกเลิกการสมัคร ${title}` })).toHaveCount(0);
  expect(posts).toBe(1);
  expect(await countRegistrations(eventId, users.participantA)).toBe(1);

  // The cancelled history must not suppress the register button.
  await page.getByRole("link", { name: "กิจกรรม", exact: true }).click();
  await eventCard(page, title).getByRole("button", { name: "สมัคร", exact: true }).click();
  await expect(eventCard(page, title).getByRole("button", { name: "สมัครแล้ว" })).toBeDisabled();
  expect(await countRegistrations(eventId, users.participantA)).toBe(2);
  await page.getByRole("link", { name: "รายการของฉัน" }).click();
  await expect(page.getByRole("heading", { name: "รายการที่สมัครอยู่" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "ประวัติที่ยกเลิก" })).toBeVisible();
  await expect(page.getByText(title, { exact: true })).toHaveCount(2);

  const activeSection = page.getByRole("region", { name: "รายการที่สมัครอยู่" });
  const cancelledSection = page.getByRole("region", { name: "ประวัติที่ยกเลิก" });
  const activeHeading = await activeSection.getByRole("heading", { name: "รายการที่สมัครอยู่", exact: true }).boundingBox();
  const activeCard = await activeSection.locator("[data-registration-id]").filter({ hasText: title }).boundingBox();
  const cancelledHeading = await cancelledSection.getByRole("heading", { name: "ประวัติที่ยกเลิก", exact: true }).boundingBox();
  const cancelledCard = await cancelledSection.locator("[data-registration-id]").filter({ hasText: title }).boundingBox();
  expect(activeHeading).not.toBeNull();
  expect(activeCard).not.toBeNull();
  expect(cancelledHeading).not.toBeNull();
  expect(cancelledCard).not.toBeNull();
  expect(activeHeading!.y).toBeLessThan(activeCard!.y);
  expect(cancelledHeading!.y).toBeGreaterThan(activeCard!.y + activeCard!.height);
  expect(cancelledCard!.y).toBeGreaterThan(cancelledHeading!.y);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: "docs/design/f05-cancellation-qa/desktop.png", fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.getByRole("heading", { name: "รายการที่สมัครอยู่" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "ประวัติที่ยกเลิก" })).toBeVisible();
  await page.screenshot({ path: "docs/design/f05-cancellation-qa/mobile-375.png", fullPage: true });
});

test("F-05: a lost response after commit triggers a read, not a second cancellation", async ({ page }) => {
  const title = "Cancellation Lost Response";
  const eventId = await createEvent(users.organizerA, title, 2);
  await insertRegistration(eventId, users.participantA);
  await signIn(page, "participantA");
  await page.getByRole("link", { name: "รายการของฉัน" }).click();

  let posts = 0;
  await page.route(CANCEL_POST, async route => {
    posts += 1;
    await route.fetch(); // commit, then simulate the response being lost
    await route.abort("connectionreset");
  });
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: `ยกเลิกการสมัคร ${title}` }).click();
  await expect(page.getByText("ตรวจสอบแล้ว: รายการนี้ยกเลิกแล้ว")).toBeVisible();
  await expect(page.getByRole("button", { name: `ยกเลิกการสมัคร ${title}` })).toHaveCount(0);
  expect(posts).toBe(1);
  expect(await countRegistrations(eventId, users.participantA)).toBe(1);
});

test("F-05: lost response and failed recheck blocks cancellation until the next read succeeds", async ({ page }) => {
  const title = "Cancellation Unconfirmed Recheck";
  const eventId = await createEvent(users.organizerA, title, 2);
  await insertRegistration(eventId, users.participantA);
  await signIn(page, "participantA");
  await page.getByRole("link", { name: "รายการของฉัน" }).click();

  let posts = 0;
  let afterPost = false;
  let failedReads = 0;
  await page.route(CANCEL_POST, async route => {
    posts += 1;
    await route.fetch();
    afterPost = true;
    await route.abort("connectionreset");
  });
  await page.route(/\/api\/my\/registrations$/, async route => {
    if (afterPost && failedReads === 0) {
      failedReads += 1;
      await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "TEMPORARILY_UNAVAILABLE", message: "Unavailable" } }) });
    } else {
      await route.continue();
    }
  });
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: `ยกเลิกการสมัคร ${title}` }).click();
  await expect(page.getByRole("alert")).toContainText("โหลดรายการของฉันไม่สำเร็จ");
  await expect(page.getByRole("button", { name: `ยกเลิกการสมัคร ${title}` })).toHaveCount(0);
  expect(posts).toBe(1);
  expect(failedReads).toBe(1);
  await page.getByRole("button", { name: "ลองโหลดอีกครั้ง" }).click();
  await expect(page.getByText("ตรวจสอบแล้ว: รายการนี้ยกเลิกแล้ว")).toBeVisible();
  await expect(page.getByRole("button", { name: `ยกเลิกการสมัคร ${title}` })).toHaveCount(0);
  expect(posts).toBe(1);
  expect(await countRegistrations(eventId, users.participantA)).toBe(1);
});

test("F-05: declining the confirmation does not send a cancellation", async ({ page }) => {
  const title = "Cancellation Declined";
  const eventId = await createEvent(users.organizerA, title, 2);
  await insertRegistration(eventId, users.participantA);
  await signIn(page, "participantA");
  await page.getByRole("link", { name: "รายการของฉัน" }).click();
  let posts = 0;
  await page.route(CANCEL_POST, async route => { posts += 1; await route.continue(); });
  page.once("dialog", dialog => dialog.dismiss());
  await page.getByRole("button", { name: `ยกเลิกการสมัคร ${title}` }).click();
  await expect(page.getByRole("button", { name: `ยกเลิกการสมัคร ${title}` })).toBeEnabled();
  expect(posts).toBe(0);
  expect(await countRegistrations(eventId, users.participantA)).toBe(1);
});

test("F-05: a closed registration reports the rejection without retrying", async ({ page }) => {
  const title = "Cancellation Closed";
  const eventId = await createEvent(users.organizerA, title, 2);
  await insertRegistration(eventId, users.participantA);
  await signIn(page, "participantA");
  await page.getByRole("link", { name: "รายการของฉัน" }).click();
  let posts = 0;
  await page.route(CANCEL_POST, async route => {
    posts += 1;
    await route.fulfill({ status: 409, contentType: "application/json", body: JSON.stringify({ error: { code: "REGISTRATION_CLOSED", message: "Registration for this event is closed." } }) });
  });
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: `ยกเลิกการสมัคร ${title}` }).click();
  await expect(page.getByText("ปิดรับแล้ว ไม่สามารถยกเลิกการสมัครได้")).toBeVisible();
  await expect(page.getByRole("heading", { name: "รายการที่สมัครอยู่" })).toBeVisible();
  expect(posts).toBe(1);
  expect(await countRegistrations(eventId, users.participantA)).toBe(1);
});

test("F-05: NOT_FOUND refreshes the current registration list without retrying cancellation", async ({ page }) => {
  const title = "Cancellation Not Found Refresh";
  const eventId = await createEvent(users.organizerA, title, 2);
  await insertRegistration(eventId, users.participantA);
  await signIn(page, "participantA");
  await page.getByRole("link", { name: "รายการของฉัน" }).click();

  let posts = 0;
  let listReads = 0;
  await page.route(CANCEL_POST, async route => {
    posts += 1;
    await route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: { code: "NOT_FOUND", message: "Registration not found." } }) });
  });
  await page.route(/\/api\/my\/registrations$/, async route => {
    listReads += 1;
    await route.continue();
  });
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: `ยกเลิกการสมัคร ${title}` }).click();

  await expect(page.getByText("ไม่พบรายการสมัครนี้ โหลดรายการล่าสุดแล้ว")).toBeVisible();
  await expect(page.getByRole("button", { name: `ยกเลิกการสมัคร ${title}` })).toBeEnabled();
  expect(posts).toBe(1);
  expect(listReads).toBe(1); // One fresh read after NOT_FOUND; initial load was already complete.
  expect(await countRegistrations(eventId, users.participantA)).toBe(1);
});
