// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { cleanForSpeech, createSpeaker, pickVoice, sentences, uzbekForTurkish, uzbekPlain, VOICE_STYLE } from "../voice/speaker.js";

const voice = (name, lang, localService = true) => ({ name, lang, localService });

describe("choosing a voice", () => {
  it("takes the language's own voice, the most natural first", () => {
    const voices = [voice("Local Russian", "ru-RU"), voice("Google русский", "ru-RU", false), voice("Microsoft Svetlana Online (Natural)", "ru-RU", false)];
    expect(pickVoice(voices, "ru")).toMatchObject({ quality: "exact", voice: { name: "Microsoft Svetlana Online (Natural)" } });
    expect(pickVoice([voice("Samantha", "en_US")], "en").quality).toBe("exact"); // iOS writes en_US
  });
  it("reads Uzbek with an Uzbek voice, else approximately with a Turkish one, else stays silent", () => {
    expect(pickVoice([voice("Google uz", "uz-UZ"), voice("Yelda", "tr-TR")], "uz")).toMatchObject({ quality: "exact", voice: { lang: "uz-UZ" } });
    expect(pickVoice([voice("Yelda", "tr-TR"), voice("Irina", "ru-RU")], "uz")).toMatchObject({ quality: "approximate", voice: { lang: "tr-TR" } });
    expect(pickVoice([voice("Irina", "ru-RU")], "uz")).toBeNull(); // never read Uzbek with a Russian voice
    expect(pickVoice([voice("Yelda", "tr-TR")], "ru")).toBeNull(); // the Turkish stand-in is only for Uzbek
  });
});

describe("preparing text for speech", () => {
  it("drops symbols a voice would read aloud and splits into short sentences", () => {
    expect(cleanForSpeech("«Boshlash» tugmasini bosing — tayyor ★")).toBe("Boshlash tugmasini bosing, tayyor");
    expect(sentences("1-bosqich! Sariq nuqtani bosing! Tayyor… ok?")).toEqual(["1-bosqich!", "Sariq nuqtani bosing!", "Tayyor…", "ok?"]);
    expect(sentences("  ?! ")).toEqual([]);
  });
  it("writes Uzbek apostrophe letters plainly, and maps them to Turkish letters for the stand-in voice", () => {
    expect(uzbekPlain("Ko‘prik qurdingiz, o‘yin, g‘alaba")).toBe("Ko'prik qurdingiz, o'yin, g'alaba");
    expect(uzbekForTurkish("Ko‘prik shoshilinch chiroyli jiyda xona qo‘l")).toBe("Koprik şoşilinç çiroyli ciyda hona kol");
  });
});

function setup({ voices = [voice("Google uz", "uz-UZ")], clips, makeAudio } = {}) {
  const spoken = [];
  const synth = { getVoices: () => voices, speak: vi.fn((u) => spoken.push(u)), cancel: vi.fn() };
  class Utterance {
    constructor(text) {
      this.text = text;
    }
  }
  const changes = [];
  const speaker = createSpeaker({ synth, Utterance, requireTap: false, clips, makeAudio, onSpeakingChange: (value) => changes.push(value) });
  return { speaker, synth, spoken, changes };
}
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
// A recorded clip that ends by itself, remembering the order of the things played.
const fakeAudio = (log) => (src) => {
  const audio = { src, pause: vi.fn(), play: () => { log.push(`clip:${src}`); queueMicrotask(() => audio.onended?.()); return Promise.resolve(); } };
  return audio;
};

