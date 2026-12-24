import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAudio, useLessonPerf } from "@lesson/runtime";
import BridgeMaster from "../games/bridge-master/BridgeMaster.jsx";
import styles from "../games/bridge-master/styles/bridge-master.css?inline";
import { voiceTexts } from "../games/bridge-master/i18n/voice.js";
import { levels } from "../games/bridge-master/levels/index.js";
import { lessonResult } from "./finish.js";
import { NO_SPEECH, makePlayer } from "./player.js";
import { speechIds } from "./speech.js";

// Bridge Master as a lesson file for the platform (ZIP v2, src/Lesson.jsx). The platform plays the voice (made from
// LESSON_AUDIO, appended by `npm run export:lesson`); this component only asks for speeches by id. The game has
// no key, no request and no audio file of its own. Props from the platform: `lang`, `onFinished`, `onClose`.
const ids = speechIds(levels);

export default function BridgeMasterLesson({ lang: hostLang, onFinished, onClose }) {
  const lang = hostLang === "ru" ? "ru" : "uz";
  const [queue, setQueue] = useState(NO_SPEECH);
  const audio = useAudio(queue);
  const [player] = useState(() => makePlayer(setQueue));
  const playing = Boolean(audio?.isPlaying);
  useEffect(() => { player.notify(playing); }, [player, playing]);
  useEffect(() => () => player.dispose(), [player]);

  // Tell the platform, once, that the first screen is ready after it has been painted.
  const perf = useLessonPerf();
  const marked = useRef(false);
  useEffect(() => {
    if (marked.current) return undefined;
    const frame = (fn) => (typeof requestAnimationFrame === "function" ? requestAnimationFrame(fn) : setTimeout(fn, 16));
    const id = frame(() => frame(() => {
      if (marked.current) return;
      marked.current = true;
      try { perf?.markFirstScreenReady?.(); } catch { /* A broken timer must not stop the lesson. */ }
    }));
    return () => (typeof cancelAnimationFrame === "function" ? cancelAnimationFrame(id) : clearTimeout(id));
  }, [perf]);

  // The robot's lines are lists of pieces; each piece is one speech of LESSON_AUDIO.
  const voice = useMemo(
    () => ({
      texts: voiceTexts[lang],
      speak: (line) => {
        const speeches = line.map((piece) => ids.get(piece.key)).filter(Boolean);
        if (speeches.length) player.play(speeches);
      },
      cancel: () => player.stop(),
    }),
    [lang, player],
  );

  // The first bridge that holds is the lesson's result; it is sent once.
  const started = useRef(Date.now());
  const sent = useRef(false);
  const callback = useRef(onFinished);
  callback.current = onFinished;
  const finish = useCallback(
    (game) => {
      if (sent.current) return;
      sent.current = true;
      const result = lessonResult(game, lang, (Date.now() - started.current) / 1000);
      Promise.resolve().then(() => callback.current?.(result)).catch((error) => console.error("Lesson result was not saved:", error));
    },
    [lang],
  );

  return (
    <div data-lesson-root="" style={{ display: "contents" }}>
      <style>{styles}</style>
      <BridgeMaster lang={lang} voice={voice} onFinished={finish} onExit={onClose} />
    </div>
  );
}
