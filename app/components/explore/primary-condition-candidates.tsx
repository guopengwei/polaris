import { useTranslations } from "~/lib/i18n/context";
export function PrimaryConditionCandidates({
  candidates,
}: {
  candidates: Array<{ label: string }>;
}) {
  const translations = useTranslations();
  return (
    <fieldset
      className="space-y-3"
      aria-describedby="primary-condition-tie-description"
    >
      <legend className="font-medium text-sm">
        {translations.dashboard.caregiver.proxy.primaryDiagnosisLabel}
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {candidates.map((candidate, index) => {
          const inputId = `primary-condition-${index}`;
          return (
            <label
              key={candidate.label}
              htmlFor={inputId}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-border bg-background px-3 py-2 text-sm transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 hover:border-primary/50 hover:bg-accent/40 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
            >
              <input
                id={inputId}
                type="radio"
                name="primaryConditionLabel"
                value={candidate.label}
                required
                className="size-4 shrink-0 accent-primary"
              />
              <span className="leading-relaxed">{candidate.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
