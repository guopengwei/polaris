import type { LucideIcon } from "lucide-react";
import { MetricStripItem } from "~/components/ui/metric-strip";
import { cn } from "~/lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: {
    value: number;
    label: string;
    direction: "up" | "down" | "neutral";
  };
  description?: string;
  className?: string;
  onClick?: () => void;
}

export function MetricCard({
  title,
  value,
  icon,
  trend,
  description,
  className,
  onClick,
}: MetricCardProps) {
  const trendDetail = trend ? (
    <>
      <span
        className={cn(
          "font-medium",
          trend.direction === "up" && "text-success",
          trend.direction === "down" && "text-destructive",
        )}
      >
        {trend.direction === "up" ? "↑" : null}
        {trend.direction === "down" ? "↓" : null}
        {trend.direction === "neutral" ? "→" : null} {trend.value}%
      </span>{" "}
      {trend.label}
    </>
  ) : (
    description
  );

  return (
    <MetricStripItem
      label={title}
      value={value}
      icon={icon}
      detail={trendDetail}
      onClick={onClick}
      className={className}
    />
  );
}
