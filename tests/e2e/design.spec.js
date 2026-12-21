import { test, expect } from "@playwright/test";
import { connect, start, win, openLevels, choose, TITLES } from "./helpers.js";
import { solutions } from "../../src/games/bridge-master/__tests__/fixtures/solutions.js";

for (const viewport of [
  { width: 1366, height: 768 },
  { width: 320, height: 568 },
  { width: 800, height: 360 },
]) {
  test(`level list shows four pages of five at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await start(page);
    await openLevels(page);
    const dialog = page.getByRole("dialog", { name: "Bosqichni tanlang" });
    await expect(dialog.locator(".level-choice")).toHaveCount(5);
    await expect(dialog.locator(".level-pagination")).toContainText("1–5 / 20");
    await expect(page.getByRole("button", { name: "1-bosqich: Birinchi ko‘prik" })).toContainText("Shu yerda");
    await page.waitForTimeout(450);
    const box = await dialog.boundingBox();
    for (const button of await dialog.getByRole("button").all()) {
      const b = await button.boundingBox();
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.y + b.height).toBeLessThanOrEqual(viewport.height);
      expect(b.y + b.height).toBeLessThanOrEqual(box.y + box.height + 1);
    }
    await page.screenshot({ path: `output/playwright/levels-${viewport.width}.png` });
    await page.getByRole("button", { name: "5-bosqich: Baland qirg‘oq" }).click();
    await expect(page.locator(".kid-pill")).toHaveText("5-bosqich");
    await openLevels(page);
    await expect(page.getByRole("button", { name: "5-bosqich: Baland qirg‘oq" })).toContainText("Shu yerda");
    for (let i = 1; i <= 3; i++) {
      await page.getByRole("button", { name: "Keyingi sahifa" }).click();
      await expect(dialog.locator(".level-choice")).toHaveCount(5);
      await expect(dialog.locator(".level-pagination")).toContainText(`${5 * i + 1}–${5 * i + 5} / 20`);
    }
    await page.getByRole("button", { name: "20-bosqich: Usta muhandis" }).click();
    await expect(page.locator(".kid-pill")).toHaveText("20-bosqich");
  });

  test(`dialogs stay usable through failure, pause and success at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const inspect = async (state) => {
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await page.waitForTimeout(450);
      for (const button of await dialog.getByRole("button").all()) {
        const b = await button.boundingBox();
        expect(b.y).toBeGreaterThanOrEqual(0);
        expect(b.y + b.height).toBeLessThanOrEqual(viewport.height);
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(viewport.width);
      }
      await page.screenshot({ path: `output/playwright/dialog-${viewport.width}-${state}.png` });
    };
    await start(page);
    await choose(page, 2, TITLES[1]);
    await page.getByRole("button", { name: "Yurgizing", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Hechqisi yo‘q!" })).toBeVisible();
    await inspect("failed");
    await page.getByRole("button", { name: "Yana urinish" }).click();
    await page.getByRole("button", { name: "Tanaffus" }).click();
    await inspect("paused");
    await page.getByRole("button", { name: "Davom etish" }).click();
    await connect(page, solutions[1]);
    await win(page);
    await inspect("success");
    await page.getByRole("button", { name: "Bosqichlar", exact: true }).click();
    await expect(page.getByRole("button", { name: "2-bosqich: Tayanchli ko‘prik" }).getByLabel("3 yulduz", { exact: true })).toBeVisible();
  });
}
