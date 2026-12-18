import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from "@testing-library/react";
import * as router from "react-router";
import { expect, it, vi } from "vitest";
import { useCareRefresh } from "~/hooks/use-care-refresh";
import { visitBrief, visitRefreshDelay } from "~/lib/v2/visit";
import { Language } from "~/v2/language";
import { VisitPreview } from "~/v2/plan";
import { VisitCalendar } from "~/v2/visit-calendar";

const now = Date.parse("2026-11-01T08:00:00Z");
function row(id: string, at: string, replaces?: string) {
  return {
    id,
    recorded: 1,
    entry: {
      kind: "visit" as const,
      at,
      zone: "America/Los_Angeles",
      text: id,
      replaces,
    },
  };
}
const plan = [
  row("Later", "2026-11-01T09:15:00Z"),
  row("Earlier", "2026-11-01T08:15:00Z", "Obsolete"),
  row("Obsolete", "2026-11-01T08:10:00Z"),
  row("October", "2026-11-01T06:10:00Z"),
];

it("opens on the same next visit as Today and distinguishes repeated times in the recorded zone", () => {
  const { rerender } = render(<VisitCalendar plan={plan} now={now} />);
  const calendar = within(
    screen.getByRole("region", { name: /Visit calendar/ }),
  );
  const links = calendar.getAllByRole("link");
  expect(links.map((link) => link.getAttribute("href"))).toEqual([
    "#entry-Earlier",
    "#entry-Later",
  ]);
  expect(links[0]?.textContent).toContain("GMT-7");
  expect(links[1]?.textContent).toContain("GMT-8");
  expect(links[0]?.textContent).toContain("Next visit");
  expect(visitBrief(plan, now)?.visit.id).toBe("Earlier");
  fireEvent.change(calendar.getByRole("combobox"), {
    target: { value: "2026-10" },
  });
  expect(calendar.getByRole("link").textContent).toContain("Past");
  expect(calendar.getByRole("link").textContent).toContain("October");
  const revised = [row("Moved", "2026-12-01T11:00:00Z", "October"), ...plan];
  rerender(<VisitCalendar plan={revised} now={now} />);
  expect(calendar.queryByText("October")).toBeNull();
  expect(calendar.getAllByRole("link")).toHaveLength(2);
  rerender(
    <VisitCalendar plan={revised} now={Date.parse("2027-01-01T00:00:00Z")} />,
  );
  expect(calendar.getByRole("link").textContent).toContain("Moved");
  rerender(<VisitCalendar plan={[]} now={now} />);
  expect(screen.queryByRole("region")).toBeNull();
});

it("prepares replies by review time even for earlier check-ins and resets the window on reschedule", () => {
  const prior = Date.parse("2026-11-01T06:10:00Z") / 1000;
  const older = {
    id: "older",
    recorded: prior - 1200,
    text: "Old check-in",
    reply: "Reviewed",
    repliedBy: "Kai",
    repliedAt: prior + 60,
  };
  const notes = [
    older,
    { ...older, id: "earliest", repliedAt: prior - 60 },
    {
      ...older,
      id: "latest",
      recorded: prior + 100,
      text: "Later",
      repliedBy: "Nora",
      repliedAt: prior + 300,
    },
    { ...older, id: "missing", reply: null, repliedBy: null, repliedAt: null },
  ];
  const brief = visitBrief(plan, now, notes);
  if (!brief) throw new Error("Expected next visit");
  expect(brief.checkins.map((row) => row.id)).toEqual(["latest"]);
  expect(brief.replies).toEqual([
    { id: "latest", repliedBy: "Nora", repliedAt: prior + 300 },
    { id: "older", repliedBy: "Kai", repliedAt: prior + 60 },
  ]);
  const show = (lang: "en" | "zh" | "ar") => (
    <Language.Provider value={lang}>
      <VisitPreview brief={brief} root="/cases/mei" sources={[]} />
    </Language.Provider>
  );
  const { rerender } = render(show("en"));
  fireEvent.click(screen.getByText("Prepare for this visit"));
  for (const [lang, label] of [
    ["en", "Reviewed replies"],
    ["zh", "已审核的回复"],
    ["ar", "الردود المراجعة"],
  ] as const) {
    rerender(show(lang));
    expect(screen.getByText(label)).toBeTruthy();
    const link = screen.getByRole("link", { name: /Kai/ });
    expect(link.getAttribute("href")).toBe("#checkin-older");
    expect(link.querySelector("time")?.dateTime).toBe(
      "2026-11-01T06:11:00.000Z",
    );
    expect(screen.queryByText("Old check-in")).toBeNull();
  }
  expect(
    visitBrief(
      [row("Moved", "2026-11-01T06:12:00Z", "October"), ...plan],
      now,
      notes,
    )?.replies.map((row) => row.id),
  ).toEqual(["latest"]);
});

