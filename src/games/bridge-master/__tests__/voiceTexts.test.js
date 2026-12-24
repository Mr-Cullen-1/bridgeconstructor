import { describe, expect, it } from "vitest";
import { uz } from "../i18n/uz.js";
import { ru } from "../i18n/ru.js";
import { en } from "../i18n/en.js";
import { voiceTexts } from "../i18n/voice.js";
import { levels } from "../levels/index.js";
import { exitLine, introLine, levelsLine, lineText, pauseLine, resultLine, stageLine, starRulesLine } from "../onboarding/voiceLines.js";

const dictionaries = { uz, ru, en };
const words = (text) => text.toLowerCase().match(/[\p{L}‘’']+/gu) ?? [];
const sentenceLength = (text) => text.split(/[.!?…]+/).map((s) => words(s).length);

describe.each(["uz", "ru", "en"])("voice texts (%s)", (lang) => {
  const v = voiceTexts[lang], t = dictionaries[lang];
  const everyLine = () => [
    introLine(v), stageLine(v, 3, { key: "x", text: "x" }), pauseLine(t), levelsLine(t), exitLine(t), starRulesLine(t),
    ...[1, 2, 3].map((stars) => resultLine({ t, v, success: true, stars, levelId: "bridge-01", allCompleted: true })),
    ...["roadGap", "noSupport", "weak", "other"].map((reasonCode) => resultLine({ t, v, success: false, reasonCode })),
  ].map(lineText);
  it("has the same shape as Uzbek, with no empty text", () => {
    expect(Object.keys(v).sort()).toEqual(Object.keys(voiceTexts.uz).sort());
    for (const key of ["cheers", "comfort"]) expect(v[key].length).toBe(voiceTexts.uz[key].length);
    expect(Object.values(v).flat().filter((x) => typeof x === "string" && !x.trim())).toEqual([]);
  });
  it("keeps every sentence short enough for a six-year-old to follow", () => {
    for (const line of everyLine()) for (const n of sentenceLength(line)) expect(n, line).toBeLessThanOrEqual(16);
    expect(sentenceLength(lineText(introLine(v))).every((n) => n <= 16)).toBe(true);
  });
  it("names the stars correctly", () => {
    expect(v.starsLine(1)).toMatch(/1|одну|star/);
    expect(v.starsLine(3)).toContain("3");
  });
});

describe("what the robot says", () => {
  const v = voiceTexts.uz;
  it("tells the idea of the game in order: dots, bridge, truck, then the Start button", () => {
    const intro = lineText(introLine(v));
    expect(intro.indexOf("nuqtalarni ulang")).toBeLessThan(intro.indexOf("ko‘prik quring"));
    expect(intro.indexOf("ko‘prik quring")).toBeLessThan(intro.indexOf("mashinani yurgizing"));
    expect(intro).toContain(uz.start);
  });
  it("praises a finished stage with its own lesson, the stars, and how to earn the next star", () => {
    const line = lineText(resultLine({ t: uz, v, success: true, stars: 2, levelId: "bridge-05", allCompleted: false }));
    expect(line).toContain(uz.levelSuccess["bridge-05"]);
    expect(line).toContain("Siz 2 ta yulduz oldingiz!");
    expect(line).toContain(uz.starGuide.hints[1]); // two stars: how to get the third
    expect(lineText(resultLine({ t: uz, v, success: true, stars: 1, levelId: "bridge-05" }))).toContain(uz.starGuide.hints[0]);
    const perfect = lineText(resultLine({ t: uz, v, success: true, stars: 3, levelId: "bridge-05", allCompleted: true }));
    expect(perfect).not.toContain(uz.starGuide.hints[1]);
    expect(perfect).toContain(uz.allDone);
  });
  it("answers a failure kindly: comfort, what to fix, a push to try again, no blame", () => {
    const line = lineText(resultLine({ t: uz, v, success: false, reasonCode: "noSupport", attempt: 1 }));
    expect(line).toBe(`${v.comfort[1]} ${uz.failureReasons.noSupport} ${v.tryAgain}`);
    expect(lineText(resultLine({ t: uz, v, success: false, reasonCode: "x" }))).toContain(uz.failedBody);
  });
  it("does not repeat the same cheer twice in a row", () => {
    const cheers = [0, 1, 2, 3].map((attempt) => resultLine({ t: uz, v, success: true, stars: 3, levelId: "bridge-01", attempt })[0].text);
    expect(new Set(cheers).size).toBe(4);
  });
  it("has a spoken celebration for every stage in all languages", () => {
    for (const [lang, t] of Object.entries(dictionaries))
      for (const level of levels)
        expect(lineText(resultLine({ t, v: voiceTexts[lang], success: true, stars: 3, levelId: level.id }))).toContain(t.levelSuccess[level.id]);
  });
});

describe("respectful address", () => {
  const banned = {
    uz: new Set(["sen", "seni", "senga", "sening", "bos", "ula", "qur", "yurgiz", "boshla", "urin", "qayt", "ko‘r", "o‘yna"]),
    ru: new Set(["ты", "тебе", "тебя", "твой", "нажми", "соедини", "построй", "запусти", "попробуй", "начни", "играй"]),
    en: new Set(),
  };
  it.each(["uz", "ru"])("%s speaks to the child as «siz» / «вы»", (lang) => {
    const v = voiceTexts[lang];
    const text = [v.intro, v.stage(2), v.starsLine(2), ...v.cheers, ...v.comfort, v.tryAgain].join(" ");
    expect(words(text).filter((w) => banned[lang].has(w))).toEqual([]);
  });
});
