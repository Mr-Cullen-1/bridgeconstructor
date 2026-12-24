import { existsSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { connect, openLevels } from "../e2e/helpers.js";
import { solutions } from "../../src/games/bridge-master/__tests__/fixtures/solutions.js";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const calls = (page, type) =>
  page.evaluate((t) => window.__host.calls.filter((c) => c.type === t), type);
async function open(page, query = "") {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`/gamelab-host.html${query}`);
  await page.getByRole("button", { name: "Boshlash" }).click();
  // The mock host has no saved progress, so the robot's hint is on. It never blocks the board; these tests
  // are about the host contract (the guide itself is covered in tests/e2e/onboarding.spec.js).
  return errors;
}
// Level 1 only offers the Go button once the road is joined, so tests that need a failed bridge play level 2.
async function openLevel2(page, query = "") {
  const errors = await open(page, query);
  await openLevels(page);
  await page.getByRole("button", { name: "2-bosqich: Tayanchli ko‘prik" }).click();
  return errors;
}
const testButton = (page) => page.getByRole("button", { name: "Yurgizing", exact: true });

test("one bridge test is one attempt with the contract payloads", async ({ page }) => {
  const errors = await open(page);
  await connect(page, solutions[0]);
  await testButton(page).click();
  const dialog = page.getByRole("dialog", { name: "Barakalla!" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".save-line")).toContainText("Natija: Saqlandi");
  await page.waitForTimeout(400); // StrictMode and re-renders must not duplicate callbacks
  const [start] = await calls(page, "start"),
    [end] = await calls(page, "end");
  expect(await calls(page, "start")).toHaveLength(1);
  expect(await calls(page, "end")).toHaveLength(1);
  expect(start.payload).toMatchObject({ modeId: "default", levelId: "bridge-01" });
  expect(start.payload.attemptId).toMatch(uuid);
  expect(Number.isFinite(Date.parse(start.payload.startedAt))).toBe(true);
  expect(end.result).toMatchObject({ attemptId: start.payload.attemptId, outcome: "success" });
  expect(end.result.metrics).toMatchObject({ stars: 3, materialUsed: 56 });
  expect(end.result.metrics.score).toBeGreaterThan(0);
  expect(end.result.metrics.stabilityScore).toBeGreaterThan(0);
  expect(end.result.durationSeconds).toBeGreaterThanOrEqual(0);
  expect(Number.isFinite(Date.parse(end.result.endedAt))).toBe(true);
  expect(end.result).not.toHaveProperty("reason");
  expect(errors).toEqual([]);
});

test("a failed test is reported as failure and Retry starts a new attempt", async ({ page }) => {
  await openLevel2(page);
  await testButton(page).click(); // empty bridge: a real, failed attempt
  await expect(page.getByRole("dialog", { name: "Hechqisi yo‘q!" })).toBeVisible();
  await page.getByRole("button", { name: "Yana urinish" }).click();
  await connect(page, solutions[1]);
  await testButton(page).click();
  await expect(page.getByRole("dialog", { name: "Barakalla!" })).toBeVisible();
  const starts = await calls(page, "start"),
    ends = await calls(page, "end");
  expect(starts).toHaveLength(2);
  expect(ends.map((e) => e.result.outcome)).toEqual(["failure", "success"]);
  expect(ends[0].result).toMatchObject({ reason: "road_gap", metrics: { stars: 0, score: 0 } });
  expect(starts[0].payload.attemptId).not.toBe(starts[1].payload.attemptId);
  expect(ends[1].result.attemptId).toBe(starts[1].payload.attemptId);
});

test("exiting during a running test aborts it once, then asks the host to exit", async ({ page }) => {
  test.setTimeout(150000); // slow when the whole suite loads the machine
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page);
  await connect(page, solutions[0]);
  await testButton(page).click();
  await expect(page.locator(".countdown")).toBeVisible();
  await page.getByRole("button", { name: "Tanaffus", exact: true }).click();
  await page.getByRole("button", { name: "Chiqish", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Xayr!" })).toBeVisible();
  await page.waitForTimeout(500);
  const log = await page.evaluate(() => window.__host.calls.filter((c) => c.type !== "event").map((c) => c.type));
  expect(log).toEqual(["start", "end", "exit"]);
  const [end] = await calls(page, "end");
  expect(end.result).toMatchObject({ outcome: "aborted", reason: "player_exit", metrics: { materialUsed: 56 } });
  expect(end.result.metrics).not.toHaveProperty("stars");
});

test("leaving a level during a test aborts that attempt and the next level opens a new one", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page);
  await connect(page, solutions[0]);
  await testButton(page).click();
  await expect(page.locator(".countdown")).toBeVisible();
  await openLevels(page);
  await page.getByRole("button", { name: "2-bosqich: Tayanchli ko‘prik" }).click();
  const [end] = await calls(page, "end");
  expect(end.result).toMatchObject({ outcome: "aborted", reason: "level_change" });
  expect(await calls(page, "exit")).toHaveLength(0);
});

