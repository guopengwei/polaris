import type { ComponentType } from "react";
import { Badge } from "~/components/ui/badge";
import { MetricStripItem } from "~/components/ui/metric-strip";

export function MetricCard({
  title,
  helper,
  value,
  icon: Icon,
  locale = "en-US",
  to,
}: {
  title: string;
  helper: string;
  value: number;
  icon: ComponentType<{ className?: string }>;
  locale?: string;
  to?: string;
}) {
  return (
    <MetricStripItem
      label={title}
      value={value.toLocaleString(locale)}
      icon={Icon}
      detail={helper}
      to={to}
    />
  );
}

export function StatusPill({
  label,
  value,
  locale = "en-US",
}: {
  label: string;
  value: number;
  locale?: string;
}) {
  const variant = value > 0 ? "default" : "outline";
  return (
    <Badge variant={variant} className="h-6 w-fit px-2 text-[11px]">
      {label}: {value.toLocaleString(locale)}
    </Badge>
  );
}

export function formatCurrency(
  value: number,
  currency = "USD",
  locale = "en-US",
) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value / 100);
}
