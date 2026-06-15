/**
 * International Date Parser for Medical Documents
 *
 * Handles various date formats from medical labs worldwide:
 * - US: MM/DD/YYYY, MM-DD-YYYY
 * - EU/UK: DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY
 * - ISO: YYYY-MM-DD, YYYY/MM/DD
 * - Text: "January 15, 2025", "15 Jan 2025", "Jan 15, 2025"
 * - Asian: YYYY年MM月DD日 (Chinese/Japanese)
 */

import { formatIsoDate } from "~/lib/clinical/date-utils";

type ParsedDate = {
  year: number;
  month: number;
  day: number;
};

const MONTH_NAMES: Record<string, number> = {
  // English
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,

  // Spanish
  enero: 1,
  ene: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  abr: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  ago: 8,
  septiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
  dic: 12,

  // French
  janvier: 1,
  janv: 1,
  février: 2,
  fevrier: 2,
  fév: 2,
  fev: 2,
  mars: 3,
  avril: 4,
  avr: 4,
  mai: 5,
  juin: 6,
  juillet: 7,
  juil: 7,
  août: 8,
  aout: 8,
  aoû: 8,
  septembre: 9,
  octobre: 10,
  novembre: 11,
  décembre: 12,
  decembre: 12,

  // German
  januar: 1,
  jän: 1,
  februar: 2,
  märz: 3,
  marz: 3,
  mär: 3,
  juni: 6,
  juli: 7,
  oktober: 10,
  okt: 10,
  dezember: 12,
  dez: 12,

  // Portuguese
  janeiro: 1,
  fevereiro: 2,
  março: 3,
  marco: 3,
  maio: 5,
  junho: 6,
  julho: 7,
  setembro: 9,
  outubro: 10,
  out: 10,
  novembro: 11,
  dezembro: 12,

  // Italian
  gennaio: 1,
  gen: 1,
  febbraio: 2,
  aprile: 4,
  maggio: 5,
  mag: 5,
  giugno: 6,
  giu: 6,
  luglio: 7,
  lug: 7,
  ottobre: 10,
  ott: 10,
  dicembre: 12,

  // Chinese (pinyin)
  yi: 1,
  er: 2,
  san: 3,
  si: 4,
  wu: 5,
  liu: 6,
  qi: 7,
  ba: 8,
  jiu: 9,
  shi: 10,
  shiyi: 11,
  shier: 12,
};

/**
 * Parse various international date formats and return ISO format (YYYY-MM-DD)
 */
export function parseInternationalDate(input: string): string | null {
  if (!input || typeof input !== "string") {
    return null;
  }

  const cleaned = input.trim();
  if (cleaned.length === 0) {
    return null;
  }

  // Try ISO format first (YYYY-MM-DD)
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(cleaned);
  if (isoMatch) {
    const parsed = parseNumericDate(
      Number(isoMatch[1]),
      Number(isoMatch[2]),
      Number(isoMatch[3]),
    );
    return parsed ? formatParsedDate(parsed) : null;
  }

  // Try ISO with slashes (YYYY/MM/DD)
  const isoSlashMatch = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(cleaned);
  if (isoSlashMatch) {
    const parsed = parseNumericDate(
      Number(isoSlashMatch[1]),
      Number(isoSlashMatch[2]),
      Number(isoSlashMatch[3]),
    );
    return parsed ? formatParsedDate(parsed) : null;
  }

  // Try Asian format with characters (YYYY年MM月DD日)
  const asianMatch = /^(\d{4})[年](\d{1,2})[月](\d{1,2})[日]?$/.exec(cleaned);
  if (asianMatch) {
    const parsed = parseNumericDate(
      Number(asianMatch[1]),
      Number(asianMatch[2]),
      Number(asianMatch[3]),
    );
    return parsed ? formatParsedDate(parsed) : null;
  }

  // Try text-based formats (e.g., "January 15, 2025", "15 Jan 2025")
  const textDate = parseTextDate(cleaned);
  if (textDate) {
    return formatParsedDate(textDate);
  }

  // Try DD-Mon-YYYY format (e.g., "15-Jan-2025", "15-JAN-2025")
  const ddMonYyyy = parseDDMonYYYY(cleaned);
  if (ddMonYyyy) {
    return formatParsedDate(ddMonYyyy);
  }

  // Try numeric formats with separators
  const numericDate = parseNumericFormats(cleaned);
  if (numericDate) {
    return formatParsedDate(numericDate);
  }

  return null;
}

/**
 * Parse DD-Mon-YYYY format (e.g., "15-Jan-2025", "15-JAN-2025")
 */
function parseDDMonYYYY(input: string): ParsedDate | null {
  const match = /^(\d{1,2})-([A-Za-zäöüéèêàâôûç]+)-(\d{4})$/i.exec(input);
  if (!match) {
    return null;
  }

  const day = Number(match[1]);
  const monthName = match[2]?.toLowerCase() ?? "";
  const year = Number(match[3]);
  const month = MONTH_NAMES[monthName];

  if (!month) {
    return null;
  }

  return parseNumericDate(year, month, day);
}

/**
 * Parse text-based dates like "January 15, 2025" or "15 Jan 2025"
 */
