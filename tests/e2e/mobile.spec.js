import { test, expect } from "@playwright/test";
import { solutions } from "../../src/games/bridge-master/__tests__/fixtures/solutions.js";
import { connect, start, win } from "./helpers.js";

for (const viewport of [{ width: 360, height: 800 }, { width: 800, height: 360 }]) {
  test(`all levels complete by touch at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    test.setTimeout(480000);
    await page.setViewportSize(viewport);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");
    await page.getByRole("button", { name: "Boshlash" }).tap();
    for (let level = 0; level < solutions.length; level++) {
      for (const button of await page.locator(".dock button").all()) {
        if (!(await button.isVisible())) continue;
        const bounds = await button.boundingBox();
        expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
        expect(bounds.height).toBeGreaterThanOrEqual(43.9);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await connect(page, solutions[level], true);
      if (level === 0) await page.screenshot({ path: `output/playwright/mobile-${viewport.width}-level-1.png` });
      await win(page, true);
      await expect(page.getByLabel("3 yulduz", { exact: true })).toBeVisible();
      if (level + 1 < solutions.length) await page.getByRole("button", { name: "Keyingisi" }).tap();
    }
    await expect(page.getByRole("button", { name: "Keyingisi" })).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test("landscape remains usable and can exit then come back", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 360 });
  await start(page);
  await connect(page, solutions[0], true);
  await win(page);
  await page.getByRole("button", { name: "Qaytadan" }).click();
  await page.getByRole("button", { name: "Boshlash" }).click(); // level 1 shows its welcome screen again
  await page.getByRole("button", { name: "Tanaffus" }).click();
  await page.getByRole("button", { name: "Chiqish", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Xayr!" })).toBeVisible();
  await page.getByRole("button", { name: "O‘yinga qaytish" }).click();
  await expect(page.locator(".kid-pill")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
