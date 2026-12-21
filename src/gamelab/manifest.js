// GameLab contract v1 manifest. The game is made for grades 1-2 (ages 6-8); the card's grade range (1-2) is set
// by the platform at publish time, not here.
// `levelIds` is passed in so the exported file always matches the level pack.
export const SCORE_VERSION = 1;

export const createManifest = (levelIds) => ({
  contractVersion: 1,
  gameId: "bridge-master",
  version: "2.2.0",
  kind: "level",
  title: { uz: "Ko‘prik quramiz!", ru: "Строим мост!", en: "Let’s build a bridge!" },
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
