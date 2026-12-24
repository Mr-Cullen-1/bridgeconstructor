import { useCallback, useEffect, useRef, useState } from "react";
import { playSfx } from "../scene/sfx.js";

// `initialSound`: the voiced build starts with sound on (the audio is only created after a tap, see `play`).
export function usePreferences({ initialSound = false } = {}) {
  const [reducedMotion, setReduced] = useState(false),
    [sound, setSound] = useState(initialSound),
    audio = useRef(null),
    soundOn = useRef(initialSound);
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!media) return;
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(
    () => () => {
      audio.current?.close().catch(() => {});
    },
    [],
  );
  useEffect(() => {
    soundOn.current = sound;
  }, [sound]);
  // The audio context is only created from a player's action: the sound button, or (when sound starts on)
  // the first effect that follows a tap.
  const wake = useCallback(() => {
    const Audio = window.AudioContext || window.webkitAudioContext;
    try {
      if (Audio && !audio.current) audio.current = new Audio();
      if (audio.current?.state === "suspended") audio.current.resume().catch(() => {});
    } catch {
      /* Unsupported audio stays silent. */
    }
  }, []);
  // Sound starts muted (unless `initialSound`) and nothing plays until the player has tapped.
  const play = useCallback(
    (name = "click") => {
      if (!soundOn.current) return;
      if (!audio.current) wake();
      if (audio.current) playSfx(audio.current, name);
    },
    [wake],
  );
  function toggleSound() {
    if (!sound) wake();
    setSound((v) => !v);
  }
  return { reducedMotion, sound, toggleSound, play };
}
