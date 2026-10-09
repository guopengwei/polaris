type Era = { start: string; end: string | null; offset: number };
const JAPANESE_ERAS: Record<string, Era> = {
  令和: { start: "2019-05-01", end: null, offset: 2018 },
  平成: { start: "1989-01-08", end: "2019-04-30", offset: 1988 },
  昭和: { start: "1926-12-25", end: "1989-01-07", offset: 1925 },
  大正: { start: "1912-07-30", end: "1926-12-24", offset: 1911 },
  明治: { start: "1868-09-08", end: "1912-07-29", offset: 1867 },
};
export const BUDDHIST_MARKER = String.raw`(?:พ\.?ศ\.?|B\.?E\.?|Buddhist\s+Era)`;
export const UNSUPPORTED_CALENDAR_MARKER =
  /(?:\b(?:A\.?H\.?|Hijri|Islamic|Persian|Jalali|Lunar|Vikram|Bikram|Hebrew)\b|هجري|هجرية|هجری|شمسي|شمسی|ه\.\s*[قش]|農曆|农历|陰暦|旧暦|음력)/iu;

/** Calendar conversion requires an explicit marker in the source token. */
export function parseExplicitCalendarDate(
  input: string,
  parseGregorian: (value: string) => string | null,
): string | null | undefined {
  const japanese =
    /^(令和|平成|昭和|大正|明治)\s*(元|\d{1,3})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?$/u.exec(
      input,
    );
  if (japanese) {
    const era = JAPANESE_ERAS[japanese[1] ?? ""];
    const year = japanese[2] === "元" ? 1 : Number(japanese[2]);
    if (!era || year < 1) return null;
    const value = parseGregorian(
      `${era.offset + year}-${japanese[3]}-${japanese[4]}`,
    );
    return value && value >= era.start && (!era.end || value <= era.end)
      ? value
      : null;
  }
  if (/^(?:令和|平成|昭和|大正|明治)/u.test(input)) return null;

  const roc =
    /^(?:民國|民国|ROC|Minguo)\s*(\d{1,3})\s*(?:年|[/.-])\s*(\d{1,2})\s*(?:月|[/.-])\s*(\d{1,2})\s*日?$/iu.exec(
      input,
    );
  if (roc) {
    const year = Number(roc[1]);
    return year > 0
      ? parseGregorian(`${year + 1911}-${roc[2]}-${roc[3]}`)
      : null;
  }
  if (/^(?:民國|民国|ROC\b|Minguo\b)/iu.test(input)) return null;

  const buddhist = new RegExp(
    `^${BUDDHIST_MARKER}\\s*(.+)$|^(.+?)\\s*${BUDDHIST_MARKER}$`,
    "iu",
  ).exec(input);
  if (buddhist) {
    const raw = buddhist[1] ?? buddhist[2] ?? "";
    const years = [...raw.matchAll(/(?<!\d)\d{4}(?!\d)/gu)];
    if (years.length !== 1) return null;
    const year = years[0];
    if (!year) return null;
    const result = parseGregorian(
      raw.slice(0, year.index) +
        String(Number(year[0]) - 543) +
        raw.slice(year.index + 4),
    );
    // Older Thai records can use a different new-year boundary.
    return result && result >= "1941-01-01" ? result : null;
  }
  if (UNSUPPORTED_CALENDAR_MARKER.test(input)) return null;
  return undefined;
}
