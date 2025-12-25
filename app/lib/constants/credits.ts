export const CREDITS_PER_ANALYSIS = 9;
export const MOLECULAR_TUMOR_BOARD_CREDITS = 18;
export const CREDITS_PER_DOCUMENT_UPLOAD = 1;

export function getRunsFromCredits(credits: number): number {
  if (credits <= 0) {
    return 0;
  }

  return Math.floor(credits / CREDITS_PER_ANALYSIS);
}
