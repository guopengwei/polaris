import { ANALYSIS_REPORT_CLINICIAN_REVIEW_WARNING } from "~/lib/analysis-report/distribution";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

export function ReportMedicalNotice({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const t = useTranslations().common.reports;

  if (compact) {
    return (
      <section
        className={cn(
          "border-amber-300 border-s-2 bg-background py-2 ps-3 dark:border-amber-700",
          className,
        )}
      >
        <p className="text-amber-950 text-sm leading-6 dark:text-amber-100">
          <span className="font-semibold">{t.medicalDisclaimer.label}</span>{" "}
          {ANALYSIS_REPORT_CLINICIAN_REVIEW_WARNING}
        </p>
      </section>
    );
  }

  return (
    <section
      className={cn(
        "rounded-xl border border-amber-200/70 bg-amber-50/80 p-3 shadow-sm dark:border-amber-900/60 dark:bg-amber-950/35 print:hidden",
        className,
      )}
    >
      <p className="font-semibold text-amber-900 text-sm uppercase tracking-wide dark:text-amber-200">
        {t.medicalDisclaimer.label}
      </p>
      <p className="mt-1 font-medium text-amber-900/95 text-sm dark:text-amber-200/90">
        {t.tagline}
      </p>
      <p className="mt-1 text-amber-950/90 text-sm leading-relaxed dark:text-amber-100/90">
        {t.medicalDisclaimer.text}
      </p>
    </section>
  );
}
