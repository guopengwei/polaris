import { loadRegistryPage } from "@workers/trial-matcher/registry-cache";
import { expect, it, vi } from "vitest";
import {
  fetchRegistryPage,
  registryPageUrl,
  registryStudiesUrl,
} from "~/lib/clinical-trials-gov-client";

it("retains field projections and encodes opaque continuation tokens", () => {
  const url = new URL(
    registryPageUrl(registryStudiesUrl, {
      fields: "id,status",
      pageToken: "A+/ =",
    }),
  );
  expect(url.searchParams.get("pageToken")).toBe("A+/ =");
  expect(url.searchParams.get("fields")).toBe("id,status");
});
it("bounds retries on malformed pages and releases deadline timers", async () => {
  vi.useFakeTimers();
  try {
    const fetcher = vi.fn(async () => Response.json({ studies: "bad" }));
    await expect(
      fetchRegistryPage(registryStudiesUrl, {
        fetcher,
        attempts: 2,
        userAgent: "test",
      }),
    ).rejects.toThrow("invalid-registry-page");
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});

it("rejects invalid budgets before fetching", async () => {
  const fetcher = vi.fn();
  await expect(
    fetchRegistryPage(registryStudiesUrl, {
      fetcher,
      userAgent: "test",
      attempts: Number.NaN,
    }),
  ).rejects.toThrow("invalid-registry-attempt-budget");
  expect(fetcher).not.toHaveBeenCalled();
});
it("refetches malformed cached studies", async () => {
  const fetchPage = vi.fn(async () => ({ studies: [{ id: "fresh" }] }));
  const page = await loadRegistryPage(
    {
      read: vi.fn().mockResolvedValue({ response: '{"studies":[[]]}' }),
      write: vi.fn(),
    },
    registryStudiesUrl,
    fetchPage,
  );
  expect(page.studies).toEqual([{ id: "fresh" }]);
  expect(fetchPage).toHaveBeenCalledTimes(1);
});
