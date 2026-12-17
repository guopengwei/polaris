import { describe, expect, it, vi } from "vitest";

import {
  parseClinicalTrialsGovCriteria,
  planClinicalTrialsGovConditionQueries,
  planClinicalTrialsGovLanes,
  retrieveClinicalTrialsGovLanes,
} from "~/lib/services/clinical-trials-gov-candidate-source.server";

function study(nctId: string) {
  return {
    protocolSection: {
      identificationModule: { nctId, briefTitle: `Study ${nctId}` },
      descriptionModule: {
        briefSummary: "Brief registry summary",
        detailedDescription: "Detailed registry description",
      },
      sponsorCollaboratorsModule: {
        leadSponsor: { name: "Example sponsor" },
      },
      statusModule: {
        overallStatus: "RECRUITING",
        lastUpdatePostDateStruct: { date: "2026-08-12" },
      },
      designModule: {
        studyType: "INTERVENTIONAL",
        phases: ["PHASE2"],
        designInfo: { primaryPurpose: "TREATMENT" },
      },
      conditionsModule: { conditions: ["Lung Cancer"] },
      eligibilityModule: { eligibilityCriteria: "Adults with disease" },
      armsInterventionsModule: {
        interventions: [{ name: "Drug A", type: "DRUG" }],
      },
      contactsLocationsModule: {
        locations: [
          {
            facility: "Cancer Center",
            status: "RECRUITING",
            city: "Seattle",
            country: "United States",
            contacts: [{ email: "trials@example.org", role: "CONTACT" }],
          },
        ],
      },
    },
  };
}

