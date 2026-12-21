import { test, expect } from "@playwright/test";
import { press } from "./helpers.js";

// These tests start as a brand-new player: no saved list of seen lessons (the other specs set it).
test.use({ storageState: { cookies: [], origins: [] } });

const SHOTS = "output/playwright";
const say = (page) => page.locator(".robot-bubble-text");
const hand = (page) => page.locator(".guide-hand");
const node = (page, id) => page.getByRole("button", { name: `Nuqta ${id}`, exact: true });
const start = (page, touch) => press(page.getByRole("button", { name: "Boshlash" }), touch);
const undoButton = (page) => page.getByRole("button", { name: "Ortga qaytarish" });
const box = async (locator) => (await locator.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
const link = async (page, pairs, touch) => {
  for (const [a, b] of pairs) {
    await press(node(page, a), touch);
    await press(node(page, b), touch);
  }
};
async function goToLevel(page, touch, n, title) {
  await press(page.getByRole("button", { name: "Tanaffus", exact: true }), touch);
  await press(page.getByRole("button", { name: "Bosqichlar", exact: true }), touch);
  await press(page.getByRole("button", { name: `${n}-bosqich: ${title}`, exact: true }), touch);
}

// The fingertip is the hand element's own origin; it has to rest on the dot the robot names.
async function expectHandOn(page, id, label) {
  await expect(hand(page)).toHaveCount(1);
  await expect(page.locator(".guide")).toHaveAttribute("data-hand", `node-${id}`);
  const tip = await page.locator(".guide-hand").evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top };
  });
  const dot = await box(node(page, id.toUpperCase()).locator(".node-core"));
  expect(Math.abs(tip.x - (dot.x + dot.width / 2)), `${label}: fingertip x on ${id}`).toBeLessThanOrEqual(3);
  expect(Math.abs(tip.y - (dot.y + dot.height / 2)), `${label}: fingertip y on ${id}`).toBeLessThanOrEqual(3);
}
// The glove must not hide the letter of the node it points at: the pixels of the letter are the same
// with and without the guide layer (reduced motion keeps the scene still for this comparison).
async function expectLetterVisible(page, id, label) {
  await expectUncovered(page, await box(node(page, id.toUpperCase()).locator(".node-label")), `${label}: letter ${id}`);
}
async function expectUncovered(page, clip, label) {
  await page.waitForTimeout(150);
  const withGuide = await page.screenshot({ clip, animations: "disabled" });
  await page.addStyleTag({ content: ".guide { visibility: hidden !important; }" });
  const without = await page.screenshot({ clip, animations: "disabled" });
  await page.evaluate(() => [...document.querySelectorAll("style")].filter((el) => el.textContent.includes(".guide { visibility: hidden !important; }")).forEach((el) => el.remove()));
  // Count the pixels that changed a lot; a soft shadow at the edge is fine, a glove over the letter is not.
  const changed = await page.evaluate(async ([a, b]) => {
    const load = (data) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0);
          resolve(ctx.getImageData(0, 0, img.width, img.height).data);
        };
        img.src = "data:image/png;base64," + data;
      });
    const [x, y] = await Promise.all([load(a), load(b)]);
    let n = 0;
    for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 120) n++;
    return n / (x.length / 4);
  }, [withGuide.toString("base64"), without.toString("base64")]);
  expect(changed, `${label}: the hand does not cover it`).toBeLessThan(0.08);
}
async function expectBubbleClear(page, label) {
  const bubble = await box(page.locator(".robot-bubble"));
  const view = page.viewportSize();
  expect(bubble.x, `${label}: bubble inside left`).toBeGreaterThanOrEqual(0);
  expect(bubble.x + bubble.width, `${label}: bubble inside right`).toBeLessThanOrEqual(view.width + 1);
  expect(bubble.y + bubble.height, `${label}: bubble inside bottom`).toBeLessThanOrEqual(view.height + 1);
  for (const target of await page.locator("[data-tour^='node-']").all()) {
    const n = await box(target.locator(".node-core"));
    const apart = n.x + n.width <= bubble.x || n.x >= bubble.x + bubble.width || n.y + n.height <= bubble.y || n.y >= bubble.y + bubble.height;
    expect(apart, `${label}: the bubble does not cover a node`).toBe(true);
  }
}

