export type CreditPackageOption = {
  credits: number;
  priceCents?: number;
  popular?: boolean;
  savings?: string;
};

export const CREDIT_PACKAGE_OPTIONS: CreditPackageOption[] = [
  { credits: 1 },
  { credits: 5, priceCents: 4000, popular: true, savings: "Save 11%" },
  { credits: 10, priceCents: 7200, savings: "Save 20%" },
];

const CREDIT_PACKAGE_PRICE_MAP = new Map(
  CREDIT_PACKAGE_OPTIONS.filter(
    (pkg): pkg is CreditPackageOption & { priceCents: number } =>
      pkg.priceCents !== undefined,
  ).map((pkg) => [pkg.credits, pkg.priceCents]),
);

export function getCreditsPriceCents(
  credits: number,
  basePriceCents: number,
): number {
  return CREDIT_PACKAGE_PRICE_MAP.get(credits) ?? credits * basePriceCents;
}
