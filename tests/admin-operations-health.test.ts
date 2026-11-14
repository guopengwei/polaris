import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
  all: vi.fn(),
  activation: vi.fn(),
}));
vi.mock("~/lib/database/db.server", () => ({
  db: {
    select: mocks.select,
    all: mocks.all,
    query: { releaseActivations: { findFirst: mocks.activation } },
  },
}));
vi.mock("@workers/shared/bindings", () => ({ getRuntimeEnv: () => ({}) }));

import { getAdminOperationsHealth } from "~/lib/services/admin-operations-health.server";

// Exercise the service with durable counts, including all-time failure history.
function counts(
  values: (number | Error)[],
  currentFailures = 0,
  missingProvenance = 0,
) {
  const responses = [
    ...values.map((value) => (value instanceof Error ? value : [{ value }])),
    [],
    [{ value: currentFailures }],
    [{ value: missingProvenance }],
  ];
  mocks.select.mockImplementation(() => ({
    from: () => ({
      where: () => {
        const response = responses.shift();
        return response instanceof Error
          ? Promise.reject(response)
          : Promise.resolve(response);
      },
    }),
  }));
}
describe("operations health", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.activation.mockResolvedValue({
      activeReleaseSetId: "current",
      revision: 7,
    });
    mocks.all.mockResolvedValue([{ value: 0 }]);
  });
  it("does not report historical failures or normal running work as an incident", async () => {
    counts([2, 289, 0, 0, 0, 0, 1, 1, 0, 2]);
    expect(await getAdminOperationsHealth()).toMatchObject({
      status: "healthy",
      failedJobs: 289,
    });
  });
  it("reports pending dead letters as actionable backlog", async () => {
    counts([0, 289, 0, 0, 0, 4, 0, 0, 0, 0]);
    expect(await getAdminOperationsHealth()).toMatchObject({
      status: "warning",
    });
  });
  it("reports current release failures as critical", async () => {
    counts([0, 289, 0, 0, 0, 0, 0, 0, 0, 0], 1);
    expect(await getAdminOperationsHealth()).toMatchObject({
      status: "critical",
    });
  });
  it("reports broken provenance as critical", async () => {
    counts([0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 0, 1);
    expect(await getAdminOperationsHealth()).toMatchObject({
      status: "critical",
    });
  });
  it("does not hide unavailable dispatch evidence", async () => {
    counts([0, 0, new Error("database unavailable"), 0, 0, 0, 0, 0, 0, 0]);
    expect(await getAdminOperationsHealth()).toMatchObject({
      status: "unavailable",
      pendingDispatches: null,
    });
  });
  it("preserves unavailable invariant counts instead of failing the page", async () => {
    counts([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    mocks.all.mockRejectedValue(new Error("database unavailable"));
    expect(await getAdminOperationsHealth()).toMatchObject({
      status: "unavailable",
      invariants: { canonicalDivergence: null },
    });
  });
  it("keeps a known incident visible when another metric is unavailable", async () => {
    counts([0, 0, new Error("database unavailable"), 0, 0, 0, 0, 0, 0, 0], 1);
    expect(await getAdminOperationsHealth()).toMatchObject({
      status: "critical",
    });
  });
  it("treats overdue dispatches as a warning", async () => {
    counts([1, 0, 1, 0, 0, 0, 0, 0, 0, 0]);
    expect(await getAdminOperationsHealth()).toMatchObject({
      status: "warning",
      pendingDispatches: 1,
    });
  });
});