test("save states: error blocks the end, retry reuses the attempt, offline queues then flushes", async ({ page }) => {
  await openLevel2(page, "?save=error");
  await testButton(page).click();
  const dialog = page.getByRole("dialog", { name: "Hechqisi yo‘q!" });
  await expect(dialog.locator(".save-line")).toContainText("Boshlanish: Saqlanmadi");
  const blocked = await page.evaluate(() => {
    const [id] = window.__host.store.attempts.keys();
    return window.__host.store.saveState.attempts[id];
  });
  expect(blocked.start).toMatchObject({ status: "error", errorCode: "SERVER" });
  expect(blocked.end).toMatchObject({ status: "error", errorCode: "START_NOT_SAVED" });
  await page.evaluate(() => window.__host.setMode("normal"));
  await dialog.getByRole("button", { name: "Qayta yuborish" }).click();
  await expect(dialog.locator(".save-line")).toContainText("Natija: Saqlandi");
  const [start] = await calls(page, "start"),
    [retry] = await calls(page, "retry");
  expect(await calls(page, "start")).toHaveLength(1);
  expect(retry.attemptId).toBe(start.payload.attemptId);

  await page.evaluate(() => window.__host.setMode("offline"));
  await dialog.getByRole("button", { name: "Yana urinish" }).click();
  await testButton(page).click();
  await expect(page.getByRole("dialog", { name: "Hechqisi yo‘q!" }).locator(".save-line")).toContainText(
    "Natija: Yuborish kutilmoqda",
  );
  await page.evaluate(() => window.__host.setMode("normal"));
  await expect(page.getByRole("dialog").locator(".save-line")).toContainText("Natija: Saqlandi");
});

test("an unsaved result stays visible after the next attempt starts and opens a retry list", async ({ page }) => {
  await openLevel2(page, "?save=error");
  await testButton(page).click();
  await page.getByRole("button", { name: "Yana urinish" }).click();
  const chip = page.locator(".save-chip");
  await expect(chip).toContainText("Boshlanish: Saqlanmadi");
  await chip.click();
  const panel = page.getByRole("dialog", { name: "Saqlash holati" });
  await expect(panel.getByRole("button", { name: "Qayta yuborish" })).toHaveCount(1);
  await page.evaluate(() => window.__host.setMode("normal"));
  await panel.getByRole("button", { name: "Qayta yuborish" }).click();
  await expect(panel).toContainText("Natija: Saqlandi");
  await panel.getByRole("button", { name: "Yopish" }).click();
  await expect(testButton(page)).toBeEnabled();
});

test("language and progress updates keep the running game and show saved stars", async ({ page }) => {
  await open(page);
  await connect(page, solutions[0]);
  await expect(testButton(page)).toBeVisible();
  await page.evaluate(() => {
    window.__host.setLang("ru");
    window.__host.setProgress({
      completedLevelIds: ["bridge-01"],
      scopes: [{ modeId: "default", levelId: "bridge-01", scoreVersion: 1, attemptsCount: 2, lastResult: null,
        bestResult: { metrics: { stars: 3 } } }],
    });
  });
  await expect(page.getByRole("button", { name: "Поехали!", exact: true })).toBeVisible(); // the road is not reset
  await page.getByRole("button", { name: "Пауза", exact: true }).click();
  await page.getByRole("button", { name: "Уровни", exact: true }).click();
  await expect(page.getByRole("button", { name: "Уровень 1: Первый мост" }).getByLabel("Звёзд: 3")).toBeVisible();
  await page.getByRole("button", { name: "Закрыть", exact: true }).click();
  await page.evaluate(() => window.__host.setLang("en"));
  await expect(page.getByRole("button", { name: "Go!", exact: true })).toBeVisible();
});

test("all three languages render the intro and the game without clipped controls", async ({ page }) => {
  for (const [lang, start] of [["uz", "Boshlash"], ["ru", "Начать"], ["en", "Start"]]) {
    await page.goto(`/gamelab-host.html?lang=${lang}`);
    const cta = page.getByRole("button", { name: start });
    await expect(cta).toBeVisible();
    const box = await cta.boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(768);
  }
});

