import { CircleAlertIcon, InfoIcon } from "lucide-react";

import { CardContent } from "~/components/ui/card";

export type RunAllNotice = {
  level: "info" | "error";
  message: string;
};

export function RunAllFailureNotice({
  notice,
}: {
  notice: RunAllNotice | null;
}) {
  if (!notice) return null;

  const informational = notice.level === "info";
  const Icon = informational ? InfoIcon : CircleAlertIcon;

  return (
    <CardContent className="pb-3">
      <div
        role={informational ? "status" : "alert"}
        className={
          informational
            ? "flex items-start gap-3 rounded-lg border border-info/40 bg-info/5 p-3 text-info-foreground"
            : "flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-destructive"
        }
      >
        <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p className="text-sm leading-relaxed">{notice.message}</p>
      </div>
    </CardContent>
  );
}
