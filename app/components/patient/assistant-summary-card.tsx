import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { SparklesIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getDateFnsLocale } from "~/lib/i18n/date-fns";
import { cn } from "~/lib/utils";

type AssistantSummaryCardProps = {
  summary: string;
  tone?: "info" | "warning" | "critical";
  updatedAt?: string | null;
  assistantActive?: boolean;
  meta?: Array<{ label: string; value: string }>;
  actions?: ReactNode;
  className?: string;
};

const toneStyles: Record<
  NonNullable<AssistantSummaryCardProps["tone"]>,
  string
> = {
  info: "border-sky-200/70 bg-sky-50 text-sky-900 dark:border-sky-500/40 dark:bg-sky-950/30 dark:text-sky-100",
  warning:
    "border-amber-200/70 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-100",
  critical:
    "border-rose-200/70 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-100",
};

export function AssistantSummaryCard({
  summary,
  tone = "info",
  updatedAt,
  assistantActive = false,
  meta,
  actions,
  className,
}: AssistantSummaryCardProps) {
  const { language } = useI18n();
  const dateFnsLocale = getDateFnsLocale(language);
  const assistantTranslations =
    useTranslations().common.assistant.summaryCard ?? null;
  const title = assistantTranslations?.title ?? "Assistant summary";
  const onlineLabel = assistantTranslations?.online ?? "Online";
  const idleLabel = assistantTranslations?.idle ?? "Idle";
  const updatedTemplate =
    assistantTranslations?.updated ?? "Updated {relative}";
  const updatedFallback =
    assistantTranslations?.updatedFallback ?? "Updated moments ago";
  const relative = updatedAt
    ? formatDistanceToNowStrict(parseAssistantDate(updatedAt), {
        addSuffix: true,
        locale: dateFnsLocale,
      })
    : null;
  const updatedText = relative
    ? updatedTemplate.replace("{relative}", relative)
    : updatedFallback;

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm shadow-sm transition",
        toneStyles[tone],
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/70 text-sky-500 shadow-sm dark:bg-black/30 dark:text-sky-200">
          <SparklesIcon className="size-4" aria-hidden />
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-xs uppercase tracking-wide">
              {title}
            </p>
            <span
              className={cn(
                "flex items-center gap-2 font-semibold text-[11px] uppercase tracking-wide",
                assistantActive
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-slate-500 dark:text-slate-300/70",
              )}
            >
              <span
                className={cn(
                  "inline-flex h-2.5 w-2.5 rounded-full",
                  assistantActive
                    ? "bg-emerald-400 shadow-[0_0_0_4px_rgba(16,185,129,0.15)]"
                    : "bg-slate-400/70",
                )}
                aria-hidden
              />
              {assistantActive ? onlineLabel : idleLabel}
            </span>
          </div>

          <p className="leading-relaxed">{summary}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-slate-600 dark:text-slate-300/80">
          {updatedText}
        </span>
        {meta && meta.length > 0 ? (
          <div className="flex flex-wrap gap-4">
            {meta.map((item) => (
              <span
                key={item.label}
                className="text-slate-600 dark:text-slate-300/80"
              >
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {item.value}
                </span>{" "}
                {item.label}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {actions ? (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {actions}
        </div>
      ) : null}
    </div>
  );
}

function parseAssistantDate(input: string) {
  const parsed = parseISO(input);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}
