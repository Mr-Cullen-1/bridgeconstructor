import { test, expect } from "@playwright/test";
import { start, connect, win, fitsPage, openLevels } from "./helpers.js";
import { solutions } from "../../src/games/bridge-master/__tests__/fixtures/solutions.js";

// The sizes the task lists, plus 1024x551 (the shortest height a tablet browser leaves).
const VIEWPORTS = [
  [320, 568], [360, 640], [360, 800], [390, 844], [412, 915], [568, 320], [740, 360],
  [800, 360], [844, 390], [768, 1024], [1024, 600], [1024, 768], [1366, 768], [1920, 1080], [1024, 551],
].map(([width, height]) => ({ width, height }));
const inside = (box, viewport) =>
  box.x >= -0.5 && box.y >= -0.5 && box.x + box.width <= viewport.width + 0.5 && box.y + box.height <= viewport.height + 0.5;

for (const viewport of VIEWPORTS) {
  test(`welcome screen, game and dock fit ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    expect(await fitsPage(page)).toBe(true);
    const cta = page.getByRole("button", { name: "Boshlash" });
    expect(inside(await cta.boundingBox(), viewport)).toBe(true);
    const bridge = page.locator(".ki-scene .ki-bridge");
    await expect(bridge.locator("img")).toHaveCount(4);
    const deck = await bridge.boundingBox();
    const truck = await page.locator(".ki-truck").boundingBox();
    const robot = await page.locator(".ki-mascot").boundingBox();
    const flag = await page.locator(".ki-flag").boundingBox();
    for (const box of [deck, truck, robot, flag]) expect(inside(box, viewport)).toBe(true);
    expect(truck.x + truck.width).toBeGreaterThan(deck.x);
    expect(truck.y + truck.height).toBeGreaterThan(deck.y);
    expect(truck.y + truck.height).toBeLessThan(deck.y + deck.height / 2);
    expect(robot.x + robot.width).toBeLessThan(flag.x);
    expect(deck.y + deck.height).toBeLessThan((await page.locator(".ki-panel").boundingBox()).y);
    await page.screenshot({ path: `output/playwright/intro-${viewport.width}x${viewport.height}.png` });
    await cta.click();
    await expect(page.locator('.world-canvas[data-renderer="layered"]')).toBeVisible();
    // The HUD: back, level pill, sound, pause, and the dock — all reachable and on screen.
    for (const name of ["Orqaga", "Ovozni yoqish", "Tanaffus"]) {
      expect(inside(await page.getByRole("button", { name }).boundingBox(), viewport)).toBe(true);
    }
    expect(inside(await page.locator(".kid-pill").boundingBox(), viewport)).toBe(true);
    for (const button of await page.locator(".dock button").all()) {
      if (await button.isVisible()) expect(inside(await button.boundingBox(), viewport)).toBe(true);
    }
    // Every node is a big enough target for a small finger.
    for (const node of await page.getByRole("button", { name: /^Nuqta / }).all()) {
      const target = await node.locator("circle").first().boundingBox();
      expect(target.width).toBeGreaterThanOrEqual(43.9);
    }
    await connect(page, solutions[0]);
    await page.screenshot({ path: `output/playwright/game-${viewport.width}x${viewport.height}.png` });
    // The robot's sentence and the Go button must not cover each other.
    const go = await page.getByRole("button", { name: "Yurgizing", exact: true }).boundingBox();
    const say = await page.locator(".robot-bubble-say").first().boundingBox();
    const apart = go.x + go.width <= say.x || say.x + say.width <= go.x || go.y + go.height <= say.y || say.y + say.height <= go.y;
    expect(apart).toBe(true);
    await win(page);
    expect(await fitsPage(page)).toBe(true);
    for (const button of await page.getByRole("dialog").getByRole("button").all()) {
      expect(inside(await button.boundingBox(), viewport)).toBe(true);
    }
  });
}

test("selecting and deleting a segment keeps node hit targets aligned", async ({ page }) => {
  await start(page);
  await connect(page, solutions[0]);
  await page.getByRole("button", { name: "Bo‘lak A–B" }).click();
  await page.keyboard.press("Delete");
  await expect(page.getByRole("button", { name: "Yurgizing", exact: true })).toHaveCount(0);
  await connect(page, [["a", "b"]]);
  await expect(page.getByRole("button", { name: "Yurgizing", exact: true })).toBeVisible();
  await openLevels(page);
  await expect(page.getByRole("dialog", { name: "Bosqichni tanlang" })).toBeVisible();
});

test("normal-motion world animates and a hidden tab pauses the whole simulation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await start(page);
  const canvas = page.locator('.world-canvas[data-renderer="layered"]');
  await expect(canvas).toBeVisible();
  const moving = await canvas.screenshot();
  await page.waitForTimeout(450);
  expect((await canvas.screenshot()).equals(moving)).toBe(false);
  await connect(page, solutions[0]);
  await page.getByRole("button", { name: "Yurgizing", exact: true }).click();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const paused = page.getByRole("dialog", { name: "Dam olamizmi?" });
  await expect(paused).toBeVisible();
  await expect(paused).toHaveCSS("transform", "none"); // entrance animation finished
  const frozen = await canvas.screenshot();
  await page.waitForTimeout(7500);
  expect((await canvas.screenshot()).equals(frozen)).toBe(true);
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(paused).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Barakalla!" })).toHaveCount(0);
  await page.getByRole("button", { name: "Davom etish" }).click();
  await expect(page.getByRole("dialog", { name: "Barakalla!" })).toBeVisible();
});