describe("the speaker", () => {
  it("says nothing before the first tap (contract §10); a tap or a speaker button unlocks it", () => {
    const make = () => {
      const synth = { getVoices: () => [voice("Google uz", "uz-UZ")], speak: vi.fn(), cancel: vi.fn() };
      return { synth, speaker: createSpeaker({ synth, Utterance: class { constructor(t) { this.text = t; } } }) };
    };
    const first = make();
    expect(first.speaker.speak("Salom!", { lang: "uz" })).toBe(false);
    expect(first.synth.speak).not.toHaveBeenCalled();
    expect(first.speaker.speak("Salom!", { lang: "uz", user: true })).toBe(true); // the speaker button
    expect(first.speaker.speak("Yana.", { lang: "uz" })).toBe(true); // and after it, everything is allowed
    const second = make();
    second.speaker.attach();
    document.dispatchEvent(new Event("pointerdown"));
    expect(second.speaker.speak("Salom!", { lang: "uz" })).toBe(true);
    second.speaker.detach();
    const third = make();
    third.speaker.attach();
    third.speaker.detach();
    document.dispatchEvent(new Event("keydown"));
    expect(third.speaker.speak("Salom!", { lang: "uz" })).toBe(false);
  });
  it("speaks each sentence in a child-friendly voice and style", () => {
    const { speaker, spoken } = setup();
    expect(speaker.speak("Barakalla! Siz ko‘prik qurdingiz!", { lang: "uz" })).toBe(true);
    expect(spoken.map((u) => u.text)).toEqual(["Barakalla!", "Siz ko'prik qurdingiz!"]);
    expect(spoken[0]).toMatchObject({ lang: "uz-UZ", rate: VOICE_STYLE.rate, pitch: VOICE_STYLE.pitch, volume: 1 });
    expect(VOICE_STYLE.rate).toBeLessThan(1);
  });
  it("reads neighbouring segments as one piece of speech", () => {
    const { speaker, spoken } = setup();
    speaker.speak([{ key: "a", text: "Birinchi." }, { key: "b", text: "Ikkinchi." }], { lang: "uz" });
    expect(spoken.map((u) => u.text)).toEqual(["Birinchi.", "Ikkinchi."]);
  });
  it("plays a recorded clip for a segment that has one and the synthetic voice for the rest, in order", async () => {
    const log = [];
    const { speaker, spoken, synth } = setup({ clips: { uz: { b: "data:audio/mpeg;base64,BBBB" } }, makeAudio: fakeAudio(log) });
    synth.speak.mockImplementation((u) => { log.push(`voice:${u.text}`); spoken.push(u); });
    expect(speaker.speak([{ key: "a", text: "Bir." }, { key: "b", text: "Ikki." }, { key: "c", text: "Uch." }], { lang: "uz" })).toBe(true);
    expect(log).toEqual(["voice:Bir."]); // the first piece starts at once, the rest wait for it
    spoken[0].onend();
    await flush();
    expect(log).toEqual(["voice:Bir.", "clip:data:audio/mpeg;base64,BBBB", "voice:Uch."]);
  });
  it("plays recordings even when the device has no voice for the language", async () => {
    const log = [];
    const { speaker } = setup({ voices: [], clips: { uz: { a: "data:audio/mpeg;base64,AAAA" } }, makeAudio: fakeAudio(log) });
    expect(speaker.speak([{ key: "a", text: "Salom." }, { key: "x", text: "Yo‘q." }], { lang: "uz" })).toBe(true);
    await flush();
    expect(log).toEqual(["clip:data:audio/mpeg;base64,AAAA"]); // the piece without a recording or voice stays on screen only
    expect(speaker.speak([{ key: "x", text: "Yo‘q." }], { lang: "uz" })).toBe(false);
  });
  it("uses only the clips of the language being spoken", () => {
    const { speaker, spoken } = setup({ voices: [voice("Irina", "ru-RU")], clips: { uz: { a: "data:audio/mpeg;base64,AAAA" } }, makeAudio: fakeAudio([]) });
    speaker.speak([{ key: "a", text: "Привет." }], { lang: "ru" });
    expect(spoken.map((u) => u.text)).toEqual(["Привет."]);
  });
  it("replaces what is being said instead of queueing: the rest of an old line never plays", async () => {
    const log = [];
    const { speaker, synth, spoken } = setup({ clips: { uz: { b: "data:audio/mpeg;base64,BBBB" } }, makeAudio: fakeAudio(log) });
    speaker.speak([{ key: "a", text: "Bir." }, { key: "b", text: "Ikki." }], { lang: "uz" });
    const first = spoken[0];
    speaker.speak([{ key: "c", text: "Yangi." }], { lang: "uz" });
    first.onend(); // late event from the replaced line
    await flush();
    expect(log).toEqual([]); // the old line's clip was never played
    expect(spoken.map((u) => u.text)).toEqual(["Bir.", "Yangi."]);
    expect(synth.cancel).toHaveBeenCalledTimes(2);
    speaker.cancel();
    expect(synth.cancel).toHaveBeenCalledTimes(3);
  });
  it("moves on when the browser never reports the end of a sentence", async () => {
    vi.useFakeTimers();
    try {
      const log = [];
      const { speaker } = setup({ clips: { uz: { b: "data:audio/mpeg;base64,BBBB" } }, makeAudio: fakeAudio(log) });
      speaker.speak([{ key: "a", text: "Bir." }, { key: "b", text: "Ikki." }], { lang: "uz" });
      await vi.advanceTimersByTimeAsync(4100);
      expect(log).toEqual(["clip:data:audio/mpeg;base64,BBBB"]);
    } finally {
      vi.useRealTimers();
    }
  });
  it("is silent when there is no suitable voice, and says so", () => {
    const { speaker, synth } = setup({ voices: [voice("Irina", "ru-RU")] });
    expect(speaker.speak("Salom!", { lang: "uz" })).toBe(false);
    expect(synth.speak).not.toHaveBeenCalled();
    expect(speaker.status("uz")).toBe("none");
    expect(speaker.status("ru")).toBe("exact");
  });
  it("copes with a browser that has no speech synthesis", () => {
    const speaker = createSpeaker({ synth: undefined, Utterance: undefined, requireTap: false });
    expect(speaker.supported).toBe(false);
    expect(speaker.speak("Salom!")).toBe(false);
    expect(speaker.status("uz")).toBe("unsupported");
    expect(() => speaker.cancel()).not.toThrow();
  });
  it("keeps the speaking flag honest through a line and a replacement", async () => {
    const { speaker, spoken, changes } = setup();
    speaker.speak("Birinchi.", { lang: "uz" });
    expect(changes.at(-1)).toBe(true);
    const first = spoken[0];
    speaker.speak("Ikkinchi.", { lang: "uz" });
    first.onend(); // late event from the cancelled sentence
    await flush();
    expect(changes.at(-1)).toBe(true);
    spoken.at(-1).onend();
    await flush();
    expect(changes.at(-1)).toBe(false);
  });
  it("stops talking when the tab goes to the background and when it is detached", () => {
    const { speaker, synth } = setup();
    speaker.attach();
    synth.cancel.mockClear();
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(synth.cancel).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    speaker.detach();
    synth.cancel.mockClear();
    document.dispatchEvent(new Event("visibilitychange"));
    expect(synth.cancel).not.toHaveBeenCalled();
  });
});
