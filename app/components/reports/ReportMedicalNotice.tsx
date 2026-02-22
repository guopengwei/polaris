import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

export function ReportMedicalNotice({ className }: { className?: string }) {
  const t = useTranslations().common.reports;

  return (
    <section
      className={cn(
        "rounded-xl border border-amber-200/70 bg-amber-50/80 p-3 shadow-sm dark:border-amber-900/60 dark:bg-amber-950/35 print:hidden",
        className,
      )}
    >
      <p className="font-semibold text-[11px] text-amber-900 uppercase tracking-wide dark:text-amber-200">
        {t.medicalDisclaimer.label}
      </p>
      <p className="mt-1 font-medium text-[11px] text-amber-900/95 dark:text-amber-200/90">
        {t.tagline}
      </p>
      <p className="mt-1 line-clamp-2 text-amber-950/90 text-xs leading-relaxed dark:text-amber-100/90">
        {t.medicalDisclaimer.text}
      </p>
    </section>
  );
}
