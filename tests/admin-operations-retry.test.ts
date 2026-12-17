import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  fresh: vi.fn(),
  retry: vi.fn(),
  activate: vi.fn(),
}));
vi.mock("~/middlewares/auth-guard", () => ({
  ensureFreshSession: mocks.fresh,
  requireUser: vi.fn(),
}));
vi.mock("~/lib/services/case-refresh-retry.server", () => ({
  retryFailedCaseRefreshItem: mocks.retry,
  getFailedCaseRefreshItems: vi.fn(),
}));
vi.mock("~/lib/services/case-refresh-release.server", () => ({
  activateReleaseSet: mocks.activate,
}));

import { action } from "~/routes/admin/operations";

function request() {
  return {
    request: new Request("https://example.com/admin/operations", {
      method: "POST",
      body: new URLSearchParams({
        intent: "retry-failed-item",
        itemId: "failed-item",
        expectedRevision: "7",
        reason: "Queue incident recovery",
      }),
    }),
  } as Parameters<typeof action>[0];
}
describe("Admin Operations retry authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it("requires fresh authentication before recovering a job", async () => {
    mocks.fresh.mockRejectedValue(new Response(null, { status: 401 }));
    await expect(action(request())).rejects.toMatchObject({ status: 401 });
    expect(mocks.retry).not.toHaveBeenCalled();
  });
  it("rejects a fresh non-admin session", async () => {
    mocks.fresh.mockResolvedValue({ user: { id: "patient", role: "patient" } });
    await expect(action(request())).rejects.toMatchObject({ status: 403 });
    expect(mocks.retry).not.toHaveBeenCalled();
  });
  it("passes the admin actor, expected revision and reason to the recovery service", async () => {
    mocks.fresh.mockResolvedValue({ user: { id: "admin", role: "admin" } });
    expect(await action(request())).toMatchObject({ status: 302 });
    expect(mocks.retry).toHaveBeenCalledWith({
      itemId: "failed-item",
      actorId: "admin",
      expectedRevision: 7,
      reason: "Queue incident recovery",
    });
  });
  it.each([
    ["activate-future-runs", "future_runs_only"],
    ["activate-release", "refresh_existing"],
  ])("passes the selected scope for %s", async (intent, activationScope) => {
    mocks.fresh.mockResolvedValue({ user: { id: "admin", role: "admin" } });
    const form = new URLSearchParams({
      intent,
      reason: "Qualified release",
      releaseSetId: "new-release",
      expectedActiveReleaseSetId: "old-release",
      expectedRevision: "7",
    });
    const input = {
      request: new Request("https://example.com/admin/operations", {
        method: "POST",
        body: form,
      }),
    } as Parameters<typeof action>[0];
    expect(await action(input)).toMatchObject({ status: 302 });
    expect(mocks.activate).toHaveBeenCalledWith({
      actorId: "admin",
      releaseSetId: "new-release",
      expectedActiveReleaseSetId: "old-release",
      expectedRevision: 7,
      activationScope,
      reason: "Qualified release",
    });
  });
});
