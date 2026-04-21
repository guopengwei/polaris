import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getIntlLocaleTag } from "~/lib/i18n/intl";

interface MessageDateSeparatorProps {
  date: Date;
}

export function MessageDateSeparator({ date }: MessageDateSeparatorProps) {
  const { language } = useI18n();
  const t = useTranslations().dashboard.messages;
  const localeTag = getIntlLocaleTag(language);

  const label = formatDayLabel(date, localeTag, t.dateSeparator);

  return (
    <div className="flex items-center gap-3 py-2" aria-hidden="true">
      <div className="h-px flex-1 bg-border" />
      <span className="text-muted-foreground text-xs">{label}</span>
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}

function formatDayLabel(
  date: Date,
  localeTag: string,
  labels: { today: string; yesterday: string },
): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round(
    (today.getTime() - target.getTime()) / 86_400_000,
  );

  if (diffDays === 0) return labels.today;
  if (diffDays === 1) return labels.yesterday;

  try {
    return new Intl.DateTimeFormat(localeTag, {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat(getIntlLocaleTag(undefined), {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);
  }
}

/**
 * Returns true if two dates fall on different calendar days.
 */
export function isDifferentDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() !== b.getFullYear() ||
    a.getMonth() !== b.getMonth() ||
    a.getDate() !== b.getDate()
  );
}
