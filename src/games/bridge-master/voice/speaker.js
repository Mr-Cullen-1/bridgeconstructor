// The voice of the robot helper: the browser's own speech synthesis. No audio files and no network request
// are made by the game. If the device has no voice for the language, the game stays silent and every
// sentence is still on the screen (GameLab contract §1: the game must work without sound).
//
// Recorded clips (`clips[lang][key]` = a `data:audio/...` URI, made by scripts/make-voice-clips.mjs) take
// priority piece by piece: a sentence is a row of segments, and each segment that has a recording is played
// from it while the rest is read by the synthetic voice. With no clips the game is fully synthetic.

// Slower and a little higher than adult speech: easier for 6–8-year-old listeners.
export const VOICE_STYLE = { rate: 0.88, pitch: 1.08, volume: 1 };

const prefix = (voice, code) => (voice.lang ?? "").toLowerCase().replace("_", "-").split("-")[0] === code;
// Higher is better: neural/online voices sound the most natural, then Google's, then any local voice.
const quality = (voice) =>
  (/natural|neural|online/i.test(voice.name) ? 4 : 0) + (/google/i.test(voice.name) ? 2 : 0) + (voice.localService ? 1 : 0);
const best = (voices, code) => voices.filter((v) => prefix(v, code)).sort((a, b) => quality(b) - quality(a))[0] ?? null;

// Which voice reads `lang`. Uzbek has few voices: when there is none, a Turkish voice reads the Latin
// spelling reasonably (see `uzbekForTurkish`); that case is reported as "approximate".
export function pickVoice(voices, lang) {
  const exact = best(voices, lang);
  if (exact) return { voice: exact, quality: "exact" };
  if (lang === "uz") {
    const turkish = best(voices, "tr");
    if (turkish) return { voice: turkish, quality: "approximate" };
  }
  return null;
}

