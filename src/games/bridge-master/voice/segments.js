// The complete list of pieces the robot can say, per language: key → text. It is the single source for
// the recordings (scripts/make-voice-clips.mjs reads it) and for the checks that every piece the game speaks
// is on the list. The keys are the ones built in onboarding/voiceLines.js and BridgeMaster.jsx.
import { uz } from "../i18n/uz.js";
import { ru } from "../i18n/ru.js";
import { en } from "../i18n/en.js";
import { voiceTexts } from "../i18n/voice.js";
import { lessonFor } from "../onboarding/guide.js";
import { cleanForSpeech, uzbekPlain } from "./speaker.js";

const dictionaries = { uz, ru, en };

// A short fingerprint of a text: a recording stores the fingerprint of the words it was made from, so a
// changed sentence is never played with the old recording (tests/voiceClips.test.js checks this).
export function hashText(text) {
  let hash = 0x811c9dc5;
  for (const char of text) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

// What is actually sent to a voice: no symbols, plain apostrophes in Uzbek.
export const spokenText = (text, lang) => (lang === "uz" ? uzbekPlain(cleanForSpeech(text)) : cleanForSpeech(text));

export function allSegments(lang, levels) {
  const t = dictionaries[lang], v = voiceTexts[lang];
  const out = new Map();
  const add = (key, text) => {
    if (typeof text === "string" && text.trim()) out.set(key, text);
  };
  add("intro", v.intro);
  levels.forEach((_, i) => add(`stage.${i + 1}`, v.stage(i + 1)));
  [1, 2, 3].forEach((n) => add(`stars.${n}`, v.starsLine(n)));
  v.cheers.forEach((text, i) => add(`cheer.${i}`, text));
  v.comfort.forEach((text, i) => add(`comfort.${i}`, text));
  add("tryAgain", v.tryAgain);
  for (const level of levels) if (t.levelSuccess?.[level.id]) add(`levelSuccess.${level.id}`, t.levelSuccess[level.id]);
  add("successBody", t.successBody);
  add("allDone", t.allDone);
  add("failedBody", t.failedBody);
  t.starGuide.hints.forEach((text, i) => add(`starHint.${i}`, text));
  for (const [code, text] of Object.entries(t.failureReasons)) add(`failReason.${code}`, text);
  add("starGuide.title", t.starGuide.title);
  add("starGuide.cross", t.starGuide.cross);
  add("starGuide.again", t.starGuide.again);
  t.starGuide.rules.forEach((text, i) => add(`starGuide.rule.${i}`, text));
  [1, 2, 3].forEach((n) => add(`starName.${n}`, `${t.stars(n)}.`));
  for (const key of ["paused", "pausedBody", "chooseLevel", "chooseLevelBody", "exited", "exitBody", "testing"]) add(key, t[key]);

  // The robot's sentences. Those with a letter in them exist only in the guided stages (1–3), for their points.
  const lessons = levels.map((level) => ({ level, plan: lessonFor(level) })).filter((x) => x.plan);
  const ids = [...new Set(lessons.flatMap(({ level }) => level.nodes.map((n) => n.id)))];
  const joins = [...new Map(lessons.flatMap(({ plan }) => plan.supports).map((p) => [p.join("."), p])).values()];
  for (const [key, value] of Object.entries(t.guide)) {
    if (typeof value === "string") {
      if (!key.startsWith("help")) add(`guide.${key}`, value);
    } else if (["pressDot", "pressNext", "wrongDot"].includes(key)) ids.forEach((id) => add(`guide.${key}.${id}`, value(id)));
    else joins.forEach(([a, b]) => add(`guide.${key}.${a}.${b}`, value(a, b)));
  }
  for (const [id, text] of Object.entries(t.levelHints)) add(`levelHint.${id}`, text);
  for (const [code, text] of Object.entries(t.messages)) add(`message.${code}`, text);
  return out;
}