describe("ClinicalTrials.gov recall-first source adapter", () => {
  it("normalizes a simple English condition into one broad disease lane", () => {
    expect(
      planClinicalTrialsGovConditionQueries("  Non-small\tcell\nlung cancer  "),
    ).toEqual({
      diseaseTerms: ["Non-small cell lung cancer"],
      subtypeTerms: [],
    });
  });

  it("plans source-language and English aliases before the complete bilingual label", () => {
    expect(
      planClinicalTrialsGovConditionQueries(
        "胆管恶性肿瘤（Bile duct malignant neoplasm / Cholangiocarcinoma）",
      ),
    ).toEqual({
      diseaseTerms: [
        "胆管恶性肿瘤",
        "Bile duct malignant neoplasm",
        "Cholangiocarcinoma",
      ],
      subtypeTerms: [
        "胆管恶性肿瘤(Bile duct malignant neoplasm / Cholangiocarcinoma)",
      ],
    });
  });

  it("splits slash-separated synonyms into stable broad lanes", () => {
    expect(
      planClinicalTrialsGovConditionQueries(
        "Cholangiocarcinoma / Bile duct malignant neoplasm",
      ),
    ).toEqual({
      diseaseTerms: ["Cholangiocarcinoma", "Bile duct malignant neoplasm"],
      subtypeTerms: ["Cholangiocarcinoma / Bile duct malignant neoplasm"],
    });
  });

  it("deduplicates aliases case-insensitively without reordering them", () => {
    expect(
      planClinicalTrialsGovConditionQueries(
        "Cholangiocarcinoma | cholangiocarcinoma; BILE DUCT MALIGNANT NEOPLASM, Bile duct malignant neoplasm",
      ),
    ).toEqual({
      diseaseTerms: ["Cholangiocarcinoma", "BILE DUCT MALIGNANT NEOPLASM"],
      subtypeTerms: [
        "Cholangiocarcinoma | cholangiocarcinoma; BILE DUCT MALIGNANT NEOPLASM, Bile duct malignant neoplasm",
      ],
    });
  });

  it("falls back to the complete label when every segment is short or noisy", () => {
    expect(planClinicalTrialsGovConditionQueries("AML / IV / cancer")).toEqual({
      diseaseTerms: ["AML / IV / cancer"],
      subtypeTerms: [],
    });
  });

  it("does not emit an isolated generic cancer segment", () => {
    expect(
      planClinicalTrialsGovConditionQueries(
        "胆管恶性肿瘤 / cancer / Cholangiocarcinoma",
      ),
    ).toEqual({
      diseaseTerms: ["胆管恶性肿瘤", "Cholangiocarcinoma"],
      subtypeTerms: ["胆管恶性肿瘤 / cancer / Cholangiocarcinoma"],
    });
  });

  it("splits bracketed synonyms without losing the complete label", () => {
    expect(
      planClinicalTrialsGovConditionQueries(
        "Lung adenocarcinoma [Non-small cell lung cancer]",
      ),
    ).toEqual({
      diseaseTerms: ["Lung adenocarcinoma", "Non-small cell lung cancer"],
      subtypeTerms: ["Lung adenocarcinoma [Non-small cell lung cancer]"],
    });
  });

  it("decomposes inclusion and exclusion text into evidence-addressable units", () => {
    const groupSourceText =
      "Inclusion Criteria:\n- Confirmed disease\n- Age 18 or older\nExclusion Criteria:\n- Active infection";
    expect(
      parseClinicalTrialsGovCriteria({
        nctId: "NCT00000001",
        eligibilityText: groupSourceText,
      }),
    ).toEqual([
      {
        id: "NCT00000001:eligibility:1",
        kind: "inclusion",
        text: "Confirmed disease",
        logic: "all",
        sourceText: "- Confirmed disease",
        groupId: "NCT00000001:eligibility:inclusion",
        groupSourceText,
        logicSourceText: "- Confirmed disease",
        sequence: 1,
      },
      {
        id: "NCT00000001:eligibility:2",
        kind: "inclusion",
        text: "Age 18 or older",
        logic: "compound",
        sourceText: "- Age 18 or older",
        groupId: "NCT00000001:eligibility:inclusion",
        groupSourceText,
        logicSourceText: "- Age 18 or older",
        sequence: 2,
      },
      {
        id: "NCT00000001:eligibility:3",
        kind: "exclusion",
        text: "Active infection",
        logic: "all",
        sourceText: "- Active infection",
        groupId: "NCT00000001:eligibility:exclusion",
        groupSourceText,
        logicSourceText: "- Active infection",
        sequence: 3,
      },
    ]);
  });
  it("requires broad disease retrieval and schedules it before subtype and optional lanes", () => {
    expect(() =>
      planClinicalTrialsGovLanes({
        diseaseTerms: [],
        subtypeTerms: [],
        maxPagesPerLane: 2,
      }),
    ).toThrow("broad-disease-lane-required");
    expect(
      planClinicalTrialsGovLanes({
        diseaseTerms: ["Lung Cancer"],
        subtypeTerms: ["ALK-positive NSCLC"],
        expansionTerms: ["ALK"],
        maxPagesPerLane: 2,
      }).map((lane) => lane.id),
    ).toEqual(["broad-disease-1", "subtype-1", "optional-expansion-1"]);
  });

  it("keeps one source per study with verifiable offsets and linear criterion growth", async () => {
    async function sample(count: number) {
      const raw = [
        "Inclusion Criteria:",
        ...Array.from(
          { length: count },
          (_, i) =>
            `- Source ${i}: 病例 · independent criterion${i % 2 === 0 ? "\\n  continuation" : ""}`,
        ),
      ].join("\r\n");
      const studies = Array.from({ length: 10 }, (_, i) => {
        const entry = study(`NCT${String(i + 1).padStart(8, "0")}`);
        entry.protocolSection.eligibilityModule.eligibilityCriteria = raw;
        return entry;
      });
      const [lane] = await retrieveClinicalTrialsGovLanes({
        plan: {
          diseaseTerms: ["Lung Cancer"],
          subtypeTerms: [],
          maxPagesPerLane: 1,
        },
        retrievedAt: "2026-08-13T12:00:00.000Z",
        fetcher: async () => Response.json({ studies }),
      });
      expect(lane?.records).toHaveLength(10);
      for (const record of lane?.records ?? []) {
        expect(record.rawEligibilityText).toBe(raw);
        expect(record.criteria).toHaveLength(count);
        expect(
          record.criteria.every(
            ({ sourceSpan, groupSourceText, sourceText }) =>
              !groupSourceText &&
              sourceSpan &&
              raw
                .slice(sourceSpan.start, sourceSpan.end)
                .replace(/\\n/gu, "\n") === sourceText,
          ),
        ).toBe(true);
      }
      return new TextEncoder().encode(JSON.stringify(lane?.records)).byteLength;
    }
    const small = await sample(100);
    const large = await sample(200);
    expect(large).toBeLessThan(2.2 * small);
    expect(large).toBeLessThan(1_800_000);
  });

  it("paginates deterministically to source exhaustion and preserves source detail", async () => {
    const fetcher = vi.fn(async (request: RequestInfo | URL) => {
      const url = new URL(String(request));
      return new Response(
        JSON.stringify(
          url.searchParams.has("pageToken")
            ? { studies: [study("NCT00000002")] }
            : { studies: [study("NCT00000001")], nextPageToken: "next" },
        ),
        { status: 200 },
      );
    });
    const [lane] = await retrieveClinicalTrialsGovLanes({
      plan: {
        diseaseTerms: ["Lung Cancer"],
        subtypeTerms: [],
        maxPagesPerLane: 3,
      },
      retrievedAt: "2026-08-13T12:00:00.000Z",
      fetcher,
    });

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(lane?.pagesFetched).toBe(2);
    expect(lane?.stoppingReason).toBe("source-exhausted");
    expect(lane?.records.map((record) => record.sourceRecordId)).toEqual([
      "NCT00000001",
      "NCT00000002",
    ]);
    expect(lane?.records[0]?.sites[0]?.contacts[0]?.email).toBe(
      "trials@example.org",
    );
    expect(lane?.records[0]).toMatchObject({
      briefSummary: "Brief registry summary",
      detailedDescription: "Detailed registry description",
      sponsor: "Example sponsor",
      recruitmentStatus: "RECRUITING",
      studyType: "INTERVENTIONAL",
      primaryPurpose: "TREATMENT",
    });
    expect(lane?.normalizedQueryDigest).toMatch(/^sha256:[a-f0-9]{64}$/);
  });

  it("records declared page limits without claiming complete coverage", async () => {
    const [lane] = await retrieveClinicalTrialsGovLanes({
      plan: {
        diseaseTerms: ["Lung Cancer"],
        subtypeTerms: [],
        maxPagesPerLane: 1,
      },
      retrievedAt: "2026-08-13T12:00:00.000Z",
      fetcher: async () =>
        new Response(
          JSON.stringify({
            studies: [study("NCT00000001")],
            nextPageToken: "more",
          }),
          { status: 200 },
        ),
    });
    expect(lane?.stoppingReason).toBe("declared-limit");
    expect(lane?.pagesFetched).toBe(1);
  });

  it("isolates failed lanes and records bounded retries", async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 503 }));
    const [lane] = await retrieveClinicalTrialsGovLanes({
      plan: {
        diseaseTerms: ["Lung Cancer"],
        subtypeTerms: [],
        maxPagesPerLane: 2,
        maxRetries: 1,
      },
      retrievedAt: "2026-08-13T12:00:00.000Z",
      fetcher,
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(lane).toMatchObject({
      pagesFetched: 0,
      retries: 1,
      stoppingReason: "upstream-failure",
      failure: "upstream-http-503",
    });
  });
});
