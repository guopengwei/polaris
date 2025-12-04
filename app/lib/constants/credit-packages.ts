export type CreditPackageOption = {
  credits: number;
  popular?: boolean;
};

// Preset options for quick selection (9 credits = 1 analysis)
export const CREDIT_PACKAGE_OPTIONS: CreditPackageOption[] = [
  { credits: 9 }, // 1 analysis
  { credits: 45, popular: true }, // 5 analyses
  { credits: 90 }, // 10 analyses
];

// Simple pricing: credits × base price (no package discounts)
export function getCreditsPriceCents(
  credits: number,
  basePriceCents: number,
): number {
  return credits * basePriceCents;
}
