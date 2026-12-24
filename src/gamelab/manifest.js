// GameLab contract v1 manifest. The game is made for grades 1-2 (ages 6-8); the card's grade range (1-2) is set
// by the platform at publish time, not here.
// `levelIds` is passed in so the exported file always matches the level pack.
// `voice: true` is the separate delivery with the robot's voice (Game.voice.jsx). It is published as its own
// game, so it has its own `gameId` (contract §4: the id of a game never changes, and the records of the
// silent game must not mix with it); the rules, levels and metrics are identical.
export const SCORE_VERSION = 1;
export const GAME_ID = "bridge-master";
export const VOICE_GAME_ID = "bridge-master-voice";

export const createManifest = (levelIds, { voice = false } = {}) => ({
  contractVersion: 1,
  gameId: voice ? VOICE_GAME_ID : GAME_ID,
  version: voice ? "1.0.0" : "2.3.0",
  kind: "level",
  title: voice
    ? { uz: "Ko‘prik quramiz! (ovozli)", ru: "Строим мост! (с озвучкой)", en: "Let’s build a bridge! (with voice)" }
    : { uz: "Ko‘prik quramiz!", ru: "Строим мост!", en: "Let’s build a bridge!" },
  languages: ["uz", "ru", "en"],
  ageRange: { min: 6 },
  orientation: "any",
  devices: { mobile: true, desktop: true },
  modeIds: ["default"],
  levelIds: [...levelIds],
  requiredCapabilities: [],
  dependencies: [],
  scoreVersion: SCORE_VERSION,
  metrics: {
    stars: { min: 0, max: 3, integer: true },
    score: { min: 0, max: 1000, integer: true },
    materialUsed: { min: 0, integer: true },
    stabilityScore: { min: 0, max: 1 },
  },
  // Only a successful bridge counts for the record: more stars, then a higher score, then faster.
  bestResult: {
    outcomes: ["success"],
    orderBy: [
      { field: "metrics.stars", direction: "desc" },
      { field: "metrics.score", direction: "desc" },
      { field: "durationSeconds", direction: "asc" },
    ],
  },
});