// The layout follows the container the host gives, not the window: a 360 x 640 frame inside a desktop window
// gets the phone layout, and the title, save chip and buttons of the top bar never overlap in any language.
const overlap = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
for (const [w, h] of [[320, 568], [360, 640]]) {
  for (const [lang, start, test_, again] of [["uz", "Boshlash", "Yurgizing", "Yana urinish"], ["ru", "Начать", "Поехали!", "Ещё попытка"], ["en", "Start", "Go!", "Try again"]]) {
    test(`top bar does not overlap in a ${w}x${h} frame (${lang}, save error)`, async ({ page }) => {
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.goto(`/gamelab-host.html?lang=${lang}&save=error&w=${w}&h=${h}`);
      await page.getByRole("button", { name: start }).click();
      const names = { uz: ["Tanaffus", "Bosqichlar", "2-bosqich"], ru: ["Пауза", "Уровни", "Уровень 2"], en: ["Pause", "Levels", "Level 2"] }[lang];
      await page.getByRole("button", { name: names[0], exact: true }).click();
      await page.getByRole("button", { name: names[1], exact: true }).click();
      await page.getByRole("button", { name: new RegExp(`^${names[2]}`) }).click();
      await page.getByRole("button", { name: test_, exact: true }).click(); // a failed attempt whose save is in error: the chip is shown
      await page.locator(".result-modal").waitFor();
      await page.getByRole("button", { name: again }).click();
      await expect(page.locator(".save-chip")).toBeVisible();
      const frame = await page.locator(".bridge-app").boundingBox();
      expect(frame.width).toBeLessThanOrEqual(w + 1);
      const parts = {
        back: page.locator(".hud-top .hud-btn").first(),
        title: page.locator(".kid-pill"),
        chip: page.locator(".save-chip"),
        sound: page.locator(".hud-top .hud-btn").nth(1),
        pause: page.locator(".hud-top .hud-btn").nth(2),
      };
      const boxes = {};
      for (const [name, locator] of Object.entries(parts)) {
        boxes[name] = await locator.boundingBox();
        expect(boxes[name].x, name).toBeGreaterThanOrEqual(frame.x - 0.5);
        expect(boxes[name].x + boxes[name].width, name).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
        expect(Math.min(boxes[name].width, boxes[name].height), `${name} is a big enough target`).toBeGreaterThanOrEqual(43.5);
      }
      const keys = Object.keys(boxes);
      for (const [i, a] of keys.entries())
        for (const b of keys.slice(i + 1)) expect(overlap(boxes[a], boxes[b]), `${a} overlaps ${b}`).toBe(false);
      await page.screenshot({ path: `output/playwright/frame-${w}x${h}-${lang}.png` });
    });
  }
}

test("the game stays inside its container and does not restyle the host page", async ({ page }) => {
  await open(page);
  const result = await page.evaluate(() => {
    const sentinel = document.getElementById("host-sentinel");
    const app = document.querySelector(".bridge-app").getBoundingClientRect();
    const root = document.getElementById("root").getBoundingClientRect();
    return {
      sentinelBorder: getComputedStyle(sentinel).borderTopWidth,
      bodyOverflow: getComputedStyle(document.body).overflow,
      htmlBackground: getComputedStyle(document.documentElement).backgroundColor,
      bodyBackground: getComputedStyle(document.body).backgroundColor,
      fills: Math.abs(app.height - root.height) < 1 && Math.abs(app.width - root.width) < 1,
      scrolls: document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth,
    };
  });
  expect(result).toEqual({
    sentinelBorder: "2px",
    bodyOverflow: "visible",
    htmlBackground: "rgb(255, 255, 255)",
    bodyBackground: "rgb(255, 255, 255)",
    fills: true,
    scrolls: false,
  });
});

