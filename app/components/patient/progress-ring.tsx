import { cn } from "~/lib/utils";

type ProgressRingProps = {
  value: number; // 0 - 100
  label: string;
  size?: number;
  tone?: "primary" | "emerald" | "amber" | "sky";
  caption?: string;
  className?: string;
};

const toneMap: Record<
  NonNullable<ProgressRingProps["tone"]>,
  { track: string; indicator: string }
> = {
  primary: {
    track: "stroke-primary/20",
    indicator: "stroke-primary",
  },
  emerald: {
    track: "stroke-emerald-200/40 dark:stroke-emerald-900/60",
    indicator: "stroke-emerald-500",
  },
  amber: {
    track: "stroke-amber-200/50 dark:stroke-amber-900/60",
    indicator: "stroke-amber-500",
  },
  sky: {
    track: "stroke-sky-200/40 dark:stroke-sky-900/60",
    indicator: "stroke-sky-500",
  },
};

export function ProgressRing({
  value,
  label,
  caption,
  size = 120,
  tone = "primary",
  className,
}: ProgressRingProps) {
  const normalized = Math.min(100, Math.max(0, Math.round(value)));
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (normalized / 100) * circumference;
  const toneStyles = toneMap[tone];

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 text-center",
        className,
      )}
    >
      <svg
        width={size}
        height={size}
        className="overflow-visible"
        aria-hidden="true"
        focusable="false"
      >
        <circle
          className={cn("fill-none", toneStyles.track)}
          strokeWidth={strokeWidth}
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        <circle
          className={cn(
            "fill-none transition-[stroke-dashoffset] duration-500 ease-out",
            toneStyles.indicator,
          )}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        <text
          x="50%"
          y="50%"
          dy="0.3em"
          textAnchor="middle"
          className="fill-foreground font-semibold text-2xl"
        >
          {normalized}%
        </text>
      </svg>
      <div className="space-y-1">
        <p className="font-semibold text-foreground text-sm">{label}</p>
        {caption ? (
          <p className="text-muted-foreground text-xs">{caption}</p>
        ) : null}
      </div>
    </div>
  );
}