function parseTextDate(input: string): ParsedDate | null {
  const lower = input.toLowerCase().replace(/[,]/g, " ").replace(/\s+/g, " ");

  // Pattern: "Month Day, Year" (e.g., "January 15, 2025")
  const monthDayYear = /^([a-zäöüéèêàâôûç]+)\s+(\d{1,2})\s+(\d{4})$/i.exec(
    lower,
  );
  if (monthDayYear) {
    const month = MONTH_NAMES[monthDayYear[1] ?? ""];
    if (month) {
      return parseNumericDate(
        Number(monthDayYear[3]),
        month,
        Number(monthDayYear[2]),
      );
    }
  }

  // Pattern: "Day Month Year" (e.g., "15 January 2025")
  const dayMonthYear = /^(\d{1,2})\s+([a-zäöüéèêàâôûç]+)\s+(\d{4})$/i.exec(
    lower,
  );
  if (dayMonthYear) {
    const month = MONTH_NAMES[dayMonthYear[2] ?? ""];
    if (month) {
      return parseNumericDate(
        Number(dayMonthYear[3]),
        month,
        Number(dayMonthYear[1]),
      );
    }
  }

  // Pattern: "Month Day Year" without comma (e.g., "Jan 15 2025")
  const monthDayYearNoComma =
    /^([a-zäöüéèêàâôûç]+)\s+(\d{1,2})\s+(\d{4})$/i.exec(lower);
  if (monthDayYearNoComma) {
    const month = MONTH_NAMES[monthDayYearNoComma[1] ?? ""];
    if (month) {
      return parseNumericDate(
        Number(monthDayYearNoComma[3]),
        month,
        Number(monthDayYearNoComma[2]),
      );
    }
  }

  return null;
}

/**
 * Parse numeric date formats with various separators
 */
function parseNumericFormats(input: string): ParsedDate | null {
  // Match dates with /, -, or . separators
  const match = /^(\d{1,4})[/\-.](\d{1,2})[/\-.](\d{1,4})$/.exec(input);
  if (!match) {
    return null;
  }

  const part1 = Number(match[1]);
  const part2 = Number(match[2]);
  const part3 = Number(match[3]);

  // If first part is 4 digits, it's YYYY-MM-DD or YYYY/MM/DD
  if (part1 >= 1000) {
    return parseNumericDate(part1, part2, part3);
  }

  // If last part is 4 digits, determine if DD-MM-YYYY or MM-DD-YYYY
  if (part3 >= 1000) {
    // Heuristic: if part1 > 12, it must be day (DD-MM-YYYY)
    if (part1 > 12) {
      return parseNumericDate(part3, part2, part1);
    }

    // If part2 > 12, it must be day, so part1 is month (MM-DD-YYYY)
    if (part2 > 12) {
      return parseNumericDate(part3, part1, part2);
    }

    // Ambiguous case: default to DD-MM-YYYY (European format)
    // This is safer for international contexts
    return parseNumericDate(part3, part2, part1);
  }

  return null;
}

/**
 * Validate and create a ParsedDate object
 */
function parseNumericDate(
  year: number,
  month: number,
  day: number,
): ParsedDate | null {
  // Validate year range
  if (year < 1900 || year > 2100) {
    return null;
  }

  // Validate month
  if (month < 1 || month > 12) {
    return null;
  }

  // Validate day
  if (day < 1 || day > 31) {
    return null;
  }

  // Check if date is valid (e.g., not Feb 30)
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

/**
 * Format ParsedDate to ISO string (YYYY-MM-DD)
 */
function formatParsedDate(parsed: ParsedDate): string {
  const date = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  return formatIsoDate(date);
}

/**
 * Batch parse multiple date strings and return the first valid one
 */
export function parseFirstValidDate(inputs: string[]): string | null {
  for (const input of inputs) {
    const parsed = parseInternationalDate(input);
    if (parsed) {
      return parsed;
    }
  }
  return null;
}

/**
 * Extract dates from text using common patterns
 */
export function extractDatesFromText(text: string): string[] {
  const dates: string[] = [];

  // Pattern for dates with separators
  const separatorPattern = /\b(\d{1,4})[/\-.](\d{1,2})[/\-.](\d{1,4})\b/g;
  for (const match of text.matchAll(separatorPattern)) {
    const parsed = parseInternationalDate(match[0] ?? "");
    if (parsed) {
      dates.push(parsed);
    }
  }

  // Pattern for Asian date format (YYYY年MM月DD日)
  const asianPattern = /\d{4}年\d{1,2}月\d{1,2}日?/g;
  for (const match of text.matchAll(asianPattern)) {
    const parsed = parseInternationalDate(match[0] ?? "");
    if (parsed) {
      dates.push(parsed);
    }
  }

  // Pattern for DD-Mon-YYYY format
  const ddMonYyyy = /\b(\d{1,2})-([A-Za-zäöüéèêàâôûç]+)-(\d{4})\b/g;
  for (const match of text.matchAll(ddMonYyyy)) {
    const parsed = parseInternationalDate(match[0] ?? "");
    if (parsed) {
      dates.push(parsed);
    }
  }

  // Pattern for text dates with comma
  const textPatternComma =
    /\b([A-Za-zäöüéèêàâôûç]+)\s+(\d{1,2}),?\s+(\d{4})\b/g;
  for (const match of text.matchAll(textPatternComma)) {
    const parsed = parseInternationalDate(match[0] ?? "");
    if (parsed) {
      dates.push(parsed);
    }
  }

  // Pattern for text dates without comma (Day Month Year)
  const textPattern = /\b(\d{1,2})\s+([A-Za-zäöüéèêàâôûç]+)\s+(\d{4})\b/g;
  for (const match of text.matchAll(textPattern)) {
    const parsed = parseInternationalDate(match[0] ?? "");
    if (parsed) {
      dates.push(parsed);
    }
  }

  return [...new Set(dates)]; // Remove duplicates
}