test.describe("exported delivery/gamelab/Game.jsx", () => {
  test.skip(!existsSync("delivery/gamelab/Game.jsx"), "run npm run export:gamelab first");
  test("declares the manifest and completes a level through the same callbacks", async ({ page }) => {
    const errors = await open(page, "?artifact=1");
    const manifest = await page.evaluate(() => window.__host.manifest);
    expect(manifest).toMatchObject({ contractVersion: 1, gameId: "bridge-master", kind: "level" });
    expect(manifest.levelIds).toEqual(Array.from({ length: 20 }, (_, i) => `bridge-${String(i + 1).padStart(2, "0")}`));
    await connect(page, solutions[0]);
    await testButton(page).click();
    await expect(page.getByRole("dialog", { name: "Barakalla!" })).toBeVisible();
    expect(await calls(page, "start")).toHaveLength(1);
    expect((await calls(page, "end"))[0].result.outcome).toBe("success");
    expect(errors).toEqual([]);
  });

  test("the exported game reaches the last page and reports the final bridge", async ({ page }) => {
    const errors = await open(page, "?artifact=1");
    await openLevels(page);
    const nextPage = page.getByRole("button", { name: "Keyingi sahifa" });
    for (let n = 0; n < 3; n++) await nextPage.click();
    await expect(nextPage).toBeDisabled();
    await expect(page.locator(".level-pagination")).toContainText("16–20 / 20");
    await page.getByRole("button", { name: "20-bosqich: Usta muhandis" }).click();
    await connect(page, solutions[19]);
    await testButton(page).click();
    await expect(page.getByRole("dialog", { name: "Barakalla!" })).toBeVisible();
    await expect(page.locator(".result-done")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Keyingisi" })).toHaveCount(0);
    const [start] = await calls(page, "start");
    expect(start.payload.levelId).toBe("bridge-20");
    await expect.poll(async () => (await calls(page, "end"))[0]?.result).toMatchObject({
      attemptId: start.payload.attemptId, outcome: "success", metrics: { stars: 3 },
    });
    expect(errors).toEqual([]);
  });

  test("the exported file guides with the hand, never creates an attempt for help, and reports a failed retry once", async ({ page }) => {
    const errors = await open(page, "?artifact=1");
    await expect(page.locator(".robot-bubble-text")).toContainText("Sariq nuqtani bosing!");
    await expect(page.locator(".guide-hand")).toHaveCount(1);
    await page.getByRole("button", { name: "Nuqta A", exact: true }).click();
    await expect(page.locator(".robot-bubble-text")).toContainText("Endi B ni bosing!");
    await page.getByRole("button", { name: "Maslahatni yopish" }).click();
    await page.getByRole("button", { name: "Maslahatni ko‘rsatish" }).click();
    expect(await calls(page, "start")).toHaveLength(0); // help is not an attempt
    await openLevels(page);
    await page.getByRole("button", { name: "2-bosqich: Tayanchli ko‘prik" }).click();
    await connect(page, solutions[1].slice(0, 2));
    await testButton(page).click();
    await expect(page.getByRole("dialog", { name: "Hechqisi yo‘q!" })).toContainText("Bu yerga tayanch qo‘shing.");
    await page.getByRole("button", { name: "Yana urinish" }).click();
    await expect(page.locator(".robot-bubble-text")).toContainText("«Tayanch» tugmasini bosing!");
    await connect(page, solutions[1].filter(([, , type]) => type === "support"));
    await expect(page.locator(".robot-bubble-text")).toContainText("Ko‘prik tayyor!");
    await testButton(page).click();
    await expect(page.getByRole("dialog", { name: "Barakalla!" })).toBeVisible();
    await page.waitForTimeout(400);
    expect(await calls(page, "start")).toHaveLength(2); // one failed test, one successful test
    expect(await calls(page, "end")).toHaveLength(2);
    expect(errors).toEqual([]);
  });

  test("the exported file keeps a 320 px frame tidy", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/gamelab-host.html?artifact=1&w=320&h=568");
    await page.getByRole("button", { name: "Boshlash" }).click();
    const frame = await page.locator(".bridge-app").boundingBox();
    expect(frame.width).toBeLessThanOrEqual(321);
    const title = await page.locator(".kid-pill").boundingBox();
    expect(title.x + title.width).toBeLessThanOrEqual(frame.x + frame.width);
  });
});

test("the plank bar and every top-bar part stay inside a 320 px frame", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/gamelab-host.html?w=320&h=568");
  await page.getByRole("button", { name: "Boshlash" }).click();
  await openLevels(page);
  await page.getByRole("button", { name: "4-bosqich: Kam taxta" }).click();
  const frame = await page.locator(".bridge-app").boundingBox();
  for (const selector of [".kid-material", ".kid-pill", ".hud-buttons", ".dock", ".robot-bubble"]) {
    const box = await page.locator(selector).first().boundingBox();
    expect(box.x, selector).toBeGreaterThanOrEqual(frame.x - 0.5);
    expect(box.x + box.width, selector).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
  }
});

