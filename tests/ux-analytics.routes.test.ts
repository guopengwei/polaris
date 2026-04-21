import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/services/ux-analytics.server", () => ({
  recordUxEvent: vi.fn(),
  recordUxFeedback: vi.fn(),
}));

vi.mock("~/lib/utils/rate-limit.server", async () => {
  const actual = await vi.importActual<
    typeof import("~/lib/utils/rate-limit.server")
  >("~/lib/utils/rate-limit.server");

  return {
    ...actual,
    requireRateLimit: vi.fn(),
  };
});

import {
  recordUxEvent,
  recordUxFeedback,
} from "~/lib/services/ux-analytics.server";
import { requireRateLimit } from "~/lib/utils/rate-limit.server";
import { requireUser } from "~/middlewares/auth-guard";
import { action as uxEventsAction } from "~/routes/api/ux.events";
import { action as uxFeedbackAction } from "~/routes/api/ux.feedback";

describe("UX analytics routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "user-1", role: "patient" },
    } as never);
    vi.mocked(requireRateLimit).mockImplementation(async () => {});
    vi.mocked(recordUxEvent).mockResolvedValue(undefined);
    vi.mocked(recordUxFeedback).mockResolvedValue(undefined);
  });

  describe("/api/ux.events", () => {
    it("rejects invalid JSON", async () => {
      const request = new Request("https://polaris.test/api/ux.events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      });

      const result = await uxEventsAction({ request } as never);
      const status = (result as { init?: ResponseInit }).init?.status;
      const payload = (result as { data: { error: string } }).data;

      expect(status).toBe(400);
      expect(payload).toEqual({ error: "Invalid JSON body" });
    });

    it("records redacted events", async () => {
      const request = new Request("https://polaris.test/api/ux.events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ event: "explore_opened", ts: 123 }),
      });

      const result = await uxEventsAction({ request } as never);
      const payload = (result as { data: { ok: boolean } }).data;
      const [args] = vi.mocked(recordUxEvent).mock.calls[0] ?? [];

      expect(payload).toEqual({ ok: true });
      expect(recordUxEvent).toHaveBeenCalledTimes(1);
      expect(args).toEqual(
        expect.objectContaining({
          event: "explore_opened",
          occurredAt: expect.any(Date),
        }),
      );
      expect(args).not.toHaveProperty("actorId");
      expect(args).not.toHaveProperty("referer");
      expect(args).not.toHaveProperty("userAgent");
    });

    it("propagates rate limit responses", async () => {
      vi.mocked(requireRateLimit).mockImplementationOnce(async () => {
        throw new Response("Too many", { status: 429 });
      });

      const request = new Request("https://polaris.test/api/ux.events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ event: "explore_opened" }),
      });

      await expect(uxEventsAction({ request } as never)).rejects.toMatchObject({
        status: 429,
      });
    });
  });

  describe("/api/ux.feedback", () => {
    it("rejects invalid payloads", async () => {
      const request = new Request("https://polaris.test/api/ux.feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ page: "dashboard_overview" }),
      });

      const result = await uxFeedbackAction({ request } as never);
      const status = (result as { init?: ResponseInit }).init?.status;
      const payload = (result as { data: { error: string } }).data;

      expect(status).toBe(400);
      expect(payload).toEqual({ error: "Invalid request" });
    });

    it("records redacted feedback", async () => {
      const request = new Request("https://polaris.test/api/ux.feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          page: "dashboard_overview",
          helpful: true,
          reason: "too_confusing",
          ts: 456,
        }),
      });

      const result = await uxFeedbackAction({ request } as never);
      const payload = (result as { data: { ok: boolean } }).data;
      const [args] = vi.mocked(recordUxFeedback).mock.calls[0] ?? [];

      expect(payload).toEqual({ ok: true });
      expect(recordUxFeedback).toHaveBeenCalledTimes(1);
      expect(args).toEqual(
        expect.objectContaining({
          page: "dashboard_overview",
          helpful: true,
          reason: "too_confusing",
          occurredAt: expect.any(Date),
        }),
      );
      expect(args).not.toHaveProperty("actorId");
      expect(args).not.toHaveProperty("referer");
      expect(args).not.toHaveProperty("userAgent");
    });

    it("propagates rate limit responses", async () => {
      vi.mocked(requireRateLimit).mockImplementationOnce(async () => {
        throw new Response("Too many", { status: 429 });
      });

      const request = new Request("https://polaris.test/api/ux.feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          page: "dashboard_overview",
          helpful: true,
        }),
      });

      await expect(
        uxFeedbackAction({ request } as never),
      ).rejects.toMatchObject({
        status: 429,
      });
    });
  });
});
