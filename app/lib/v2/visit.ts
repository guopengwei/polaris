import type { PlanEntry } from "./commands";

type Row = { id: string; entry: PlanEntry; recorded: number };

export function currentEntries<T extends Row>(plan: T[]) {
  const old = new Set(
    plan.flatMap(({ entry }) =>
      "replaces" in entry && entry.replaces ? [entry.replaces] : [],
    ),
  );
  return plan.filter(
    ({ id, entry }) => !old.has(id) && !("retired" in entry && entry.retired),
  );
}

// Older fixtures could store a number padded with punctuation. Keep the
// original in history, but never turn a partial number into a call link.
export function contactNumber(phone: string) {
  const number = phone.replace(/[ ()-]/g, "");
  return /^\+?[0-9][0-9 ()-]{2,30}$/.test(phone) &&
    /^\+?[0-9]{3,31}$/.test(number)
    ? number
    : null;
}

const preparationWindow = 48 * 3600000;

// Base both screens on the same server instant and the same revision set.
export function visitSchedule(plan: Row[], now: number) {
  const rows = currentEntries(plan);
  const visits = rows
    .flatMap(({ id, entry }) =>
      entry.kind === "visit"
        ? [{ id, ...entry, instant: Date.parse(entry.at) }]
        : [],
    )
    .sort((a, b) => a.instant - b.instant);
  const visit = visits.find((item) => item.instant > now);
  return { rows, visits, visit };
}

// Ask the server for fresh authorized data at each change of state, even
// when a healthy socket is idle.
export function visitRefreshDelay(instant: number | undefined, now: number) {
  if (instant === undefined || instant <= now) return;
  const remaining = instant - now;
  return remaining > preparationWindow
    ? remaining - preparationWindow
    : remaining;
}

// Derive a private preview from the current authorized rows on every read.
// A reschedule changes the visit identity instead of reusing the old draft.
export function visitBrief(
  plan: Row[],
  now: number,
  notes: {
    id: string;
    text: string;
    recorded: number;
    reply?: string | null;
    repliedBy?: string | null;
    repliedAt?: number | null;
  }[] = [],
) {
  const { rows, visits, visit } = visitSchedule(plan, now);
  if (!visit) return null;
  const previous = visits.filter((item) => item.instant <= now).at(-1);
  const questions = rows.flatMap(({ id, entry }) =>
    entry.kind === "question" && !entry.asked ? [{ id, text: entry.text }] : [],
  );
  const since = previous?.instant ?? 0;
  const checkins = notes.flatMap(({ id, text, recorded }) =>
    recorded * 1000 > since ? [{ id, text }] : [],
  );
  // A response can arrive after the visit even if the original report
  // predates it. Keep only a link to the patient's reviewed reply.
  const replies = notes
    .flatMap(({ id, reply, repliedBy, repliedAt }) =>
      reply && repliedBy && repliedAt != null && repliedAt * 1000 > since
        ? [{ id, repliedBy, repliedAt }]
        : [],
    )
    .sort((a, b) => b.repliedAt - a.repliedAt);
  const changes = rows.flatMap(({ id, entry, recorded }) =>
    (entry.kind === "goal" ||
      entry.kind === "context" ||
      entry.kind === "directive" ||
      entry.kind === "dose") &&
    recorded * 1000 > since
      ? [{ id, ...entry }]
      : [],
  );
  return {
    visit,
    questions,
    checkins,
    replies,
    changes,
    within48Hours: visit.instant - now <= preparationWindow,
  };
}

export const phases = [
  "diagnosis",
  "active",
  "surveillance",
  "chronic",
  "recurrent",
] as const;
