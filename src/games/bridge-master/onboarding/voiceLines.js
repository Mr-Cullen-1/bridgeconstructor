// The sentences the robot reads aloud, as lists of *segments*: `{ key, text }`. The key names the piece
// (`cheer.2`, `levelSuccess.bridge-05`, `guide.pressNext.b` …) and never depends on the language, so a
// recorded clip for that piece can be played instead of the synthetic voice (voice/clips.generated.js).
// A line is a few reusable pieces in a row — a praise word, the stage's own sentence, the stars — which is
// why the number of distinct recordings stays small (see voice/segments.js, which lists them all).
// Pure functions: the spoken text is what the on-screen dictionaries say, plus the voice-only words in
// i18n/voice.js.
const pick = (list, index) => Math.abs(index) % list.length;
const seg = (key, text) => ({ key, text });
const some = (...parts) => parts.flat().filter((part) => part && part.text?.trim());

// The one-string form of a line (what the child would read), for tests and fallbacks.
export const lineText = (segments) => segments.map((s) => s.text).join(" ");

export const introLine = (v) => [seg("intro", v.intro)];

// A new stage starts with its number, then the robot's first sentence (`bubble` is one segment).
export const stageLine = (v, number, bubble) => some(seg(`stage.${number}`, v.stage(number)), bubble);

// «How do you earn stars?» read as a short story: the question, the goal, three stars → one star.
export function starRulesLine(t) {
  const guide = t.starGuide;
  return some(
    seg("starGuide.title", guide.title),
    seg("starGuide.cross", guide.cross),
    seg("starName.3", `${t.stars(3)}.`),
    seg("starGuide.rule.2", guide.rules[2]),
    seg("starName.2", `${t.stars(2)}.`),
    seg("starGuide.rule.1", guide.rules[1]),
    seg("starName.1", `${t.stars(1)}.`),
    seg("starGuide.rule.0", guide.rules[0]),
    seg("starGuide.again", guide.again),
  );
}

// The cheer changes from attempt to attempt, so the child does not hear the same word every time.
export function resultLine({ t, v, success, stars, levelId, reasonCode, allCompleted, attempt = 0 }) {
  if (success) {
    const cheer = pick(v.cheers, attempt);
    return some(
      seg(`cheer.${cheer}`, v.cheers[cheer]),
      t.levelSuccess?.[levelId] ? seg(`levelSuccess.${levelId}`, t.levelSuccess[levelId]) : seg("successBody", t.successBody),
      seg(`stars.${stars}`, v.starsLine(stars)),
      stars < 3 ? seg(`starHint.${stars - 1}`, t.starGuide.hints[stars - 1]) : null,
      allCompleted ? seg("allDone", t.allDone) : null,
    );
  }
  const comfort = pick(v.comfort, attempt);
  const reason = t.failureReasons?.[reasonCode];
  return some(
    seg(`comfort.${comfort}`, v.comfort[comfort]),
    reason ? seg(`failReason.${reasonCode}`, reason) : seg("failedBody", t.failedBody),
    reason ? seg("tryAgain", v.tryAgain) : null,
  );
}

export const pauseLine = (t) => some(seg("paused", t.paused), seg("pausedBody", t.pausedBody));
export const levelsLine = (t) => some(seg("chooseLevel", t.chooseLevel), seg("chooseLevelBody", t.chooseLevelBody));
export const exitLine = (t) => some(seg("exited", t.exited), seg("exitBody", t.exitBody));
export const testingLine = (t) => [seg("testing", t.testing)];
