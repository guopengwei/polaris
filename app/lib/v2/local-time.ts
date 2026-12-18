function clock(zone: string) {
  const format = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return (ms: number) => {
    const parts = Object.fromEntries(
      format.formatToParts(ms).map(({ type, value }) => [type, value]),
    );
    return `${parts.year?.padStart(4, "0")}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
  };
}

export function localInput(at: string, zone: string) {
  return clock(zone)(Date.parse(at));
}

// datetime-local has no offset. Try the offsets on both sides of a zone
// transition and only accept instants that round-trip to the requested minute.
export function possibleInstants(
  local: string,
  zone: string,
  original?: string,
) {
  if (!zone || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(local)) return [];
  const nominal = Date.parse(local + "Z");
  if (!Number.isFinite(nominal)) return [];
  const format = clock(zone);
  const candidates = new Set<number>();
  for (const hours of [-36, 0, 36]) {
    const sample = nominal + hours * 3600000;
    const offset = Date.parse(format(sample) + "Z") - sample;
    const instant = nominal - offset;
    if (Number.isFinite(instant) && format(instant) === local)
      candidates.add(instant);
  }
  const previous = original && Math.floor(Date.parse(original) / 60000) * 60000;
  return [...candidates]
    .sort((a, b) => a - b)
    .map((instant) =>
      original && previous === instant
        ? original
        : new Date(instant).toISOString(),
    );
}