it("distinguishes same-name dose reports and preserves treatment detail in private visit preparation", () => {
  const recorded = now / 1000;
  const dose = {
    kind: "dose",
    text: "Sample",
    quantity: "1.25",
    unit: "ml",
    asNeeded: true,
    at: "2026-11-01T07:30:00Z",
    zone: "America/Los_Angeles",
  } as const;
  const brief = visitBrief(
    [
      ...plan,
      {
        id: "correct",
        recorded,
        entry: { ...dose, replaces: "old", quantity: "1.00" },
      },
      { id: "old", recorded, entry: dose },
      {
        id: "scheduled",
        recorded,
        entry: { ...dose, asNeeded: false, quantity: "1.50", unit: "mL" },
      },
      {
        id: "treatment",
        recorded,
        entry: {
          kind: "context",
          text: "Sample treatment",
          intent: "Reported intent",
          phase: "active",
          date: "2026-10-31",
          palliative: true,
          regimen: "Example",
          cycle: 2,
        },
      },
    ],
    now,
  );
  if (!brief) throw new Error("Expected planned visit");
  render(<VisitPreview brief={brief} root="/cases/mei" sources={[]} />);
  fireEvent.click(screen.getByText("Prepare for this visit"));
  const rows = screen.getAllByRole("listitem");
  expect(rows.map((r) => r.querySelector("a")?.getAttribute("href"))).toEqual([
    "/cases/mei/plan#entry-correct",
    "/cases/mei/plan#entry-scheduled",
    "/cases/mei/plan#entry-treatment",
  ]);
  expect(rows[0]?.textContent).toMatch(
    /1.00 ml.*As needed.*America\/Los_Angeles/,
  );
  expect(rows[0]?.querySelector("time")?.dateTime).toBe(dose.at);
  expect(rows[1]?.textContent).toMatch(/1.50 mL.*Scheduled/);
  expect(rows[2]?.textContent).toMatch(
    /2026-10-31.*Active treatment.*Reported intent.*Example.*Cycle 2.*palliative support/,
  );
  expect(screen.queryByText("1.25 ml")).toBeNull();
});

it("refreshes when preparation opens and rolls forward at the visit instant without overflowing a browser timer", () => {
  const hour = 3600000;
  expect(visitRefreshDelay(now + 50 * hour, now)).toBe(2 * hour);
  expect(visitRefreshDelay(now + 48 * hour, now)).toBe(48 * hour);
  expect(visitRefreshDelay(now + 365 * 24 * hour, now)).toBe(363 * 24 * hour);
  expect(visitRefreshDelay(undefined, now)).toBeUndefined();
  expect(visitBrief(plan, now + 15 * 60000)?.visit.id).toBe("Later");
});

it("cancels an obsolete refresh on reschedule and clears the timer on unmount", async () => {
  const revalidate = vi.fn(async () => {});
  vi.spyOn(router, "useRevalidator").mockReturnValue({
    state: "idle",
    revalidate,
  });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const advance = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  try {
    const { rerender, unmount } = renderHook(
      (delay: number) => useCareRefresh(undefined, false, delay),
      { initialProps: 100 },
    );
    rerender(500);
    await advance(100);
    expect(revalidate).not.toHaveBeenCalled();
    await advance(400);
    expect(revalidate).toHaveBeenCalledOnce();
    const distant = 2 ** 32 + 500;
    rerender(distant);
    await advance(distant - 1);
    expect(revalidate).toHaveBeenCalledOnce();
    await advance(1);
    expect(revalidate).toHaveBeenCalledTimes(2);
    rerender(300);
    unmount();
    await advance(500);
    expect(revalidate).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
    vi.restoreAllMocks();
  }
});
