const BIDI_CONTROL_PATTERN = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu;
const SPACE_GROUP_PATTERN = /[\u0020\u00a0\u202f]/gu;
const SPACE_GROUP_CHARACTER_PATTERN = /^[\u0020\u00a0\u202f]$/u;

type LocaleNumberSymbols = {
  decimal: string;
  group: string | null;
  primaryGroupSize: number;
  secondaryGroupSize: number;
  digits: ReadonlyMap<string, string>;
  minusSign: string;
  plusSign: string;
};

function getLocaleNumberSymbols(locale: string): LocaleNumberSymbols {
  let resolvedLocale = locale;
  try {
    resolvedLocale = new Intl.NumberFormat(locale).resolvedOptions().locale;
  } catch {
    resolvedLocale = "en-US";
  }

  const formatter = new Intl.NumberFormat(resolvedLocale, {
    useGrouping: true,
    maximumFractionDigits: 1,
  });
  const parts = formatter.formatToParts(-12345.6);
  const decimal = parts.find((part) => part.type === "decimal")?.value ?? ".";
  const group = parts.find((part) => part.type === "group")?.value ?? null;
  const minusSign =
    parts.find((part) => part.type === "minusSign")?.value ?? "-";
  const plusSign =
    new Intl.NumberFormat(resolvedLocale, {
      signDisplay: "always",
      useGrouping: false,
    })
      .formatToParts(1)
      .find((part) => part.type === "plusSign")?.value ?? "+";
  const digitFormatter = new Intl.NumberFormat(resolvedLocale, {
    useGrouping: false,
    maximumFractionDigits: 0,
  });
  const digits = new Map<string, string>();
  for (let digit = 0; digit <= 9; digit += 1) {
    digits.set(
      digitFormatter.format(digit).replace(BIDI_CONTROL_PATTERN, ""),
      String(digit),
    );
  }

  const groupedIntegerParts = new Intl.NumberFormat(resolvedLocale, {
    useGrouping: true,
    maximumFractionDigits: 0,
  })
    .formatToParts(1234567890123)
    .filter((part) => part.type === "integer")
    .map((part) => normalizeLocaleDigits(part.value, digits));
  const primaryGroupSize = groupedIntegerParts.at(-1)?.length ?? 3;
  const secondaryGroupSize =
    groupedIntegerParts.at(-2)?.length ?? primaryGroupSize;

  return {
    decimal,
    group,
    primaryGroupSize,
    secondaryGroupSize,
    digits,
    minusSign,
    plusSign,
  };
}

function normalizeLocaleDigits(
  value: string,
  digits: ReadonlyMap<string, string>,
): string {
  let normalized = value;
  for (const [localizedDigit, asciiDigit] of digits) {
    normalized = normalized.replaceAll(localizedDigit, asciiDigit);
  }
  return normalized;
}

function normalizeSign(value: string, symbol: string, replacement: string) {
  return symbol === replacement ? value : value.replaceAll(symbol, replacement);
}

function hasValidGroupedInteger(
  value: string,
  symbols: Pick<
    LocaleNumberSymbols,
    "group" | "primaryGroupSize" | "secondaryGroupSize"
  >,
): boolean {
  const { group, primaryGroupSize, secondaryGroupSize } = symbols;
  if (!group || !value.includes(group)) {
    return /^\d*$/u.test(value);
  }

  const groups = value.split(group);
  const first = groups.shift();
  const primary = groups.pop();
  return (
    Boolean(
      first && new RegExp(`^\\d{1,${secondaryGroupSize}}$`, "u").test(first),
    ) &&
    Boolean(
      primary && new RegExp(`^\\d{${primaryGroupSize}}$`, "u").test(primary),
    ) &&
    groups.every((part) =>
      new RegExp(`^\\d{${secondaryGroupSize}}$`, "u").test(part),
    )
  );
}

/**
 * Strictly parses a finite number using the decimal, grouping, sign, and digit
 * symbols for the supplied locale. The whole input must be numeric; partial
 * parses such as `12mg` and non-finite values are rejected.
 */
export function parseLocaleAwareFiniteNumber(
  input: unknown,
  locale = "en-US",
): number | null {
  if (typeof input === "number") {
    return Number.isFinite(input) ? input : null;
  }
  if (typeof input !== "string") {
    return null;
  }

  const symbols = getLocaleNumberSymbols(locale);
  let value = input.replace(BIDI_CONTROL_PATTERN, "").trim();
  if (!value) return null;

  value = normalizeLocaleDigits(value, symbols.digits);
  value = normalizeSign(value, symbols.minusSign, "-");
  value = normalizeSign(value, symbols.plusSign, "+");

  const group = symbols.group;
  if (group && SPACE_GROUP_CHARACTER_PATTERN.test(group)) {
    value = value.replace(SPACE_GROUP_PATTERN, group);
  }

  const exponentParts = value.split(/[eE]/u);
  if (exponentParts.length > 2) return null;
  const mantissa = exponentParts[0] ?? "";
  const exponent = exponentParts[1];
  if (exponent !== undefined && !/^[+-]?\d+$/u.test(exponent)) {
    return null;
  }

  const unsignedMantissa = /^[+-]/u.test(mantissa)
    ? mantissa.slice(1)
    : mantissa;
  if (!unsignedMantissa) return null;

  const decimalParts = unsignedMantissa.split(symbols.decimal);
  if (decimalParts.length > 2) return null;
  const integerPart = decimalParts[0] ?? "";
  const fractionalPart = decimalParts[1];
  if (!hasValidGroupedInteger(integerPart, symbols)) return null;
  if (fractionalPart !== undefined && !/^\d+$/u.test(fractionalPart)) {
    return null;
  }
  if (!/\d/u.test(unsignedMantissa)) return null;

  if (group) {
    value = value.replaceAll(group, "");
  }
  if (symbols.decimal !== ".") {
    value = value.replace(symbols.decimal, ".");
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
