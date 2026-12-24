import { useCallback, useEffect, useMemo, useRef } from "react";
import { exitLine, introLine, levelsLine, pauseLine, resultLine, stageLine, starRulesLine, testingLine } from "../onboarding/voiceLines.js";

// When the robot talks. `voice` is the controller made by the voiced build (`{ texts, speak, cancel }`);
// without it (the normal build) this hook does nothing. What is said is always a list of segments
// (`{ key, text }`, see onboarding/voiceLines.js) so that recorded clips can be played piece by piece.
// The cues follow what is on the screen:
//   the welcome screen          → the whole idea in a few sentences
//   a new stage / every hint     → the robot's sentence in the bubble (with the stage number on a new stage)
//   the truck starts             → "the truck is going"
//   the result                   → praise + what the stage taught + stars, or a kind word + what to fix
//   the star rules, pause, stage list, goodbye → the same words as on the screen
// `enabled` is the sound button. The buttons returned here always speak: a child who taps the speaker
// asked to hear it, even when the automatic voice is off (and before any other tap).
export function useVoiceCues(voice, c) {
  const v = voice?.texts;
  const active = Boolean(voice && v && c.enabled);
  const { t } = c;
  const last = useRef({ bubble: null, level: null, test: null, result: null });

  const resultSegments = useCallback(
    () =>
      c.result
        ? resultLine({
            t, v, success: c.result.success, stars: c.result.stars, levelId: c.levelId,
            reasonCode: c.result.reasonCode, allCompleted: c.result.allCompleted, attempt: c.attempt,
          })
        : [],
    [c.result, c.levelId, c.attempt, t, v],
  );

  // Silence when the sound is turned off and when the game goes away.
  useEffect(() => {
    if (!c.enabled) voice?.cancel();
  }, [c.enabled, voice]);
  useEffect(() => () => voice?.cancel(), [voice]);

  // The welcome screen. Nothing is said before the first tap, so the first visit starts with the speaker button;
  // coming back to this screen later (after the player has tapped) reads it by itself.
  useEffect(() => {
    if (!active || !c.welcome) return;
    const timer = setTimeout(() => voice.speak(introLine(v)), 450);
    return () => clearTimeout(timer);
  }, [active, c.welcome, voice, v]);

  // The robot's bubble while building. Settles for a moment so quick taps do not make it chatter.
  const bubbleKey = c.bubble?.key;
  const bubbleText = c.bubble?.text;
  useEffect(() => {
    if (!c.building) last.current.bubble = null;
  }, [c.building]);
  useEffect(() => {
    if (!active || !c.building || !c.bubbleVisible || !bubbleText) return;
    const key = `${c.levelId}|${bubbleKey}|${bubbleText}`;
    if (last.current.bubble === key) return;
    const timer = setTimeout(() => {
      const fresh = last.current.level !== c.levelId;
      last.current.bubble = key;
      last.current.level = c.levelId;
      const bubble = { key: bubbleKey, text: bubbleText };
      voice.speak(fresh ? stageLine(v, c.levelNumber, bubble) : [bubble]);
    }, 250);
    return () => clearTimeout(timer);
    // The bubble object is new on every render; only its key and text matter, or the settle timer would restart forever.
  }, [active, c.building, c.bubbleVisible, bubbleKey, bubbleText, c.levelId, c.levelNumber, voice, v]);

  // The truck leaves.
  useEffect(() => {
    if (!active || !c.testing || last.current.test === c.runKey) return;
    last.current.test = c.runKey;
    voice.speak(testingLine(t));
  }, [active, c.testing, c.runKey, voice, t]);

  // The result of the test.
  useEffect(() => {
    if (!active || !c.result || last.current.result === c.runKey) return;
    last.current.result = c.runKey;
    voice.speak(resultSegments());
  }, [active, c.result, c.runKey, voice, resultSegments]);

  useEffect(() => {
    if (!active || !c.starRules) return;
    voice.speak(starRulesLine(t));
    return () => voice.cancel();
  }, [active, c.starRules, voice, t]);
  useEffect(() => {
    if (active && c.levelsOpen) voice.speak(levelsLine(t));
  }, [active, c.levelsOpen, voice, t]);
  useEffect(() => {
    if (active && c.pauseOpen) voice.speak(pauseLine(t));
  }, [active, c.pauseOpen, voice, t]);
  useEffect(() => {
    if (active && c.exited) voice.speak(exitLine(t));
  }, [active, c.exited, voice, t]);

  return useMemo(
    () =>
      voice && v
        ? {
            label: v.repeat,
            listenLabel: v.listen,
            listenIntro: () => voice.speak(introLine(v), { user: true }),
            repeatBubble: () => voice.speak([c.bubble], { user: true }),
            repeatResult: () => voice.speak(resultSegments(), { user: true }),
            repeatStarRules: () => voice.speak(starRulesLine(t), { user: true }),
          }
        : null,
    [voice, v, c.bubble, resultSegments, t],
  );
}
