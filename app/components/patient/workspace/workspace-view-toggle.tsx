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
};

export function WorkspaceViewToggle({
  value,
  onChange,
  modes,
  className,
}: WorkspaceViewToggleProps) {
  const { common } = useTranslations();
  return (
    <fieldset
      className={cn(
        "inline-flex rounded-full border border-border/60 bg-background/80 p-1 text-xs",
        className,
      )}
    >
      <legend className="sr-only">{common.workspace.viewModeLegend}</legend>
      {modes.map((mode) => {
        const isActive = value === mode.id;
        return (
          <button
            key={mode.id}
            type="button"
            onClick={() => onChange(mode.id)}
            className={cn(
              "flex flex-col rounded-full px-4 py-2 text-left transition",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted/40",
            )}
            aria-pressed={isActive}
          >
            <span className="font-semibold text-xs uppercase tracking-[0.24em]">
              {mode.label}
            </span>
            {mode.description ? (
              <span className="text-[10px]">{mode.description}</span>
            ) : null}
          </button>
        );
      })}
    </fieldset>
  );
}
