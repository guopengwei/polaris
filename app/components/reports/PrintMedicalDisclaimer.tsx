import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

export function PrintMedicalDisclaimer({ className }: { className?: string }) {
  const t = useTranslations().common.reports;

  return (
    <section
      className={cn(
        "print-avoid-break hidden rounded-xl border border-amber-200 bg-amber-50/85 p-4 text-amber-950 print:block",
        className,
      )}
    >
      <p className="font-semibold text-[11px] text-amber-900 uppercase tracking-wide">
        {t.medicalDisclaimer.label}
      </p>
      <p className="mt-2 text-justify font-serif text-xs leading-relaxed">
        {t.medicalDisclaimer.text}
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-amber-200 border-t pt-3">
        <p className="font-medium text-[11px] text-amber-900">{t.tagline}</p>
        <p className="text-[11px] text-amber-900">{t.url}</p>
      </div>
    </section>
  );
}
