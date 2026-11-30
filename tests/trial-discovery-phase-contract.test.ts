import { TrialRegistrySource } from "@workers/trial-matcher/registry-source";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createLogger } from "~/lib/observability/logger";

const study = {
  protocolSection: {
    identificationModule: {
      nctId: "NCT00000001",
      briefTitle: "Synthetic study",
    },
    conditionsModule: { conditions: ["Lung cancer"] },
    statusModule: { overallStatus: "RECRUITING" },
  },
};

describe("trial discovery registry contract", () => {
  const source = new TrialRegistrySource(createLogger("trial-registry-test"));
  afterEach(() => vi.unstubAllGlobals());

  it("loads a single trial by NCT through the same registry mapping used by paged discovery", async () => {
    const urls: URL[] = [];
    const fetch = vi.fn().mockImplementation(async (url: string) => {
      urls.push(new URL(url));
      return Response.json({ studies: [study], nextPageToken: "next-token" });
    });
    vi.stubGlobal("fetch", fetch);
    const trial = await source.fetchTrialByNctId("NCT00000001");
    const query = urls[0]?.searchParams;
    expect(query?.get("query.id")).toBe("NCT00000001");
    expect(query?.get("fields")).toContain("eligibilityModule");
    const page = await source.fetchPage(
      "https://clinicaltrials.gov/api/v2/studies",
      { pageToken: "second", originTag: "page two" },
    );
    expect(urls[1]?.searchParams.get("pageToken")).toBe("second");
    expect(trial).toMatchObject({
      nct_id: "NCT00000001",
      originTag: "single-assessment",
    });
    expect(page).toEqual({
      trials: [{ ...trial, originTag: "page two" }],
      nextPageToken: "next-token",
    });
  });

  it("returns no single-trial result for an empty study response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ studies: [] })),
    );
    await expect(source.fetchTrialByNctId("NCT00000002")).resolves.toBeNull();
  });
});
