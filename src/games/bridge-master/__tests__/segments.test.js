import { describe, expect, it } from "vitest";
import { uz } from "../i18n/uz.js";
import { ru } from "../i18n/ru.js";
import { en } from "../i18n/en.js";
import { voiceTexts } from "../i18n/voice.js";
import { levels } from "../levels/index.js";
import { allSegments, hashText, spokenText } from "../voice/segments.js";
import { clips, clipHashes } from "../voice/clips.generated.js";
import { resultLine, stageLine, starRulesLine } from "../onboarding/voiceLines.js";

const dictionaries = { uz, ru, en };

describe("the list of recordable pieces", () => {
  const lists = Object.fromEntries(["uz", "ru", "en"].map((lang) => [lang, allSegments(lang, levels)]));
  it("has the same keys in every language and no empty text", () => {
    expect([...lists.ru.keys()].sort()).toEqual([...lists.uz.keys()].sort());
    expect([...lists.en.keys()].sort()).toEqual([...lists.uz.keys()].sort());
    for (const list of Object.values(lists)) for (const [key, text] of list) expect(spokenText(text, "ru"), key).not.toBe("");
  });
  it("covers every stage: its number, its celebration, and the hints that exist", () => {
    for (const [i, level] of levels.entries()) {
      expect(lists.uz.has(`stage.${i + 1}`)).toBe(true);
      expect(lists.uz.get(`levelSuccess.${level.id}`)).toBe(uz.levelSuccess[level.id]);
    }
    expect(lists.uz.size).toBe(148); // the number the price estimate rests on
  });
  it("contains every piece the voice lines can be made of", () => {
    for (const lang of ["uz", "ru", "en"]) {
      const t = dictionaries[lang], v = voiceTexts[lang], list = lists[lang];
      const lines = [starRulesLine(t), stageLine(v, 1, { key: "testing", text: t.testing })];
      for (const level of levels)
        for (let attempt = 0; attempt < 4; attempt++) {
          for (const stars of [1, 2, 3]) lines.push(resultLine({ t, v, success: true, stars, levelId: level.id, allCompleted: true, attempt }));
          for (const reasonCode of [...Object.keys(t.failureReasons), "unstable"])
            lines.push(resultLine({ t, v, success: false, reasonCode, attempt }));
        }
      for (const line of lines) for (const { key, text } of line) expect(list.get(key), `${lang}: ${key}`).toBe(text);
    }
  });
  it("has a piece for each of the robot's sentences, including the ones with letters", () => {
    for (const lang of ["uz", "ru"]) {
      const list = lists[lang], t = dictionaries[lang];
      for (const key of Object.keys(t.guide).filter((k) => typeof t.guide[k] === "string" && !k.startsWith("help")))
        expect(list.has(`guide.${key}`), key).toBe(true);
      expect(list.get("guide.pressNext.b")).toBe(t.guide.pressNext("b"));
      expect(list.get("guide.joinPair.f.a")).toBe(t.guide.joinPair("f", "a"));
      expect(list.get("guide.joinNext.f.e")).toBe(t.guide.joinNext("f", "e"));
      expect(list.get("message.steelBudget")).toBe(t.messages.steelBudget);
    }
  });
  it("fingerprints a text, stably", () => {
    expect(hashText("Salom!")).toBe(hashText("Salom!"));
    expect(hashText("Salom!")).not.toBe(hashText("Salom."));
    expect(hashText("")).toBe("811c9dc5");
  });
  it("prepares text for a voice: no symbols, plain Uzbek apostrophes", () => {
    expect(spokenText("«Ko‘prik» — tayyor!", "uz")).toBe("Ko'prik, tayyor!");
    expect(spokenText("«Начать» — тут", "ru")).toBe("Начать, тут");
  });
});

// The recordings embedded in the voiced build must be of the words that are on the list today.
describe("embedded recordings", () => {
  it.each(["uz", "ru"])("%s: every clip is audio of the current text of an existing piece", (lang) => {
    const list = allSegments(lang, levels);
    for (const [key, src] of Object.entries(clips[lang])) {
      expect(src, key).toMatch(/^data:audio\/mpeg;base64,/);
      expect(list.has(key), `${key} is no longer a piece`).toBe(true);
      expect(clipHashes[lang][key], `${key} was recorded from other words`).toBe(hashText(list.get(key)));
    }
  });
});
