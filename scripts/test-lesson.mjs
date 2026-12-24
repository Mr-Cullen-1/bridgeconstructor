import assert from "node:assert/strict";
import { readFileSync, readdirSync, realpathSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { chromium, expect as baseExpect } from "@playwright/test";
import { readZip } from "./zip.mjs";
import { allSegments } from "../src/games/bridge-master/voice/segments.js";
import { speechIds, speechText } from "../src/lesson/speech.js";
import { solutions } from "../src/games/bridge-master/__tests__/fixtures/solutions.js";
import { connect } from "../tests/e2e/helpers.js";

const expect = baseExpect.configure({ timeout: 15000 });
// Checks the lesson package the way the platform would run it: the package contents, then the real src/Lesson.jsx in a
// page with `@lesson/runtime` replaced by a recording stand-in (tests/platform/runtime.js). Nothing may leave the page.
const base = realpathSync.native(fileURLToPath(new URL("../", import.meta.url)));
const zipEntries = readZip(readFileSync(join(base, "delivery", "BridgeMasterLesson.zip")));
assert.deepEqual(zipEntries.map((e) => e.name), ["lesson.json", "lesson.analytics.json", "src/Lesson.jsx"]);
const [manifest, analytics] = zipEntries.slice(0, 2).map((e) => JSON.parse(e.data.toString()));
assert.deepEqual(manifest, { format: "coddy-lesson", version: 1, runtimeVersion: 1, entry: "src/Lesson.jsx", languages: ["uz", "ru"], resources: { "lesson.analytics.json": "lesson.analytics.json" } });
assert.equal(analytics.schemaVersion, 1);
assert.equal(analytics.screens.length, 1);
const source = zipEntries[2].data.toString();
assert.equal(source, readFileSync(join(base, "delivery", "lesson", "src", "Lesson.jsx"), "utf8"));
assert(!/(fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|createRoot|speechSynthesis)/.test(source), "no storage, network or browser voice in the lesson file");

const levelDirectory = new URL("../src/games/bridge-master/levels/", import.meta.url);
const levels = readdirSync(levelDirectory).filter((n) => /^bridge-\d+\.json$/.test(n)).sort().map((n) => JSON.parse(readFileSync(new URL(n, levelDirectory), "utf8")));
const ids = speechIds(levels);
const keyOf = new Map([...ids].map(([key, id]) => [id, key]));

const entry = join(base, "delivery", "lesson", "src", "Lesson.jsx").replaceAll("\\", "/");
const runner = `
import React from "react";
import { createRoot } from "react-dom/client";
import Lesson, { LESSON_AUDIO } from ${JSON.stringify(entry)};
window.AUDIO = LESSON_AUDIO; window.finished = []; window.exits = 0;
const root = createRoot(document.getElementById("root"));
const props = { lang: "uz", onFinished: (r) => window.finished.push(r), onClose: () => { window.exits++; } };
window.draw = (update) => { Object.assign(props, update); root.render(React.createElement(React.StrictMode, null, React.createElement(Lesson, props))); };
window.draw({});
`;
const built = await build({
  configFile: false, logLevel: "warn", root: base,
  resolve: { alias: { "@lesson/runtime": join(base, "tests", "platform", "runtime.js") } },
  define: { "process.env.NODE_ENV": JSON.stringify("development") },
  plugins: [{ name: "runner", resolveId(id) { if (id === "virtual:runner") return "\0runner.js"; }, load(id) { if (id === "\0runner.js") return runner; } }],
  build: { write: false, minify: false, rollupOptions: { input: "virtual:runner", output: { format: "iife", codeSplitting: false } } },
});
const output = (Array.isArray(built) ? built[0] : built).output;
assert.equal(output.length, 1);
const server = createServer((req, res) => {
  if (req.url === "/runner.js") { res.setHeader("Content-Type", "text/javascript"); res.end(output[0].code); return; }
  if (req.url === "/favicon.ico") { res.writeHead(204).end(); return; }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end('<!doctype html><html lang="uz"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><div id="root" style="height:100dvh"></div><script src="/runner.js"></script></body></html>');
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" });
  const errors = [], requests = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  page.on("request", (request) => requests.push(request.url()));
  await page.goto(address);
  const queues = async () => (await page.evaluate(() => window.__platform?.queues ?? [])).map((q) => q.map((id) => keyOf.get(id) ?? `?${id}`));
  const ready = () => page.evaluate(() => window.__platform?.ready ?? 0);

  // The file declares every piece once per language, with the platform's texts.
  const audio = await page.evaluate(() => window.AUDIO);
  assert.equal(audio.schema, 1);
  const pieces = allSegments("uz", levels).size;
  assert.equal(audio.speeches.length, pieces * 2);
  for (const [key, id] of ids) for (const lang of ["uz", "ru"]) {
    const found = audio.speeches.filter((s) => s.id === id && s.lang === lang);
    assert.equal(found.length, 1, `${key}/${lang}`);
    assert.equal(found[0].text, speechText(lang, key, allSegments(lang, levels).get(key)));
    assert.equal(found[0].required, false);
  }

  // The first screen is spoken with no tap at all: the platform owns the audio.
  await expect(page.getByRole("button", { name: "Boshlash" })).toBeVisible();
  await expect.poll(queues).toEqual([["intro"]]);
  await expect.poll(ready).toBe(1);
  await page.getByRole("button", { name: "Boshlash" }).click();
  await expect.poll(async () => (await queues()).at(-1)?.[0]).toBe("stage.1");
  assert((await queues()).at(-1).length >= 2, "the stage number and the robot's first sentence");

  // Level 1 solved: praise + what the stage taught + stars are asked of the platform, and the result is sent once.
  await connect(page, solutions[0]);
  await page.getByRole("button", { name: "Yurgizing", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Barakalla!" })).toBeVisible();
  await expect.poll(async () => (await queues()).at(-1)).toEqual(expect.arrayContaining(["levelSuccess.bridge-01", "stars.3"]));
  assert.match((await queues()).at(-1)[0], /^cheer\.\d$/);
  await expect.poll(() => page.evaluate(() => window.finished.length)).toBe(1);
  const [result] = await page.evaluate(() => window.finished);
  assert.equal(result.contractVersion, 1);
  assert.equal(result.passed, true);
  assert.deepEqual(result.results, { custom: {} });
  assert.deepEqual(result.meta, { lessonId: "bridge-master", lang: "uz" });
  assert(Number.isInteger(result.analytics.durationSec) && result.analytics.durationSec >= 0);
  assert(!Number.isNaN(Date.parse(result.analytics.finishedAt)));
  assert.deepEqual(Object.keys(result.analytics.custom.game).sort(), ["attempts", "levelId", "materialUsed", "score", "stabilityScore", "stars"]);
  assert.equal(result.analytics.custom.game.levelId, "bridge-01");
  assert.equal(result.analytics.custom.game.stars, 3);

  // Sound off: nothing new is asked of the platform. The next level and its bridge follow, and still only one result is sent.
  await page.getByRole("button", { name: "Keyingisi" }).click();
  await page.getByRole("button", { name: "Ovozni o‘chirish" }).click();
  await page.waitForTimeout(700);
  const spoken = (await queues()).length;
  await connect(page, solutions[1]);
  await page.getByRole("button", { name: "Yurgizing", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Barakalla!" })).toBeVisible();
  await page.waitForTimeout(700);
  assert.equal((await queues()).length, spoken);
  assert.equal(await page.evaluate(() => window.finished.length), 1);
  // The speaker button always answers.
  await page.getByRole("dialog", { name: "Barakalla!" }).getByRole("button", { name: "Takrorlash" }).click();
  await expect.poll(async () => (await queues()).length).toBeGreaterThan(spoken);

  // The host language changes: the game follows (the audio language comes from the platform's lang).
  await page.evaluate(() => window.draw({ lang: "ru" }));
  await expect(page.locator(".bridge-app")).toContainText(/Уровень|Пауза|Результат|Молодцы|Отлично/);

  assert.deepEqual(errors, []);
  assert(requests.every((url) => url.startsWith(address)), "No request leaves the page: " + requests.filter((url) => !url.startsWith(address)));
  console.log(`Lesson package OK: ${zipEntries.map((e) => e.name).join(", ")}; ${audio.speeches.length} speeches; ${(await queues()).length} cues asked of the platform; result sent once.`);
} finally {
  await browser?.close();
  server.close();
}
