import { useEffect, useState } from "react";

export function useTaskTimeZone(): string {
  const [timeZone, setTimeZone] = useState("");
  useEffect(() => {
    setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "");
  }, []);
  return timeZone;
}
