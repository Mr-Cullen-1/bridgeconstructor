const valid = (r) =>
  Number.isFinite(r.materialUsed) &&
  r.materialUsed >= 0 &&
  Number.isFinite(r.stabilityScore) &&
  r.stabilityScore >= 0 &&
  r.stabilityScore <= 1;
// A successful crossing earns one star, saving material earns a second,
// and keeping the fill at or below the gold marker earns the third.
export function starsForCrossing(level, used) {
  if (used <= level.parBudget) return 3;
  return used < level.budget ? 2 : 1;
}
export function calculateStars(level, result) {
  if (result.status !== "completed" || !valid(result)) return 0;
  return starsForCrossing(level, result.materialUsed);
}
export function calculateScore(level, result) {
  if (result.status !== "completed" || !valid(result)) return 0;
  const { base, savingBonus, stabilityBonus } = level.scoreConfig;
  const score = Math.round(
    base +
      savingBonus *
        Math.max(0, Math.min(1, 1 - result.materialUsed / level.budget)) +
      stabilityBonus * result.stabilityScore,
  );
  return Number.isFinite(score) ? Math.max(0, score) : 0;
}
