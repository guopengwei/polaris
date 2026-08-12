import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { SelectTodo } from "~/lib/database/schema";
import { isLanguageCode } from "~/lib/i18n/config";
import { getIntlLocaleTag } from "~/lib/i18n/intl";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function parseUserAgent(userAgent: string): {
  system: string;
  browser: string;
  isMobile: boolean;
} {
  const ua = userAgent.toLowerCase();

  let system = "Unknown";
  let isMobile = false;

  if (ua.includes("android")) {
    system = "Android";
    isMobile = true;
  } else if (
    ua.includes("ios") ||
    ua.includes("iphone") ||
    ua.includes("ipad")
  ) {
    system = "iOS";
    isMobile = true;
  } else if (ua.includes("windows")) {
    system = "Windows";
  } else if (ua.includes("mac os") || ua.includes("macos")) {
    system = "Macintosh";
  } else if (ua.includes("linux")) {
    system = "Linux";
  }

  const browserMatchers: {
    regex: RegExp;
    name: (match: RegExpMatchArray) => string;
  }[] = [
    { regex: /firefox\/(\d+(\.\d+)?)/, name: (match) => `Firefox ${match[1]}` },
    { regex: /edg\/(\d+(\.\d+)?)/, name: (match) => `Edge ${match[1]}` },
    { regex: /chrome\/(\d+(\.\d+)?)/, name: (match) => `Chrome ${match[1]}` },
    { regex: /safari\/(\d+(\.\d+)?)/, name: (match) => `Safari ${match[1]}` },
    {
      regex: /(opera|opr)\/(\d+(\.\d+)?)/,
      name: (match) => `Opera ${match[2]}`,
    },
  ];

  let browser = "Unknown";

  for (const matcher of browserMatchers) {
    const match = ua.match(matcher.regex);
    if (
      match &&
      !(matcher.regex.source.includes("safari") && ua.includes("chrome"))
    ) {
      browser = matcher.name(match);
      break;
    }
  }

  return { system, browser, isMobile };
}

export function callAll<Args extends Array<unknown>>(
  ...fns: Array<((...args: Args) => unknown) | undefined>
) {
  return (...args: Args) => {
    for (const fn of fns) {
      fn?.(...args);
    }
  };
}

