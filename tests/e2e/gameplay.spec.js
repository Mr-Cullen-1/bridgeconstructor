import { test, expect } from "@playwright/test";
import { solutions } from "../../src/games/bridge-master/__tests__/fixtures/solutions.js";
import { connect, start, win, choose, testButton, openLevels, TITLES } from "./helpers.js";

const failure = (page) => page.getByRole("dialog", { name: "Hechqisi yo‘q!" });
const tryAgain = (page) => page.getByRole("button", { name: "Yana urinish" });
const star3 = (page) => page.getByLabel("3 yulduz", { exact: true });

test("all levels can be completed, replayed and selected", async ({ page }) => {
  test.setTimeout(480000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await start(page);
  for (let i = 0; i < solutions.length; i++) {
    await connect(page, solutions[i]);
    if (i > 0 && i < 5) {
      // The mast stands on the far edge of the planks, clear of the tyres.
      const mast = await page.locator(".sc-mast img").boundingBox();
      const socket = await page.locator(`[data-tour="node-${i === 1 ? "b" : "c"}"] .node-core`).boundingBox();
      const roads = await page.locator(".sc-edge-road img").evaluateAll(elements =>
        elements.map(el => el.getBoundingClientRect().top));
      expect(Math.abs(mast.x + mast.width / 2 - socket.x - socket.width / 2)).toBeLessThan(1);
      expect(Math.min(...roads.map(y => Math.abs(y - socket.y - socket.height / 2)))).toBeLessThan(1);
    }
    await win(page);
    await expect(star3(page)).toBeVisible();
    if (i + 1 < solutions.length) await page.getByRole("button", { name: "Keyingisi" }).click();
  }
  // Last level: no "Next"; the way on is the level list.
  await expect(page.locator(".result-done")).toContainText("hamma bosqichlarni tugatdingiz");
  await expect(page.getByRole("button", { name: "Keyingisi" })).toHaveCount(0);
  await page.getByRole("button", { name: "Qaytadan" }).click();
  await openLevels(page);
  await expect(page.locator(".level-pagination")).toContainText("16–20 / 20");
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Oldingi sahifa" }).click();
  await page.getByRole("button", { name: "1-bosqich: Birinchi ko‘prik" }).click();
  await page.getByRole("button", { name: "Boshlash" }).click();
  await openLevels(page);
  await expect(page.locator(".level-choice")).toHaveCount(5);
  await expect(page.locator(".level-pagination")).toContainText("1–5 / 20");
  await expect(page.getByRole("button", { name: "1-bosqich: Birinchi ko‘prik" }).getByLabel("3 yulduz", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("empty, incomplete and unsupported bridges fail kindly and can be repaired", async ({ page }) => {
  await start(page);
  // Level 1 only shows the Go button once the road is complete, so the empty/partial bridge is
  // reached from level 2, where it is always on screen.
  await choose(page, 2, TITLES[1]);
  for (const pairs of [[], [["a", "b"]]]) {
    await connect(page, pairs);
    await testButton(page).click();
    await expect(failure(page)).toBeVisible();
    await expect(page.getByRole("dialog")).toContainText("Yo‘lning bir qismi ulanmagan.");
    await tryAgain(page).click();
  }
  await connect(page, solutions[1].slice(1, 2)); // b-e finishes the road
  await testButton(page).click();
  await expect(failure(page)).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("Bu yerga tayanch qo‘shing.");
  await tryAgain(page).click();
  await connect(page, solutions[1].filter(([, , type]) => type === "support"));
  await win(page);
});

test("the Go button appears only when the road is ready (level 1)", async ({ page }) => {
  await start(page);
  await expect(testButton(page)).toHaveCount(0);
  await connect(page, solutions[0].slice(0, 3));
  await expect(testButton(page)).toHaveCount(0);
  await connect(page, solutions[0].slice(3));
  await expect(testButton(page)).toBeVisible();
  await expect(page.locator(".test-button.is-ready")).toHaveCount(1);
});

test("level four: the failure screen names one reason without giving the answer, and the optimal bridge wins", async ({ page }) => {
  await start(page);
  await choose(page, 4, TITLES[3]);
  await connect(page, [
    ["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"],
    ["a", "f", "support"], ["c", "f", "support"], ["e", "f", "support"],
  ]);
  await testButton(page).click();
  await expect(failure(page)).toBeVisible();
  await expect(failure(page)).toContainText("Bu yerga tayanch qo‘shing.");
  await tryAgain(page).click();
  await page.getByRole("button", { name: "O‘chirish", exact: true }).waitFor();
  for (const pair of ["A–B", "B–C", "C–D", "D–E"]) {
    await page.getByRole("button", { name: `Bo‘lak ${pair}`, exact: true }).click();
    await page.getByRole("button", { name: "Tanlangan bo‘lakni o‘chirish", exact: true }).click();
  }
  await page.getByRole("button", { name: "Yo‘l", exact: true }).click();
  await connect(page, [["a", "c"], ["c", "e"]]);
  await win(page);
  await expect(star3(page)).toBeVisible();
});

test("running out of planks is explained and the material bar fills", async ({ page }) => {
  await start(page);
  await choose(page, 4, TITLES[3]);
  const bar = page.locator(".kid-bar-fill");
  await expect(bar).toHaveCount(1);
  await connect(page, [
    ["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"],
    ["a", "f", "support"], ["b", "f", "support"], ["c", "f", "support"], ["d", "f", "support"],
  ]);
  await expect(page.getByRole("status")).toContainText("Taxta tugadi");
  const width = await bar.evaluate((el) => el.getBoundingClientRect().width / el.parentElement.getBoundingClientRect().width);
  expect(width).toBeGreaterThan(0.8);
});

test("lower timber supports use two piers without a pre-drawn route", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 675 });
  await start(page);
  await openLevels(page);
  await page.getByRole("button", { name: "Keyingi sahifa" }).click();
  await page.getByRole("button", { name: "7-bosqich: Pastki tayanch" }).click();
  await expect(page.locator(".bridge-scene line")).toHaveCount(0);
  await connect(page, solutions[6]);
  await expect(page.locator(".sc-pier")).toHaveCount(2);
  await expect(page.locator(".robot-bubble-text")).toContainText("Ko‘prikni sinab ko‘ring!");
  await win(page);
  await expect(star3(page)).toBeVisible();
});

test("normal-motion partial bridge drives to the gap and falls", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await start(page);
  await choose(page, 2, TITLES[1]);
  await connect(page, [["a", "b"]]);
  await testButton(page).click();
  await expect(page.locator(".countdown")).toBeVisible();
  await expect(page.locator(".play-tray")).toBeHidden();
  await expect(page.locator(".countdown")).toBeHidden();
  await expect(page.locator(".play-tray")).toBeHidden();
  await expect(failure(page)).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("Yo‘lning bir qismi ulanmagan.");
  await tryAgain(page).click();
  await expect(page.locator(".play-tray")).toBeVisible();
});

test("a weak but valid bridge fails, keeps its pieces and succeeds after repair", async ({ page }) => {
  await start(page);
  await choose(page, 2, TITLES[1]);
  await connect(page, solutions[1].slice(0, -1));
  await testButton(page).click();
  await expect(failure(page)).toBeVisible();
  await tryAgain(page).click();
  await page.getByRole("button", { name: "Tayanch", exact: true }).click();
  await page.getByRole("button", { name: "Nuqta E" }).click();
  await page.getByRole("button", { name: "Nuqta F" }).click();
  await win(page);
});

test("keyboard, delete, undo, redo and sound controls work", async ({ page }) => {
  await start(page);
  for (const id of ["A", "B"]) {
    await page.getByRole("button", { name: `Nuqta ${id}` }).focus();
    await page.keyboard.press("Enter");
  }
  await connect(page, solutions[0].slice(1));
  await expect(testButton(page)).toBeVisible();
  await page.getByRole("button", { name: "Bo‘lak A–B" }).click();
  await page.keyboard.press("Delete");
  await expect(testButton(page)).toHaveCount(0);
  await page.keyboard.press("Control+z");
  await expect(testButton(page)).toBeVisible();
  await page.keyboard.press("Control+y");
  await expect(testButton(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Ovozni yoqish" }).click();
  await expect(page.getByRole("button", { name: "Ovozni o‘chirish" })).toBeVisible();
});

test("pause freezes an active test and resumes through success", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await start(page);
  await connect(page, solutions[0]);
  await testButton(page).click();
  await page.getByRole("button", { name: "Tanaffus" }).click();
  await expect(page.getByRole("dialog", { name: "Dam olamizmi?" })).toBeVisible();
  await page.getByRole("button", { name: "Davom etish" }).click();
  await expect(page.getByRole("dialog", { name: "Barakalla!" })).toBeVisible();
  const confetti = page.locator(".confetti i");
  await expect(confetti.first()).toBeAttached();
  await confetti.evaluateAll(pieces => Promise.all(pieces.flatMap(piece => piece.getAnimations().map(a => a.finished))));
  expect(await confetti.evaluateAll(pieces => pieces.every(piece => getComputedStyle(piece).opacity === "0"))).toBe(true);
});
