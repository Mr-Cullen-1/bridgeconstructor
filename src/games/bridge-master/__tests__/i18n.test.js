import { describe, expect, it } from "vitest";
import { uz } from "../i18n/uz.js";
import { ru } from "../i18n/ru.js";
import { en } from "../i18n/en.js";
import { getDictionary, levelText, normalizeLang } from "../i18n/index.js";
import { levels } from "../levels/index.js";
import { starsFromProgress } from "../BridgeMaster.jsx";

// Same shape as Uzbek: same keys, same value types, same array lengths, no empty strings.
function shape(value, path = "") {
  if (typeof value === "function") return [`${path}:fn`];
  if (Array.isArray(value)) return [`${path}:[${value.length}]`, ...value.flatMap((v, i) => shape(v, `${path}[${i}]`))];
  if (value && typeof value === "object")
    return Object.keys(value).sort().flatMap((k) => shape(value[k], path ? `${path}.${k}` : k));
  return [`${path}:${typeof value}`];
}
const strip = (dictionary) => {
  const { levelTexts: _levelTexts, ...rest } = dictionary;
  return rest;
};
function emptyStrings(value, path = "") {
  if (typeof value === "string") return value.trim() ? [] : [path];
  if (Array.isArray(value)) return value.flatMap((v, i) => emptyStrings(v, `${path}[${i}]`));
  if (value && typeof value === "object")
    return Object.entries(value).flatMap(([k, v]) => emptyStrings(v, `${path}.${k}`));
  return [];
}

describe.each([["ru", ru], ["en", en]])("%s dictionary", (_name, dictionary) => {
  it("has exactly the Uzbek keys", () => expect(shape(strip(dictionary))).toEqual(shape(strip(uz))));
  it("has no empty text", () => expect(emptyStrings(dictionary)).toEqual([]));
  it("names every level and gives a hint to every level that has one in Uzbek", () => {
    expect(Object.keys(dictionary.levelTexts).sort()).toEqual(levels.map((l) => l.id).sort());
    expect(Object.keys(dictionary.levelHints).sort()).toEqual(Object.keys(uz.levelHints).sort());
  });
  it("formats the parameterised strings", () => {
    expect(dictionary.node("a")).toContain("A");
    expect(dictionary.levelLabel(3, "X")).toContain("3");
    expect(dictionary.levelShort(2)).toContain("2");
    expect(dictionary.save.pending(2)).toContain("2");
  });
});

it.each([["uz", uz], ["ru", ru], ["en", en]])("celebrates each level in %s with its own message", (_, t) => {
  const messages = levels.map(level => t.levelSuccess[level.id]);
  expect(messages.every(message => message?.trim())).toBe(true);
  expect(new Set(messages).size).toBe(levels.length);
});

describe("dictionary selection", () => {
  it("falls back to Uzbek for unknown languages and missing keys", () => {
    expect(normalizeLang("fr")).toBe("uz");
    expect(getDictionary("fr").start).toBe(uz.start);
    expect(getDictionary("ru", { ru: { start: "Go" } }).start).toBe("Go");
    expect(getDictionary("ru").pause).toBe(ru.pause);
  });
  it("localises level names and keeps the JSON names for Uzbek", () => {
    const [first] = levels;
    expect(levelText(first, getDictionary("uz")).title).toBe(first.title);
    expect(levelText(first, getDictionary("en")).title).toBe("First Bridge");
  });
});

describe("server progress", () => {
  it("shows completed levels and the best stars for the current score version only", () => {
    const scope = (levelId, stars, scoreVersion = 1, modeId = "default") => ({
      modeId, levelId, scoreVersion, bestResult: { metrics: { stars } },
    });
    expect(
      starsFromProgress({
        completedLevelIds: ["bridge-01", "bridge-02"],
        scopes: [scope("bridge-01", 3), scope("bridge-02", 2, 2), scope("bridge-03", 3, 1, "other")],
      }),
    ).toEqual({ "bridge-01": 3, "bridge-02": 1 });
  });
  it("copes with the empty first-run structures", () => {
    expect(starsFromProgress({ completedLevelIds: [], scopes: [] })).toEqual({});
    expect(starsFromProgress(undefined)).toEqual({});
  });
});

// ---- Respectful address: the player is a child but is always spoken to as "siz" / «Вы». ----
function allStrings(value, out = []) {
  if (typeof value === "string") out.push(value);
  else if (typeof value === "function") {
    try {
      allStrings(value("a", "b", "c"), out);
    } catch {
      /* a function that needs other arguments is covered by its callers */
    }
  } else if (Array.isArray(value)) value.forEach((v) => allStrings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => allStrings(v, out));
  return out;
}
const wordsOf = (text) => text.toLowerCase().match(/[\p{L}‘’']+/gu) ?? [];

describe("respectful address", () => {
  const uzWords = new Set(["sen", "seni", "senga", "sening", "sendan", "bos", "ula", "qur", "tanla", "yurgiz", "boshla", "qo‘sh", "urin", "ber", "yech", "tuzat", "qayt", "chiq", "ko‘r", "kut", "o‘yna", "qara"]);
  const ruWords = new Set(["ты", "тебе", "тебя", "твой", "твоя", "твоё", "твои", "тобой", "нажми", "соедини", "построй", "запусти", "выбери", "помоги", "попробуй", "добавь", "верни", "начни", "продолжи", "закрой", "посмотри", "смотри", "возвращайся", "подожди", "играй", "вернись", "тапни", "коснись", "протяни", "найди", "поставь"]);
  const find = (dictionary, banned) =>
    allStrings(dictionary).flatMap((text) => wordsOf(text).filter((w) => banned.has(w)).map((w) => `${w}: ${text}`));
  it("Uzbek never uses the informal «sen» forms or bare commands", () => {
    expect(find(uz, uzWords)).toEqual([]);
  });
  it("Russian always uses «Вы», never «ты» or singular commands", () => {
    expect(find(ru, ruWords)).toEqual([]);
  });
  it("speaks politely in the lesson texts of every level", () => {
    for (const dictionary of [uz, ru]) {
      const banned = dictionary === uz ? uzWords : ruWords;
      const hits = Object.values(dictionary.levelTexts ?? {}).flatMap((v) => allStrings(v)).flatMap((text) => wordsOf(text).filter((w) => banned.has(w)));
      expect(hits).toEqual([]);
    }
  });
});