// Spoken text must not carry symbols the voice would read out loud.
export function cleanForSpeech(text) {
  return String(text)
    .replace(/[«»“”"]/g, "")
    .replace(/[★☆✓×]/g, " ")
    .replace(/\s*[–—]\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

// Uzbek Latin with the apostrophe letters written as a plain apostrophe, as voices expect.
export const uzbekPlain = (text) => text.replace(/[‘’ʻʼ`´]/g, "'");

// Approximate reading of Uzbek Latin by a Turkish voice: the letters that Turkish spells differently.
export function uzbekForTurkish(text) {
  return uzbekPlain(text)
    .replace(/([oO])'/g, "$1")
    .replace(/([gG])'/g, "$1")
    .replace(/sh/g, "ş").replace(/Sh/g, "Ş").replace(/SH/g, "Ş")
    .replace(/ch/g, "ç").replace(/Ch/g, "Ç").replace(/CH/g, "Ç")
    .replace(/j/g, "c").replace(/J/g, "C")
    .replace(/x/g, "h").replace(/X/g, "H")
    .replace(/q/g, "k").replace(/Q/g, "K");
}

// Short sentences are spoken one by one: long utterances are cut off by some browsers.
export function sentences(text) {
  const parts = cleanForSpeech(text).match(/[^.!?…]+[.!?…]*/g) ?? [];
  return parts.map((part) => part.trim()).filter((part) => /[\p{L}\p{N}]/u.test(part));
}

export function createSpeaker({
  synth = typeof window !== "undefined" ? window.speechSynthesis : undefined,
  Utterance = typeof window !== "undefined" ? window.SpeechSynthesisUtterance : undefined,
  clips = {},
  makeAudio = (src) => new Audio(src),
  onSpeakingChange,
  // GameLab contract §10: sound starts after a user action. Nothing is said before the player's first tap or
  // key press (the same in every browser); a tap on a speaker button (`user: true`) always counts.
  requireTap = true,
} = {}) {
  const supported = Boolean(synth && Utterance);
  let token = 0, clip = null, release = null, tapped = !requireTap;
  const setSpeaking = (value) => onSpeakingChange?.(value);

  function stopClip() {
    if (!clip) return;
    clip.onended = clip.onerror = null;
    try {
      clip.pause();
    } catch {
      /* Audio is optional. */
    }
    clip = null;
  }
  function cancel() {
    token += 1;
    const wake = release;
    release = null;
    stopClip();
    try {
      synth?.cancel();
    } catch {
      /* A browser without a working synthesizer stays silent. */
    }
    setSpeaking(false);
    wake?.(); // a line that is being played steps out; it sees that it was replaced
  }
  const status = (lang) => {
    if (!supported) return "unsupported";
    return pickVoice(synth.getVoices?.() ?? [], lang)?.quality ?? "none";
  };

  // One recorded clip, played to its end.
  function playClip(src) {
    return new Promise((resolve) => {
      try {
        clip = makeAudio(src);
        release = resolve;
        clip.onended = clip.onerror = () => resolve();
        clip.play()?.catch?.(() => resolve());
      } catch {
        clip = null;
        resolve();
      }
    });
  }
  // Some text read by the synthetic voice, sentence by sentence, until the last sentence ends. A timer covers
  // browsers that never report the end.
  function playVoice(text, found, lang) {
    return new Promise((resolve) => {
      const parts = sentences(
        lang === "uz" ? (found.quality === "exact" ? uzbekPlain(text) : uzbekForTurkish(text)) : text,
      );
      if (!parts.length) return resolve();
      const timer = setTimeout(resolve, Math.max(4000, text.length * 160));
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      release = done;
      parts.forEach((part, index) => {
        const utterance = new Utterance(part);
        utterance.voice = found.voice;
        utterance.lang = found.voice.lang;
        utterance.rate = VOICE_STYLE.rate;
        utterance.pitch = VOICE_STYLE.pitch;
        utterance.volume = VOICE_STYLE.volume;
        if (index === parts.length - 1) utterance.onend = utterance.onerror = done;
        try {
          synth.speak(utterance);
        } catch {
          done(); // blocked: the sentence is on the screen anyway
        }
      });
    });
  }
  async function run(steps, found, lang, mine) {
    setSpeaking(true);
    for (const step of steps) {
      if (mine !== token) return;
      await (step.src ? playClip(step.src) : playVoice(step.text, found, lang));
    }
    if (mine === token) setSpeaking(false);
  }

  // `input` is a text or a line of segments `{ key, text }`. A segment with a recorded clip (clips[lang][key])
  // plays the clip; the others are read by the synthetic voice, neighbours together. Pieces play in order.
  // Returns true when something will be played. A new call replaces what is being said now.
  function speak(input, { lang = "uz", user = false } = {}) {
    if (user) tapped = true;
    if (!tapped) return false;
    cancel();
    const mine = token;
    const found = supported ? pickVoice(synth.getVoices?.() ?? [], lang) : null;
    const steps = [];
    for (const { key, text } of typeof input === "string" ? [{ text: input }] : (input ?? [])) {
      const src = key ? clips[lang]?.[key] : undefined;
      if (src) steps.push({ src });
      else if (found && text) {
        const previous = steps.at(-1);
        if (previous && previous.text !== undefined) previous.text += ` ${text}`;
        else steps.push({ text });
      }
    }
    if (!steps.length) return false;
    run(steps, found, lang, mine);
    return true;
  }

  // The tab goes to the background: stop talking (the game itself pauses there).
  function onVisibility() {
    if (typeof document !== "undefined" && document.hidden) cancel();
  }
  const onTap = () => {
    tapped = true;
  };
  const attach = () => {
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("pointerdown", onTap, true);
    document.addEventListener("keydown", onTap, true);
  };
  const detach = () => {
    document.removeEventListener("visibilitychange", onVisibility);
    document.removeEventListener("pointerdown", onTap, true);
    document.removeEventListener("keydown", onTap, true);
    cancel();
  };
  return { supported, speak, cancel, status, attach, detach };
}
