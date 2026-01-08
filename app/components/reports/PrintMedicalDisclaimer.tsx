import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

export function PrintMedicalDisclaimer({ className }: { className?: string }) {
  const t = useTranslations().common.reports;

  return (
    <div
      className={cn(
        "print-avoid-break hidden space-y-3 border-t pt-4 print:block",
        className,
      )}
    >
      <p className="text-justify font-serif text-gray-500 text-xs leading-relaxed">
        <strong>{t.medicalDisclaimer.label}</strong> {t.medicalDisclaimer.text}
      </p>
      <p className="text-center text-gray-400 text-xs">{t.url}</p>
    </div>
  );
}