// ---- The delivery with the robot's voice (Game.voice.jsx) ----
// The browser's speech synthesis is replaced by a recorder, so the test hears exactly what would be spoken.
const recordSpeech = () => {
  window.__said = [];
  const voices = ["uz-UZ", "ru-RU", "en-US"].map((lang) => ({ name: `Test ${lang}`, lang, localService: true }));
  const synth = {
    getVoices: () => voices,
    speak: (u) => {
      window.__said.push({ text: u.text, lang: u.lang });
      setTimeout(() => { u.onstart?.(); u.onend?.(); }, 0);
    },
    cancel: () => {},
    addEventListener() {},
    removeEventListener() {},
  };
  Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
};
// Uzbek is spoken with a plain apostrophe (o', g'); the test compares with the typographic one used in the texts.
const said = (page) => page.evaluate(() => window.__said.map((s) => s.text.replace(/'/g, "‘")));
const lastSaid = async (page) => (await said(page)).join(" ");
async function openVoiced(page, query = "") {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(recordSpeech);
  await page.goto(`/gamelab-host.html?voice=1${query}`);
  await page.waitForFunction(() => window.__host?.manifest);
  return errors;
}

for (const [label, query] of [["source", ""], ["exported Game.voice.jsx", "&artifact=1"]]) {
  test.describe(`voiced game (${label})`, () => {
    test.skip(query && !existsSync("delivery/gamelab/Game.voice.jsx"), "run npm run export:gamelab:voice first");

    test("welcomes, repeats on tap, guides each step and stays quiet when sound is off", async ({ page }) => {
      const errors = await openVoiced(page, query);
      const manifest = await page.evaluate(() => window.__host.manifest);
      expect(manifest).toMatchObject({ gameId: "bridge-master-voice", kind: "level" });
      await page.waitForTimeout(900);
      expect(await said(page)).toEqual([]); // nothing is said before the first tap (contract §10)
      await page.getByRole("button", { name: "Tinglash" }).click();
      await expect.poll(() => lastSaid(page)).toContain("Salom! Men robot yordamchiman.");
      expect((await page.evaluate(() => window.__said))[0].lang).toBe("uz-UZ");
      await page.getByRole("button", { name: "Boshlash" }).click();
      await expect.poll(() => lastSaid(page)).toContain("1-bosqich! Sariq nuqtani bosing!");
      await page.getByRole("button", { name: "Nuqta A", exact: true }).click();
      await expect.poll(() => lastSaid(page)).toContain("Endi B ni bosing!");
      await page.getByRole("button", { name: "Ovozni o‘chirish" }).click();
      const before = (await said(page)).length;
      await page.getByRole("button", { name: "Nuqta B", exact: true }).click();
      await page.waitForTimeout(700);
      expect((await said(page)).length).toBe(before);
      await page.getByRole("button", { name: "Takrorlash" }).click(); // the speaker button always answers
      await expect.poll(async () => (await said(page)).length).toBeGreaterThan(before);
      expect(errors).toEqual([]);
    });

    test("celebrates a passed stage and comforts a failed one, in the child's language", async ({ page }) => {
      const errors = await openVoiced(page, query);
      await page.getByRole("button", { name: "Boshlash" }).click();
      await connect(page, solutions[0]);
      await testButton(page).click();
      await expect(page.getByRole("dialog", { name: "Barakalla!" })).toBeVisible();
      await expect.poll(() => lastSaid(page)).toContain("Ilk ko‘prigingizni qurdingiz! Siz 3 ta yulduz oldingiz!");
      await page.getByRole("button", { name: "Keyingisi" }).click();
      await expect.poll(() => lastSaid(page)).toContain("2-bosqich!");
      await testButton(page).click(); // nothing built
      await expect(page.getByRole("dialog", { name: "Hechqisi yo‘q!" })).toBeVisible();
      await expect.poll(() => lastSaid(page)).toContain("Siz uddalaysiz!");
      expect(errors).toEqual([]);
    });

    test("speaks Russian and English with their own voices", async ({ page }) => {
      await openVoiced(page, `${query}&lang=ru`);
      await page.getByRole("button", { name: "Послушать" }).click();
      await expect.poll(() => lastSaid(page)).toContain("Здравствуйте! Я робот-помощник.");
      expect((await page.evaluate(() => window.__said))[0].lang).toBe("ru-RU");
      await page.getByRole("button", { name: "Начать" }).click();
      await expect.poll(() => lastSaid(page)).toContain("Уровень 1!");
    });
  });
}

test("the silent game never touches speech synthesis and shows no speaker button", async ({ page }) => {
  await page.addInitScript(recordSpeech);
  await page.goto("/gamelab-host.html");
  await page.getByRole("button", { name: "Boshlash" }).click();
  await page.getByRole("button", { name: "Nuqta A", exact: true }).click();
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => window.__said)).toEqual([]);
  await expect(page.locator(".voice-btn")).toHaveCount(0);
});