test("level one is taught by tapping: A, then B, then the next piece, then the Go button", async ({ page, isMobile }) => {
  test.setTimeout(120000);
  const tag = isMobile ? "m" : "d";
  await page.goto("/");
  await start(page, isMobile);
  await expect(page.getByRole("dialog")).toHaveCount(0); // no extra dialog between Start and the game

  await expect(say(page)).toContainText("Sariq nuqtani bosing!");
  await expectHandOn(page, "a", "A");
  await expectLetterVisible(page, "a", "A");
  await expect(page.locator(".guide-ghost")).toHaveCount(0); // nothing is drawn before the first dot is chosen
  await expectBubbleClear(page, "A");
  await page.screenshot({ path: `${SHOTS}/guide-1-tapA-${tag}.png` });
  await press(node(page, "A"), isMobile);

  await expect(say(page)).toContainText("Endi B ni bosing!");
  await expectHandOn(page, "b", "B");
  await expectLetterVisible(page, "b", "B");
  await expect(page.locator(".guide-ghost")).toHaveCount(1);
  await page.screenshot({ path: `${SHOTS}/guide-2-tapB-${tag}.png` });
  await press(node(page, "B"), isMobile);

  // A–B is built: the hand moves on to the next piece and never stays on the finished one.
  await expect(say(page)).toContainText("B ni bosing!");
  await expectHandOn(page, "b", "B again");
  await expect(page.locator(".guide-ghost")).toHaveCount(0); // no sample line over a built piece
  await press(node(page, "B"), isMobile);
  await expect(say(page)).toContainText("Endi C ni bosing!");
  await expectHandOn(page, "c", "C");
  await press(node(page, "C"), isMobile);
  await expect(say(page)).toContainText("C ni bosing!");
  await expectHandOn(page, "c", "C again");
  await expect(page.locator(".guide-ghost")).toHaveCount(0);
  await page.screenshot({ path: `${SHOTS}/guide-3-road-${tag}.png` });
  await link(page, [["C", "D"], ["D", "E"]], isMobile);

  await expect(say(page)).toContainText("Ko‘prik tayyor!");
  await expect(hand(page)).toHaveCount(1);
  await expect(page.locator(".guide")).toHaveAttribute("data-hand", "test");
  await expect(page.locator(".guide-ghost")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Tushunarli" })).toHaveCount(0);
  // The hand rests on the right rim of the Go button, so the caption (the left 70%) stays readable.
  const go = await box(page.getByRole("button", { name: "Yurgizing", exact: true }));
  await expectUncovered(page, { x: go.x, y: go.y, width: go.width * 0.7, height: go.height }, "Go button");
  await page.screenshot({ path: `${SHOTS}/guide-4-ready-${tag}.png` });
  await press(page.getByRole("button", { name: "Yurgizing", exact: true }), isMobile);
  await expect(page.getByRole("dialog", { name: "Barakalla!" })).toBeVisible();
});

test("a wrong dot is not scolded: the robot points back at the dot to drop", async ({ page, isMobile }) => {
  await page.goto("/");
  await start(page, isMobile);
  await press(node(page, "D"), isMobile);
  await expect(say(page)).toContainText("D");
  await expectHandOn(page, "d", "wrong dot");
  await press(node(page, "D"), isMobile); // tapping again drops it
  await expectHandOn(page, "a", "back to A");
});

test("undo and redo recompute the hint; the board is never blocked", async ({ page, isMobile }) => {
  await page.goto("/");
  await start(page, isMobile);
  await link(page, [["A", "B"], ["B", "C"], ["C", "D"], ["D", "E"]], isMobile);
  await expect(say(page)).toContainText("Ko‘prik tayyor!");
  await press(undoButton(page), isMobile);
  await expect(say(page)).toContainText("D ni bosing!");
  await expectHandOn(page, "d", "after undo");
  await press(undoButton(page), isMobile);
  await expectHandOn(page, "c", "after second undo");
  if (!isMobile) {
    await page.keyboard.press("Control+y");
    await expectHandOn(page, "d", "after redo");
  }
  await link(page, [["C", "D"], ["D", "E"]], isMobile); // the overlay did not swallow any tap
  await expect(say(page)).toContainText("Ko‘prik tayyor!");
});

test("level two: one hint after another, never a stale one", async ({ page, isMobile }) => {
  test.setTimeout(120000);
  const tag = isMobile ? "m" : "d";
  await page.goto("/");
  await start(page, isMobile);
  await goToLevel(page, isMobile, 2, "Tayanchli ko‘prik");
  await expect(say(page)).toContainText("Avval yo‘lni ulang!");
  await link(page, [["A", "B"], ["B", "E"]], isMobile);
  await expect(say(page)).toContainText("«Tayanch» tugmasini bosing!");
  await expect(page.locator(".guide")).toHaveAttribute("data-hand", "tool-support");
  await press(page.getByRole("button", { name: "Tayanch", exact: true }), isMobile);
  await expect(say(page)).toContainText("F va A ni ulang!");
  await press(node(page, "F"), isMobile);
  await expect(say(page)).toContainText("Endi A ni bosing!");
  await expectHandOn(page, "a", "F→A");
  await press(node(page, "A"), isMobile);
  await expect(say(page)).toContainText("Endi F va B ni ulang!");
  await page.screenshot({ path: `${SHOTS}/guide-5-level2-supports-${tag}.png` });
  await link(page, [["F", "B"]], isMobile);
  await expect(say(page)).toContainText("F va E ni ulang!");
  await link(page, [["F", "E"]], isMobile);
  await expect(say(page)).toContainText("Ko‘prik tayyor!");
  await expect(page.locator(".guide")).toHaveAttribute("data-hand", "test");
});

test("× closes the hint of this level only; the robot brings it back from the bridge as it is", async ({ page, isMobile }) => {
  await page.goto("/");
  await start(page, isMobile);
  await press(page.getByRole("button", { name: "Maslahatni yopish" }), isMobile);
  await expect(hand(page)).toHaveCount(0);
  await expect(say(page)).toHaveCount(0);
  await link(page, [["A", "B"], ["B", "C"]], isMobile);
  await press(page.getByRole("button", { name: "Maslahatni ko‘rsatish" }), isMobile);
  await expect(say(page)).toContainText("C ni bosing!");
  await expectHandOn(page, "c", "reopened");
  await press(page.getByRole("button", { name: "Maslahatni yopish" }), isMobile);
  await goToLevel(page, isMobile, 2, "Tayanchli ko‘prik");
  await expect(say(page)).toContainText("Avval yo‘lni ulang!"); // the next level helps again
});

test("after a failed test the bridge stays, the problem spot is marked and the robot says what is missing", async ({ page, isMobile }) => {
  test.setTimeout(120000);
  const tag = isMobile ? "m" : "d";
  await page.goto("/");
  await start(page, isMobile);
  await goToLevel(page, isMobile, 2, "Tayanchli ko‘prik");
  await link(page, [["A", "B"], ["B", "E"]], isMobile);
  await press(page.getByRole("button", { name: "Yurgizing", exact: true }), isMobile);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Bu yerga tayanch qo‘shing.", { timeout: 20000 });
  await page.screenshot({ path: `${SHOTS}/guide-6-failed-${tag}.png` });
  await press(page.getByRole("button", { name: "Yana urinish" }), isMobile);
  await expect(page.locator(".edge-hit")).toHaveCount(2); // the built road is still there
  await expect(say(page)).toContainText("«Tayanch» tugmasini bosing!");
  await expect(hand(page)).toHaveCount(1);
  await page.screenshot({ path: `${SHOTS}/guide-7-retry-help-${tag}.png` });
});

test("the bin teaches selection before removing only the chosen plank", async ({ page, isMobile }) => {
  await page.goto("/");
  await start(page, isMobile);
  await goToLevel(page, isMobile, 2, "Tayanchli ko‘prik");
  const bin = page.locator('[data-tour="remove"]');
  const support = page.locator(".tool-support");
  await expect(bin).toBeDisabled();
  await expect(support).toHaveCSS("filter", "none");
  await expect(support.locator("span")).toBeVisible();
  await link(page, [["A", "B"], ["B", "E"]], isMobile);
  await expect(say(page)).toContainText("«Tayanch» tugmasini bosing!");
  await press(bin, isMobile);
  await expect(say(page)).toContainText("O‘chirmoqchi bo‘lgan bo‘lakni bosing.");
  await expect(page.locator(".edge-hit.is-choice")).toHaveCount(2);
  await expect(hand(page)).toHaveCount(0);
  const plank = page.getByRole("button", { name: "Bo‘lak A–B" });
  await press(plank, isMobile);
  await expect(plank).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".guide")).toHaveAttribute("data-hand", "remove");
  await expect(say(page)).toContainText("Endi «O‘chirish» tugmasini bosing.");
  await expect(page.locator(".edge-hit")).toHaveCount(2);
  await press(bin, isMobile);
  await expect(plank).toHaveCount(0);
  await expect(page.locator(".edge-hit")).toHaveCount(1);
  await press(undoButton(page), isMobile);
  await expect(plank).toHaveCount(1);
  await expect(say(page)).toContainText("«Tayanch» tugmasini bosing!");
});

test("the guide stays on screen with the page unscrolled", async ({ page, isMobile }) => {
  await page.goto("/");
  await start(page, isMobile);
  await expect(say(page)).toBeVisible();
  const overflow = await page.evaluate(() => ({
    x: document.documentElement.scrollWidth - innerWidth,
    y: document.documentElement.scrollHeight - innerHeight,
  }));
  expect(overflow.x).toBeLessThanOrEqual(0);
  expect(overflow.y).toBeLessThanOrEqual(0);
});
