import { describe, expect, it } from "vitest";
import {
  type PrimaryConditionEvidence,
  resolvePrimaryConditionEvidence,
} from "~/lib/clinical/primary-condition";

const evidence: [PrimaryConditionEvidence, PrimaryConditionEvidence] = [
  {
    label: "Lung cancer",
    documentId: "document-lung",
    sourceJobId: "job-lung",
  },
  {
    label: "Breast cancer",
    documentId: "document-breast",
    sourceJobId: "job-breast",
  },
];

describe("primary condition resolution", () => {
  it("returns every top candidate when first-pass evidence ties", () => {
    expect(
      resolvePrimaryConditionEvidence({
        profileCondition: null,
        evidence,
      }),
    ).toEqual({
      status: "ambiguous",
      candidates: evidence,
    });
  });

  it("collapses alias-expanded bilingual labels for the same diagnosis", () => {
    expect(
      resolvePrimaryConditionEvidence({
        profileCondition: null,
        evidence: [
          {
            label: "胆管恶性肿瘤 (Bile duct malignant neoplasm)",
            documentId: "document-1",
            sourceJobId: "job-1",
          },
          {
            label:
              "胆管恶性肿瘤 (Bile duct malignant neoplasm / Cholangiocarcinoma)",
            documentId: "document-2",
            sourceJobId: "job-2",
          },
        ],
      }),
    ).toEqual({
      status: "resolved",
      selection: {
        label:
          "胆管恶性肿瘤 (Bile duct malignant neoplasm / Cholangiocarcinoma)",
        documentId: "document-2",
        sourceJobId: "job-2",
        selectionRule: "oncology_primary_diagnosis_v1",
      },
    });
  });

  it("keeps clinically distinct subtypes separate", () => {
    const subtypeEvidence: PrimaryConditionEvidence[] = [
      {
        label: "Small cell lung cancer",
        documentId: "document-small-cell",
        sourceJobId: "job-small-cell",
      },
      {
        label: "Non-small cell lung cancer",
        documentId: "document-non-small-cell",
        sourceJobId: "job-non-small-cell",
      },
    ];

    expect(
      resolvePrimaryConditionEvidence({
        profileCondition: null,
        evidence: subtypeEvidence,
      }),
    ).toEqual({
      status: "ambiguous",
      candidates: subtypeEvidence,
    });
  });

  it("resolves a unique first-pass winner without user input", () => {
    expect(
      resolvePrimaryConditionEvidence({
        profileCondition: null,
        evidence: [
          evidence[0],
          {
            ...evidence[1],
            label: "History of metastatic breast cancer",
          },
        ],
      }),
    ).toEqual({
      status: "resolved",
      selection: {
        ...evidence[0],
        selectionRule: "oncology_primary_diagnosis_v1",
      },
    });
  });

  it("uses an explicit profile condition before extracted evidence", () => {
    expect(
      resolvePrimaryConditionEvidence({
        profileCondition: "Confirmed primary lung cancer",
        evidence,
      }),
    ).toEqual({
      status: "resolved",
      selection: {
        label: "Confirmed primary lung cancer",
        selectionRule: "explicit_profile",
      },
    });
  });

  it("reports missing evidence separately from ambiguity", () => {
    expect(
      resolvePrimaryConditionEvidence({
        profileCondition: null,
        evidence: [],
      }),
    ).toEqual({ status: "missing" });
  });
});
