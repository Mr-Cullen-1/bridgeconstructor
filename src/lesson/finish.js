// The result in the lesson platform's finish format (JSX contract v1). The game has no questions, so there is no
// score percentage: building the first bridge counts as passing, and the numbers go to analytics.
export const LESSON_ID = "bridge-master";

export function lessonResult(game, lang, durationSec, finishedAt = new Date()) {
  return {
    contractVersion: 1,
    passed: true,
    results: { custom: {} },
    analytics: {
      durationSec: Math.max(0, Math.floor(durationSec)),
      finishedAt: finishedAt.toISOString(),
      custom: {
        game: {
          levelId: game.levelId,
          stars: game.stars,
          score: game.score,
          materialUsed: game.materialUsed,
          attempts: game.attempts,
          stabilityScore: game.stabilityScore,
        },
      },
    },
    meta: { lessonId: LESSON_ID, lang },
  };
}
