import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

export type WorkspaceViewMode = {
  id: string;
  label: string;
  description?: string;
};

type WorkspaceViewToggleProps = {
  value: string;
  onChange: (mode: string) => void;
  modes: WorkspaceViewMode[];
  className?: string;
  legend?: string;
};

export function WorkspaceViewToggle({
  value,
  onChange,
  modes,
  className,
  legend,
}: WorkspaceViewToggleProps) {
  const { common } = useTranslations();
  const resolvedLegend = legend ?? common.workspace.viewModeLegend;
  return (
    <fieldset
      className={cn(
        "inline-flex rounded-full border border-border/60 bg-background/80 p-1 text-xs",
        className,
      )}
    >
      <legend className="sr-only">{resolvedLegend}</legend>
      {modes.map((mode) => {
        const isActive = value === mode.id;
        return (
          <button
            key={mode.id}
            type="button"
            onClick={() => onChange(mode.id)}
            className={cn(
              "flex flex-col rounded-full px-4 py-2 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted/40",
            )}
            aria-pressed={isActive}
          >
            <span className="font-semibold text-xs">{mode.label}</span>
            {mode.description ? (
              <span className="text-[10px]">{mode.description}</span>
            ) : null}
          </button>
        );
      })}
    </fieldset>
  );
}
