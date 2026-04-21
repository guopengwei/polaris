import * as React from "react";

import { useI18n } from "~/lib/i18n/context";
import { getIntlLocaleTag } from "~/lib/i18n/intl";

type RelativeTimeUnit =
  | "second"
  | "minute"
  | "hour"
  | "day"
  | "week"
  | "month"
  | "year";

type RelativeTimeNumeric = "auto" | "always";
type RelativeTimeInput = string | Date | number;

const RELATIVE_TIME_UNITS: RelativeTimeUnit[] = [
  "second",
  "minute",
  "hour",
  "day",
  "week",
  "month",
  "year",
];

const SECOND = 1;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

function parseIsoTimestamp(isoString: string) {
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(isoString);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day).getTime();
  }

  return Date.parse(isoString);
}

function toTimestamp(value: RelativeTimeInput) {
  if (value instanceof Date) {
    return value.getTime();
  }

  if (typeof value === "number") {
    return value < 1_000_000_000_000 ? value * 1000 : value;
  }

  return parseIsoTimestamp(value);
}

function toRelativeTimeValue(diffSeconds: number): {
  unit: RelativeTimeUnit;
  value: number;
} {
  const absSeconds = Math.abs(diffSeconds);

  if (absSeconds < MINUTE) {
    return { unit: "second", value: diffSeconds };
  }

  if (absSeconds < HOUR) {
    return { unit: "minute", value: Math.round(diffSeconds / MINUTE) };
  }

  if (absSeconds < DAY) {
    return { unit: "hour", value: Math.round(diffSeconds / HOUR) };
  }

  if (absSeconds < WEEK) {
    return { unit: "day", value: Math.round(diffSeconds / DAY) };
  }

  if (absSeconds < MONTH) {
    return { unit: "week", value: Math.round(diffSeconds / WEEK) };
  }

  if (absSeconds < YEAR) {
    return { unit: "month", value: Math.round(diffSeconds / MONTH) };
  }

  return { unit: "year", value: Math.round(diffSeconds / YEAR) };
}

export function useRelativeTimeFormatter(options?: {
  numeric?: RelativeTimeNumeric;
}) {
  const { language } = useI18n();
  const numeric: RelativeTimeNumeric = options?.numeric ?? "auto";
  const localeTag = React.useMemo(() => getIntlLocaleTag(language), [language]);

  const formatter = React.useMemo(() => {
    try {
      return new Intl.RelativeTimeFormat(localeTag, { numeric });
    } catch {
      return new Intl.RelativeTimeFormat(getIntlLocaleTag(undefined), {
        numeric,
      });
    }
  }, [localeTag, numeric]);

  return React.useCallback(
    (value: RelativeTimeInput | null | undefined) => {
      if (value == null || value === "") {
        return "";
      }

      const timestamp = toTimestamp(value);
      if (Number.isNaN(timestamp)) {
        return typeof value === "string" ? value : "";
      }

      const diffSeconds = Math.round((timestamp - Date.now()) / 1000);
      const { unit, value: relativeValue } = toRelativeTimeValue(diffSeconds);
      return formatter.format(relativeValue, unit);
    },
    [formatter],
  );
}

export function useRelativeTimeDistanceFormatter() {
  const { language } = useI18n();
  const localeTag = React.useMemo(() => getIntlLocaleTag(language), [language]);

  const formatters = React.useMemo(() => {
    const create = (nextLanguage: string) => {
      return Object.fromEntries(
        RELATIVE_TIME_UNITS.map((unit) => [
          unit,
          new Intl.NumberFormat(nextLanguage, {
            style: "unit",
            unit,
            unitDisplay: "long",
          }),
        ]),
      ) as Record<RelativeTimeUnit, Intl.NumberFormat>;
    };

    try {
      return create(localeTag);
    } catch {
      return create(getIntlLocaleTag(undefined));
    }
  }, [localeTag]);

  return React.useCallback(
    (value: RelativeTimeInput | null | undefined) => {
      if (value == null || value === "") {
        return "";
      }

      const timestamp = toTimestamp(value);
      if (Number.isNaN(timestamp)) {
        return typeof value === "string" ? value : "";
      }

      const diffSeconds = Math.round(Math.abs(timestamp - Date.now()) / 1000);
      const { unit, value: relativeValue } = toRelativeTimeValue(diffSeconds);
      return formatters[unit].format(Math.abs(relativeValue));
    },
    [formatters],
  );
}
