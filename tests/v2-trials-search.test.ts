// @vitest-environment node
import { expect, it, vi } from "vitest";
import { mutate } from "~/lib/v2/care.server";
import {
  compareTrialEligibility,
  readTrialSearches,
  searchClinicalTrials,
} from "~/lib/v2/trials-search.server";
import { google, insightCase } from "./mocks/insight-case";

const study = {
  protocolSection: {
    identificationModule: { nctId: "NCT12345678", briefTitle: "Sample trial" },
    statusModule: { overallStatus: "RECRUITING" },
    eligibilityModule: {
      eligibilityCriteria:
        "Inclusion Criteria:\nHER2: Positive (3+)\nExclusion Criteria:\nPrevious surgery",
    },
  },
};
it("discloses reviewed terms once, validates direction and hides old results", async () => {
  const { ctx, selection, document } = await insightCase();
  const fetcher = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    expect(String(url)).toContain("query.cond=Breast+Cancer");
    expect(String(url)).not.toContain("mei");
    expect(init?.redirect).toBe("error");
    return Response.json({ studies: [study], nextPageToken: "more" });
  });
  const search = {
    key: "lookup",
    snapshot: selection.snapshot,
    condition: "breast",
    markers: [],
    location: "",
    recruiting: true,
    consent: true,
  };
  await expect(
    searchClinicalTrials(ctx, { ...search, condition: "mei" }, fetcher),
  ).rejects.toMatchObject({ status: 400 });
  const { id } = await searchClinicalTrials(ctx, search, fetcher);
  await searchClinicalTrials(ctx, search, fetcher);
  expect(fetcher).toHaveBeenCalledTimes(1);
  const input = {
    ...selection,
    nct: "NCT12345678",
    prior: null,
    consent: true,
  };
  const point = {
    criterion: "HER2: Positive (3+)",
    direction: "inclusion",
    source: 0,
    quote: "HER2: Positive (3+)",
    offset: 0,
    status: "aligned",
    summary: "The same finding appears in both texts.",
    question: "How does the study define this finding?",
  };
  await expect(
    compareTrialEligibility(
      ctx,
      id,
      input,
      google({ points: [{ ...point, direction: "exclusion" }] }),
    ),
  ).rejects.toMatchObject({ status: 502 });
  await compareTrialEligibility(ctx, id, input, google({ points: [point] }));
  const read = () => readTrialSearches(ctx, id);
  expect(JSON.stringify(await read())).toContain(point.question);
  await mutate(ctx.db, ctx.actor, "mei", "withdraw", {
    kind: "withdraw",
    document,
    revision: 2,
  });
  expect(JSON.stringify(await read())).not.toMatch(
    /HER2|Sample trial|same finding/,
  );
});

it("saves empty snapshot-free searches and rejects invalid or oversized studies without retry", async () => {
  const { fixture } = await import("./mocks/care-space");
  const { db, mei } = await fixture();
  const ctx = { db, actor: mei, caseId: "mei" };
  const data = {
    key: "test",
    snapshot: null,
    condition: "lung",
    markers: [],
    location: "",
    recruiting: false,
    consent: true,
  };
  const large = Array.from({ length: 12 }, (_, i) => ({
    protocolSection: {
      ...study.protocolSection,
      identificationModule: {
        nctId: "NCT123456" + (10 + i),
        briefTitle: "Trial",
      },
      eligibilityModule: { eligibilityCriteria: "病".repeat(20000) },
    },
  }));
  for (const studies of [[study, study], [{}], large]) {
    const transport = vi.fn(async () => Response.json({ studies }));
    await expect(
      searchClinicalTrials(ctx, data, transport),
    ).rejects.toMatchObject({ status: 502 });
    expect(transport).toHaveBeenCalledTimes(1);
  }
  const { id } = await searchClinicalTrials(ctx, data, async () =>
    Response.json({ studies: [] }),
  );
  expect((await readTrialSearches(ctx, id)).current?.studies).toEqual([]);
});

it("preserves different study writes, rejects a concurrent replacement and pins actual criteria", async () => {
  const { ctx, selection, sqlite } = await insightCase();
  const study2 = structuredClone(study);
  study2.protocolSection.identificationModule.nctId = "NCT12345679";
  const { id } = await searchClinicalTrials(
    ctx,
    {
      key: "studies",
      snapshot: selection.snapshot,
      condition: "lung",
      markers: [],
      location: "",
      recruiting: true,
      consent: true,
    },
    async () => Response.json({ studies: [study, study2] }),
  );
  const result = {
    points: [
      {
        criterion: "Previous surgery",
        direction: "exclusion",
        quote: "",
        offset: 0,
        source: -1,
        status: "unclear",
        summary: "Information is missing.",
        question: "What records would help?",
      },
    ],
  };
  const compare = (
    nct: string,
    key: string,
    before?: () => Promise<unknown>,
    prior: string | null = null,
  ) =>
    compareTrialEligibility(
      ctx,
      id,
      { ...selection, nct, key, prior, consent: true },
      google(result, before),
    );
  const one = "NCT12345678";
  const two = "NCT12345679";
  await compare(one, "outer", () => compare(two, "inner"));
  const studies = (await readTrialSearches(ctx, id)).current?.studies;
  expect(studies?.filter((s) => s.assessment)).toHaveLength(2);
  const prior = studies?.[0]?.assessment?.version;
  await expect(
    compare(one, "race", () => compare(one, "win", undefined, prior), prior),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    compare(
      two,
      "tampered",
      async () =>
        sqlite.run(
          "UPDATE clinical_trial_searches SET studies=json_set(studies,'$[1].criteria','Replacement')",
        ),
      studies?.[1]?.assessment?.version,
    ),
  ).rejects.toMatchObject({ status: 409 });
});

it("reports throttling without another disclosure and gates unapproved or stale searches", async () => {
  const { ctx, snapshot, lin } = await insightCase();
  const terms = {
    key: "test",
    snapshot,
    condition: "lung",
    markers: [],
    location: "",
    recruiting: true,
    consent: true,
  };
  const send = vi.fn(async () => new Response(null, { status: 429 }));
  await expect(
    searchClinicalTrials(ctx, { ...terms, consent: false }, send),
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    searchClinicalTrials(ctx, { ...terms, snapshot: null }, send),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    searchClinicalTrials({ ...ctx, actor: lin }, terms, send),
  ).rejects.toMatchObject({ status: 404 });
  expect(send).not.toHaveBeenCalled();
  await expect(searchClinicalTrials(ctx, terms, send)).rejects.toMatchObject({
    status: 429,
  });
  expect(send).toHaveBeenCalledTimes(1);
});
