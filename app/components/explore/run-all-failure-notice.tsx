import { CircleAlertIcon } from "lucide-react";

import { CardContent } from "~/components/ui/card";

export function RunAllFailureNotice({ message }: { message: string | null }) {
  if (!message) return null;

  return (
    <CardContent className="pb-3">
      <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-destructive">
        <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p className="text-sm leading-relaxed">{message}</p>
      </div>
    </CardContent>
  );
}
