import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { levels } from "../../games/bridge-master/levels/index.js";
import { allSegments } from "../../games/bridge-master/voice/segments.js";
import { NO_SPEECH, makePlayer } from "../player.js";
import { VOICE_IDS, lessonAudio, speechIds, speechText } from "../speech.js";
import { lessonResult } from "../finish.js";

describe("lesson speeches", () => {
  const audio = lessonAudio(levels);
  const pieces = allSegments("uz", levels).size;

  it("declares every piece once per language, with the platform's voices", () => {
    expect(audio.schema).toBe(1);
    expect(audio.speeches).toHaveLength(pieces * 2);
    for (const lang of ["uz", "ru"]) {
      const own = audio.speeches.filter((s) => s.lang === lang);
      expect(own).toHaveLength(pieces);
      expect(new Set(own.map((s) => s.id)).size).toBe(pieces);
      for (const s of own) {
        expect(s.voiceId).toBe(VOICE_IDS[lang]);
        expect(s.required).toBe(false);
        expect(s.text).toMatch(lang === "uz" ? /^\[O'zbekcha talaffuz\] \[[a-z, ]+\] \S/ : /^\[Русское произношение\] \[[a-z, ]+\] \S/);
      }
    }
  });

  it("uses one id for both languages and plain apostrophes in Uzbek", () => {
    const ids = speechIds(levels);
    expect(ids.size).toBe(pieces);
    expect([...ids.values()][0]).toBe("b001");
    for (const s of audio.speeches.filter((x) => x.lang === "uz")) expect(s.text).not.toMatch(/[‘’ʻʼ]/);
  });

  it("keeps ids the same when the levels are read from the files", () => {
    const dir = new URL("../../games/bridge-master/levels/", import.meta.url);
    const fromFiles = readdirSync(dir).filter((n) => /^bridge-\d+\.json$/.test(n)).sort().map((n) => JSON.parse(readFileSync(new URL(n, dir), "utf8")));
    expect([...speechIds(fromFiles)]).toEqual([...speechIds(levels)]);
  });

  it("reads praise warmly and instructions calmly", () => {
    expect(speechText("uz", "cheer.0", "Barakalla!")).toBe("[O'zbekcha talaffuz] [warm, proud, approving] Barakalla!");
    expect(speechText("ru", "tryAgain", "Попробуйте ещё раз.")).toBe("[Русское произношение] [measured, clear] Попробуйте ещё раз.");
  });
});

describe("player", () => {
  const fake = () => {
    const calls = [], jobs = [];
    return { calls, jobs, set: (q) => calls.push(q), timers: { later: (fn) => jobs.push(fn) - 1, cancel: (i) => { jobs[i] = null; } } };
  };
  it("goes through an empty queue before every new line", () => {
    const f = fake();
    const player = makePlayer(f.set, f.timers);
    player.play(["b001", "b002"]);
    expect(f.calls).toEqual([NO_SPEECH]);
    f.jobs[0]();
    expect(f.calls.at(-1)).toEqual([{ speechId: "b001" }, { speechId: "b002" }]);
  });
  it("a newer line replaces a waiting one, and stop empties the queue", () => {
    const f = fake();
    const player = makePlayer(f.set, f.timers);
    player.play(["b001"]);
    player.play(["b002"]);
    expect(f.jobs[0]).toBeNull();
    f.jobs[1]?.();
    expect(f.calls.at(-1)).toEqual([{ speechId: "b002" }]);
    player.stop();
    expect(f.calls.at(-1)).toEqual(NO_SPEECH);
  });
});

describe("lesson result", () => {
  it("is the finish format with the game numbers in analytics", () => {
    const result = lessonResult({ levelId: "bridge-01", stars: 3, score: 900, materialUsed: 56, attempts: 1, stabilityScore: 0.9 }, "ru", 61.7, new Date("2026-12-24T10:00:00Z"));
    expect(result).toEqual({
      contractVersion: 1, passed: true, results: { custom: {} },
      analytics: { durationSec: 61, finishedAt: "2026-12-24T10:00:00.000Z", custom: { game: { levelId: "bridge-01", stars: 3, score: 900, materialUsed: 56, attempts: 1, stabilityScore: 0.9 } } },
      meta: { lessonId: "bridge-master", lang: "ru" },
    });
  });
});
