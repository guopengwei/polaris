import { expect, it, vi } from "vitest";
import { type RehearsalState, rehearseRelease } from "../e2e/release-rehearsal";

function fixture(failure: "browser" | "operator" | "none" = "none") {
  const baseline: RehearsalState = {
    activeId: "baseline",
    previousId: null,
    revision: 5,
    mode: "case_refresh",
    scope: "future_runs_only",
    reason: "normal baseline",
  };
  let live = baseline;
  const record = vi.fn(async () => null as never);
  const ops = {
    record,
    read: async () => live,
    change: vi.fn(
      async (request: {
        targetId: string;
        expectedActiveId: string | null;
        expectedRevision: number;
        reason: string;
      }) => {
        if (
          request.expectedRevision !== live.revision ||
          request.expectedActiveId !== live.activeId
        )
          throw Error("stale");
        live = {
          ...live,
          activeId: request.targetId,
          previousId: live.activeId,
          revision: live.revision + 1,
          reason: request.reason,
        };
        if (request.targetId === "exact-target" && failure === "browser")
          throw new Error("browser acknowledgment lost");
        if (request.targetId === "exact-target" && failure === "operator")
          live = {
            ...live,
            activeId: "operator-wins",
            revision: live.revision + 1,
            reason: "operator",
          };
      },
    ),
  };
  return { baseline, ops };
}

it("uses only the exact target and restores the original pointer after a lost acknowledgment", async () => {
  const { baseline, ops } = fixture("browser");
  await expect(rehearseRelease(baseline, "exact-target", ops)).rejects.toThrow(
    "browser acknowledgment lost",
  );
  expect(ops.change.mock.calls.map(([change]) => change.targetId)).toEqual([
    "exact-target",
    "baseline",
  ]);
  expect(await ops.read()).toMatchObject({ activeId: "baseline", revision: 7 });
  await rehearseRelease(await ops.read(), "exact-target", ops);
  expect(ops.change).toHaveBeenCalledTimes(2);
});

it("does not replace a concurrent operator pointer or interrupt a broad baseline", async () => {
  const { baseline, ops } = fixture("operator");
  expect(() =>
    rehearseRelease(
      { ...baseline, scope: "refresh_existing" },
      "exact-target",
      ops,
    ),
  ).toThrow("requires");
  expect(ops.change).not.toHaveBeenCalled();
  await expect(rehearseRelease(baseline, "exact-target", ops)).rejects.toThrow(
    "recovery blocked",
  );
  expect(await ops.read()).toMatchObject({ activeId: "operator-wins" });
  expect(ops.change).toHaveBeenCalledOnce();
});
