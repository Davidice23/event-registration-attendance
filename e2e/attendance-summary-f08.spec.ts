import { expect, test } from "@playwright/test";
import { closePool, createEvent, insertRegistration, resetDatabase, signIn } from "./fixtures";

// F-08: the summary on the organizer's roster reflects committed check-ins.
const STARTED = "2026-01-15T03:00:00Z";
let users: Awaited<ReturnType<typeof resetDatabase>>;

test.beforeEach(async () => { users = await resetDatabase(); });
test.afterAll(async () => { await closePool(); });

test("F-08: summary updates after check-in and persists after reload", async ({ page }) => {
  const eventId = await createEvent(users.organizerA, "F-08 Summary Workshop", 5, STARTED);
  await insertRegistration(eventId, users.participantA);
  await insertRegistration(eventId, users.participantB);

  await signIn(page, "organizerA");
  await page.goto(`/organizer/events/${eventId}/registrations`);

  const summary = page.getByRole("region", { name: "สรุปการเข้าร่วม" });
  await expect(summary).toBeVisible();
  const count = (label: string) => summary.getByText(label, { exact: true }).locator("..");
  await expect(count("ผู้ลงทะเบียน ACTIVE")).toHaveText(/^ผู้ลงทะเบียน ACTIVE\s*2$/);
  await expect(count("เช็กชื่อแล้ว")).toHaveText(/^เช็กชื่อแล้ว\s*0$/);
  await expect(count("ยังไม่เช็กชื่อ")).toHaveText(/^ยังไม่เช็กชื่อ\s*2$/);
  await expect(count("ที่นั่ง")).toHaveText(/^ที่นั่ง\s*5$/);

  await page.getByRole("button", { name: "เช็กชื่อ Participant A" }).click();
  await expect(count("ผู้ลงทะเบียน ACTIVE")).toHaveText(/^ผู้ลงทะเบียน ACTIVE\s*2$/);
  await expect(count("เช็กชื่อแล้ว")).toHaveText(/^เช็กชื่อแล้ว\s*1$/);
  await expect(count("ยังไม่เช็กชื่อ")).toHaveText(/^ยังไม่เช็กชื่อ\s*1$/);
  await expect(count("ที่นั่ง")).toHaveText(/^ที่นั่ง\s*5$/);

  await page.reload();
  await expect(count("ผู้ลงทะเบียน ACTIVE")).toHaveText(/^ผู้ลงทะเบียน ACTIVE\s*2$/);
  await expect(count("เช็กชื่อแล้ว")).toHaveText(/^เช็กชื่อแล้ว\s*1$/);
  await expect(count("ยังไม่เช็กชื่อ")).toHaveText(/^ยังไม่เช็กชื่อ\s*1$/);
  await expect(count("ที่นั่ง")).toHaveText(/^ที่นั่ง\s*5$/);
});
