const LOCAL_MINUTE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const LOCAL_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/;
const OFFSET_TIME =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?)(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;
const HOUR = 3_600_000;

function dateInUtc(local: string): Date | null {
  if (!LOCAL_TIME.test(local)) return null;
  const [minuteOrSecond, fraction] = local.split(".");
  if (!minuteOrSecond) return null;
  const expected =
    (minuteOrSecond.length === 16 ? `${minuteOrSecond}:00` : minuteOrSecond) +
    `.${(fraction ?? "").padEnd(3, "0")}Z`;
  const value = new Date(expected);
  return Number.isFinite(value.getTime()) && value.toISOString() === expected
    ? value
    : null;
}

function makeFormatter(timeZone: string): Intl.DateTimeFormat | null {
  if (!timeZone || timeZone.length > 100) return null;
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    return null;
  }
}

function wallMinute(formatter: Intl.DateTimeFormat, value: Date): string {
  const parts = Object.fromEntries(
    formatter.formatToParts(value).map(({ type, value }) => [type, value]),
  );
  const { year, month, day, hour, minute } = parts;
  if (!year || !month || !day || !hour || !minute) return "";
  return `${year.padStart(4, "0")}-${month}-${day}T${hour}:${minute}`;
}

/** A calendar date has no instant. Reject nonexistent and ambiguous wall minutes. */
export function parseTaskDueDate(
  value: string,
  timeZone?: string,
): Date | null {
  const withOffset = OFFSET_TIME.exec(value)?.[1];
  if (withOffset) {
    const date = new Date(value);
    return dateInUtc(withOffset) && Number.isFinite(date.getTime())
      ? date
      : null;
  }
  if (!LOCAL_MINUTE.test(value) || !timeZone) return null;
  const wall = dateInUtc(value);
  const formatter = makeFormatter(timeZone);
  if (!wall || !formatter) return null;
  const base = wall.getTime();
  // Sample offsets on both sides of nearby IANA transitions, then round-trip
  // each possible instant through the selected zone (also handles 30m changes).
  const candidates = new Set<number>();
  for (const hours of [-36, -12, 0, 12, 36]) {
    const sample = new Date(base + hours * HOUR);
    const projected = dateInUtc(wallMinute(formatter, sample));
    if (!projected) continue;
    const instant = base - (projected.getTime() - sample.getTime());
    if (wallMinute(formatter, new Date(instant)) === value)
      candidates.add(instant);
  }
  const candidate = candidates.values().next();
  return candidates.size === 1 && !candidate.done
    ? new Date(candidate.value)
    : null;
}

export function formatTaskDueDateInput(
  value: string | null,
  timeZone: string,
): string {
  const formatter = makeFormatter(timeZone);
  const instant = value ? parseTaskDueDate(value) : null;
  return formatter && instant ? wallMinute(formatter, instant) : "";
}

export function readSupportTaskDueDatePatch(
  formData: FormData,
  now = Date.now(),
): { ok: true; value: Date | null | undefined } | { ok: false } {
  const actions = formData.getAll("dueDateAction");
  const dates = formData.getAll("dueDate");
  const zones = formData.getAll("dueDateZone");
  if (actions.length > 1 || dates.length > 1 || zones.length > 1)
    return { ok: false };
  if (actions[0] === "clear") return { ok: true, value: null };
  if (actions.length === 0 && dates.length === 0)
    return { ok: true, value: undefined };
  if (
    actions[0] !== "set" ||
    typeof dates[0] !== "string" ||
    (zones.length && typeof zones[0] !== "string")
  )
    return { ok: false };
  const instant = parseTaskDueDate(dates[0], zones[0] as string | undefined);
  return instant && instant.getTime() > now
    ? { ok: true, value: instant }
    : { ok: false };
}
