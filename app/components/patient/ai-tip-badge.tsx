import { SparklesIcon } from "lucide-react";
import type { PropsWithChildren } from "react";

import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

type AiTipBadgeProps = PropsWithChildren<{
  tone?: "default" | "success" | "warning";
  label?: string;
}>;

const toneStyles: Record<NonNullable<AiTipBadgeProps["tone"]>, string> = {
  default:
    "border-sky-200/60 bg-sky-50 text-sky-900 dark:border-sky-500/50 dark:bg-sky-950/40 dark:text-sky-100",
  success:
    "border-emerald-200/70 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-100",
  warning:
    "border-amber-200/70 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-100",
};

export function AiTipBadge({
  children,
  tone = "default",
  label,
}: AiTipBadgeProps) {
  const { common } = useTranslations();
  const resolvedLabel = label ?? common.aiTipBadge.label;

  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-xl border px-3 py-2 text-sm shadow-sm transition",
        toneStyles[tone],
      )}
    >
      <div className="flex size-7 items-center justify-center rounded-full bg-white/70 text-sky-500 shadow-sm dark:bg-black/30 dark:text-sky-200">
        <SparklesIcon className="size-4" aria-hidden />
      </div>
      <div className="space-y-1">
        <p className="font-semibold text-xs uppercase tracking-wide">
          {resolvedLabel}
        </p>
        <p className="leading-relaxed">{children}</p>
      </div>
    </div>
  );
}
