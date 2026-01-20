import { WorkspaceViewToggle } from "~/components/patient/workspace/workspace-view-toggle";
import { useTranslations } from "~/lib/i18n/context";

export type ReportViewMode = "simple" | "clinical";

export function ReportViewModeToggle({
  value,
  onChange,
  className,
}: {
  value: ReportViewMode;
  onChange: (mode: ReportViewMode) => void;
  className?: string;
}) {
  const t = useTranslations().common.reportViewMode;

  return (
    <WorkspaceViewToggle
      value={value}
      onChange={(mode) => onChange(mode as ReportViewMode)}
      legend={t.legend}
      className={className}
      modes={[
        {
          id: "simple",
          label: t.modes.simple.label,
          description: t.modes.simple.description,
        },
        {
          id: "clinical",
          label: t.modes.clinical.label,
          description: t.modes.clinical.description,
        },
      ]}
    />
  );
}
