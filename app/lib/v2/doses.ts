import type { PlanEntry } from "./commands";

function name(text: string) {
  return text.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
}

// Compare active records by instant, including entries logged in other zones.
// This is a check for duplicate reports, not a dosing interval.
export function similarDoses(
  current: { id: string; entry: PlanEntry }[],
  candidate: { text: string; at: string; replaces?: string },
) {
  const label = name(candidate.text);
  const at = Date.parse(candidate.at);
  return current.flatMap(({ id, entry }) =>
    entry.kind === "dose" &&
    id !== candidate.replaces &&
    Math.abs(Date.parse(entry.at) - at) < 3600000 &&
    name(entry.text) === label
      ? [{ id, entry }]
      : [],
  );
}
