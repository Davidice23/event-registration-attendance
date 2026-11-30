import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { createEvent, resetDatabase, signIn, signOut } from "./fixtures";

const widths = [320, 375, 390, 768, 800, 1280];
const evidenceDirectory = join(process.cwd(), "test-results", "brand-ui-qa");

test.beforeEach(async () => {
  const users = await resetDatabase();
  await createEvent(users.organizerA, "Responsive QA event — campus community workshop", 24);
});

test("brand layout is non-overlapping and captured at mobile, tablet, and desktop widths", async ({ page }) => {
  await mkdir(evidenceDirectory, { recursive: true });

  for (const role of ["participantA", "organizerA"] as const) {
    await signIn(page, role);

    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(50);

      const layout = await page.evaluate(() => {
        const rect = (selector: string) => {
          const element = document.querySelector<HTMLElement>(selector);
          if (!element) return null;
          const box = element.getBoundingClientRect();
          return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
        };
        return {
          viewportWidth: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          brand: rect(".brand-section"),
          nav: rect(".main-nav"),
          user: rect(".user-section"),
        };
      });

      expect(layout.documentWidth, `${role} at ${width}px has horizontal overflow`).toBeLessThanOrEqual(layout.viewportWidth);
      expect(layout.brand, "brand header should be present").not.toBeNull();
      expect(layout.nav, "navigation should be present after sign-in").not.toBeNull();
      expect(layout.user, "user controls should be present after sign-in").not.toBeNull();

      if (width <= 960) {
        expect(layout.nav!.top, `${role} navigation should wrap below the brand at ${width}px`).toBeGreaterThanOrEqual(layout.brand!.bottom - 1);
      } else {
        expect(layout.brand!.right, `${role} brand and navigation overlap at ${width}px`).toBeLessThanOrEqual(layout.nav!.left + 1);
        expect(layout.nav!.right, `${role} navigation and user controls overlap at ${width}px`).toBeLessThanOrEqual(layout.user!.left + 1);
      }

      await page.screenshot({
        path: join(evidenceDirectory, `${role === "participantA" ? "participant" : "organizer"}-${width}.png`),
        fullPage: true,
        animations: "disabled",
      });
    }

    if (role === "participantA") await signOut(page);
  }
});
