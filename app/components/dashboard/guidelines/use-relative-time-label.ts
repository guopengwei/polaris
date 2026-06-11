import { useCallback } from "react";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";

export function useRelativeTimeLabel(fallback: string) {
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  return useCallback(
    (value: string | null | undefined) => {
      if (!value) {
        return fallback;
      }

      const formatted = formatRelativeTime(value);
      return formatted === value ? fallback : formatted;
    },
    [fallback, formatRelativeTime],
  );
}
