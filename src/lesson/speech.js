// The lesson platform makes the audio itself (ElevenLabs, from `LESSON_AUDIO`). The game only declares what the
// robot can say and asks for a speech by id; nothing here talks to a voice service.
//
// One speech = one reusable piece of a sentence (see voice/segments.js: 148 pieces per language). A line the robot
// says is a few pieces in a row, so the platform plays a short queue of speeches.
import { allSegments, spokenText } from "../games/bridge-master/voice/segments.js";

export const SPEECH_LANGS = ["uz", "ru"];
// The platform's voices (VoiceLab), the same as in the reference lessons.
export const VOICE_IDS = { uz: "RaNVfTYq3HYeFPLng6XN", ru: "pt59eUh1t64I0oYRF5j2" };

const LEAD = { uz: "[O'zbekcha talaffuz]", ru: "[Русское произношение]" };
const WARM = "[warm, proud, approving]";
const CLEAR = "[measured, clear]";
// Praise and the good news are warm; instructions, hints and kind words after a failure stay calm and clear.
const isWarm = (key) => /^(cheer\.|stars\.|levelSuccess\.|successBody$|allDone$|intro$)/.test(key);

// `b001`, `b002` …: one id for both languages. The order is the order of the uz list, so it only changes when pieces are added.
export function speechIds(levels) {
  return new Map([...allSegments("uz", levels).keys()].map((key, index) => [key, `b${String(index + 1).padStart(3, "0")}`]));
}

// What the platform reads: language tag, tone tag, then the words (plain apostrophes, no symbols).
export const speechText = (lang, key, text) => `${LEAD[lang]} ${isWarm(key) ? WARM : CLEAR} ${spokenText(text, lang)}`;

export function lessonAudio(levels) {
  const ids = speechIds(levels);
  const speeches = [];
  for (const [key, id] of ids)
    for (const lang of SPEECH_LANGS) {
      const text = allSegments(lang, levels).get(key);
      if (text) speeches.push({ id, lang, voiceId: VOICE_IDS[lang], required: false, text: speechText(lang, key, text) });
    }
  return { schema: 1, speeches };
}
