export const CREDITS_PER_ANALYSIS = 9;

export function getRunsFromCredits(credits: number): number {
  if (credits <= 0) {
    return 0;
  }

  return Math.floor(credits / CREDITS_PER_ANALYSIS);
}
