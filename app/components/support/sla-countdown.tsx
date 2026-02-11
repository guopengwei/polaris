import { useEffect, useState } from "react";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import {
  type AttentionReason,
  attentionReasonBaseConfig,
} from "~/lib/constants/attention";

export function SLACountdown({
  detectedAt,
  reason,
  className,
}: {
  detectedAt: string | Date;
  reason: AttentionReason;
  className?: string;
}) {
  const formatRelativeTime = useRelativeTimeFormatter({
    numeric: "always",
  });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000); // Update every minute
    return () => clearInterval(timer);
  }, []);

  const slaMinutes = attentionReasonBaseConfig[reason]?.slaMinutes || 60;
  const detectedTime = new Date(detectedAt).getTime();
  const deadline = detectedTime + slaMinutes * 60 * 1000;
  const isOverdue = now > deadline;

  // useRelativeTimeFormatter takes a date and returns something like "in 20 mins" or "2 hours ago"
  const formatted = formatRelativeTime(deadline);

  if (!formatted) return null;

  return (
    <span
      className={`${className} ${isOverdue ? "font-semibold text-destructive" : "text-muted-foreground"}`}
    >
      {formatted}
    </span>
  );
}