export function parseFormString(
  value: FormDataEntryValue | null | undefined,
): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function formatDate(
  date: Date | string,
  formatString = "yyyy-MM-dd",
  localeOrLanguage?: string,
): string {
  const parsed = parseDateInput(date);
  if (!parsed) {
    return typeof date === "string" ? date : String(date);
  }

  const localeTag = resolveLocaleTag(localeOrLanguage);
  const value = parsed.date;

  if (formatString === "yyyy-MM-dd") {
    const offsetMinutes = parsed.timeZoneOffsetMinutes;
    if (typeof offsetMinutes === "number") {
      const adjusted = new Date(value.getTime() + offsetMinutes * 60_000);
      const year = adjusted.getUTCFullYear();
      const month = adjusted.getUTCMonth() + 1;
      const day = adjusted.getUTCDate();
      return `${year}-${pad2(month)}-${pad2(day)}`;
    }

    const year = value.getFullYear();
    const month = value.getMonth() + 1;
    const day = value.getDate();
    return `${year}-${pad2(month)}-${pad2(day)}`;
  }

  if (formatString === "MMMM d, yyyy") {
    return formatIntlDate(value, localeTag, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  if (formatString === "MMM d, yyyy hh:mm a") {
    return formatIntlDate(value, localeTag, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  }

  return formatIntlDate(value, localeTag, {
    dateStyle: "medium",
  });
}

export function formatDateTime(
  value: string,
  localeOrLanguage?: string,
): string {
  const parsed = parseDateInput(value);
  if (!parsed) return value;

  return formatIntlDate(parsed.date, resolveLocaleTag(localeOrLanguage), {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function formatDateLabel(
  value: Date | number | string | null | undefined,
) {
  const iso = toIsoString(value);
  return iso ?? "date unavailable";
}

export function formatDateOnly(value: string | null): string | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const dateMatch = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  if (dateMatch?.[1]) {
    return dateMatch[1];
  }
  return trimmed;
}

export function getAvatarUrl(
  userImage: string | null | undefined,
  userName: string | null | undefined,
) {
  const seed = userName || "defaultUser";
  let hash = 0;
  for (const character of seed) {
    hash = (hash * 31 + (character.codePointAt(0) ?? 0)) | 0;
  }
  const hue = Math.abs(hash) % 360;
  const placeholderSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="hsl(${hue} 55% 88%)"/><circle cx="32" cy="25" r="11" fill="hsl(${hue} 42% 42%)"/><path d="M12 58c2-13 10-20 20-20s18 7 20 20" fill="hsl(${hue} 42% 42%)"/></svg>`;
  const placeholderUrl = `data:image/svg+xml,${encodeURIComponent(placeholderSvg)}`;
  let avatarUrl = null;
  if (userImage?.startsWith("user-avatar/")) {
    avatarUrl = `/images/${userImage}`;
  }
  return {
    avatarUrl,
    placeholderUrl,
  };
}

export function parseTodoDueDate(value: SelectTodo["dueDate"]) {
  if (!value) return null;
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : new Date(parsed);
  }
  if (typeof value === "number") {
    const epochMillis = value < 1_000_000_000_000 ? value * 1000 : value;
    return new Date(epochMillis);
  }
  return null;
}

type ParsedDateInput = {
  date: Date;
  timeZoneOffsetMinutes?: number;
};

const DATE_TIME_FORMATTER_CACHE = new Map<string, Intl.DateTimeFormat>();

function resolveLocaleTag(localeOrLanguage: string | undefined) {
  if (localeOrLanguage?.trim() && isLanguageCode(localeOrLanguage)) {
    return getIntlLocaleTag(localeOrLanguage);
  }

  if (localeOrLanguage?.trim()) {
    return localeOrLanguage.trim();
  }

  return getIntlLocaleTag(undefined);
}

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

function formatIntlDate(
  value: Date,
  localeTag: string,
  options: Intl.DateTimeFormatOptions,
) {
  const cacheKey = [
    localeTag,
    options.timeZone ?? "",
    options.dateStyle ?? "",
    options.timeStyle ?? "",
    options.year ?? "",
    options.month ?? "",
    options.day ?? "",
    options.hour ?? "",
    options.minute ?? "",
    options.hour12 ? "1" : "0",
  ].join("|");

  const cached = DATE_TIME_FORMATTER_CACHE.get(cacheKey);
  if (cached) {
    return cached.format(value);
  }

  try {
    const formatter = new Intl.DateTimeFormat(localeTag, options);
    DATE_TIME_FORMATTER_CACHE.set(cacheKey, formatter);
    return formatter.format(value);
  } catch {
    try {
      return new Intl.DateTimeFormat(
        getIntlLocaleTag(undefined),
        options,
      ).format(value);
    } catch {
      return value.toISOString();
    }
  }
}

function toIsoString(value: Date | number | string | null | undefined) {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return new Date(value).toISOString();
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? value : new Date(parsed).toISOString();
}

function parseTimeZoneOffsetMinutes(value: string) {
  const trimmed = value.trim();
  if (trimmed.endsWith("Z") || trimmed.endsWith("z")) {
    return 0;
  }

  const match = /([+-])([0-9]{2}):?([0-9]{2})$/.exec(trimmed);
  if (!match) {
    return undefined;
  }

  const sign = match[1] === "-" ? -1 : 1;
  const hours = Number(match[2]);
  const minutes = Number(match[3]);

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return undefined;
  }

  return sign * (hours * 60 + minutes);
}

function parseDateInput(value: Date | string): ParsedDateInput | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : { date: value };
  }

  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const date = new Date(year, month, day);
    return Number.isNaN(date.getTime()) ? null : { date };
  }

  const timeZoneOffsetMinutes = parseTimeZoneOffsetMinutes(value);
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp)
    ? null
    : {
        date: new Date(timestamp),
        timeZoneOffsetMinutes,
      };
}
