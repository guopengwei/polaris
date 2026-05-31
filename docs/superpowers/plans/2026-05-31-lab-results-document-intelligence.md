# Lab Results Document Intelligence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor Polaris document intelligence so "Lab results" is a real extraction and presentation model, with cancer biomarkers as one section inside a relevance-gated lab result workflow.

**Architecture:** Add a focused lab-result domain module for category and relevance decisions, keep the existing `biomarker_results` table as legacy storage with new metadata columns, then update extraction, persistence, selectors, and UI to speak in lab-result terms. Keep compatibility aliases for current callers while moving patient-facing routes and downstream oncology services to explicit selectors.

**Tech Stack:** TypeScript, React Router, Drizzle ORM with SQLite/D1 migrations, Vitest, Biome, Cloudflare Workers runtime conventions.

---

## File Structure

- Create `app/lib/clinical/lab-results.ts`: canonical lab result categories, relevance reasons, server-side eligibility and categorization helpers.
- Create `tests/clinical.lab-results.test.ts`: unit coverage for the relevance gate and category mapping.
- Modify `app/lib/database/schema.ts`: add category/relevance metadata columns to `biomarkerResults`.
- Create `drizzle/0027_add_lab_result_metadata.sql`: D1 migration for the legacy storage table.
- Modify `app/lib/documents/structured-extraction.ts`: expose `labResults`, accept legacy `biomarkers`, update prompt language, and normalize extracted rows through the lab-result gate.
- Modify `tests/structured-extraction.normalise.test.ts`: coverage for `labResults`, legacy payload compatibility, noisy normal-lab skipping, and cancer-care monitoring retention.
- Modify `app/lib/services/document-structured-data.server.ts`: persist `structured.labResults` with lab-result metadata and log filtered rows in lab-result language.
- Modify `tests/document-structured-data.flagging.test.ts`: persistence coverage for metadata columns and relevance filtering.
- Modify `app/lib/services/patient-dashboard.server.ts`: add lab-result selectors, keep biomarker compatibility selectors, and return metadata to UI callers.
- Modify `tests/patient-dashboard.biomarkers.test.ts`: selector behavior for all lab results versus cancer biomarkers.
- Modify `app/lib/patient-insights/biomarker-summary.ts`: add lab-result summary naming while preserving the old export.
- Modify `tests/patient-insights.summaries.test.ts`: summary copy/count behavior for lab results.
- Modify `app/routes/dashboard/biomarkers.tsx`: use lab-result selectors, labels, sectioning, and badges while retaining the current route path.
- Modify `app/routes/dashboard/managed-patients.$proxyPatientId/biomarkers.tsx`: switch managed-patient route to lab-result selectors and copy.
- Modify `app/routes/dashboard/support.patients.$patientId/biomarkers.tsx`: switch support workspace route to lab-result selectors and copy.
- Modify `app/lib/i18n/locales/en.ts`: source-of-truth Lab Results copy and section names.
- Modify downstream consumers: `app/lib/services/patient-context.server.ts`, `app/lib/services/deep-search-worker.server.ts`, `app/lib/services/patient-data-export.server.ts`, and any compile-time callers flagged by TypeScript.

## Task 1: Lab Result Domain Utilities

**Files:**
- Create: `app/lib/clinical/lab-results.ts`
- Create: `tests/clinical.lab-results.test.ts`

- [ ] **Step 1: Write failing domain tests**

Create `tests/clinical.lab-results.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  classifyLabResult,
  isEligibleLabResult,
  normalizeLabResultName,
} from "~/lib/clinical/lab-results";

describe("lab result clinical classification", () => {
  it("classifies tumor markers as cancer biomarkers", () => {
    const result = classifyLabResult({
      name: "CA19-9",
      resultType: "numeric",
      value: 45.2,
      unit: "U/mL",
      referenceMin: 0,
      referenceMax: 37,
    });

    expect(result.name).toBe("CA 19-9");
    expect(result.category).toBe("cancer_biomarker");
    expect(result.relevanceReasons).toEqual([
      "outside_range",
      "oncology_relevant",
    ]);
    expect(result.eligible).toBe(true);
  });

  it("keeps common cancer-care monitoring labs even when in range", () => {
    const result = classifyLabResult({
      name: "Hemoglobin",
      resultType: "numeric",
      value: 142,
      unit: "g/L",
      referenceMin: 130,
      referenceMax: 170,
    });

    expect(result.name).toBe("HEMOGLOBIN");
    expect(result.category).toBe("blood_counts");
    expect(result.relevanceReasons).toEqual(["cancer_care_monitoring"]);
    expect(result.eligible).toBe(true);
  });

  it("keeps abnormal non-cancer labs with outside-range relevance", () => {
    const result = classifyLabResult({
      name: "ALT",
      resultType: "numeric",
      value: 88,
      unit: "U/L",
      referenceMin: 7,
      referenceMax: 56,
    });

    expect(result.category).toBe("liver_nutrition");
    expect(result.relevanceReasons).toEqual([
      "outside_range",
      "cancer_care_monitoring",
    ]);
    expect(result.eligible).toBe(true);
  });

  it("skips normal routine labs that are not cancer-care monitoring results", () => {
    const result = classifyLabResult({
      name: "Vitamin D",
      resultType: "numeric",
      value: 80,
      unit: "nmol/L",
      referenceMin: 50,
      referenceMax: 250,
    });

    expect(result.category).toBe("metabolic_endocrine");
    expect(result.relevanceReasons).toEqual([]);
    expect(result.eligible).toBe(false);
  });

  it("keeps negative molecular findings as oncology-relevant qualitative rows", () => {
    const result = classifyLabResult({
      name: "KRAS",
      resultType: "qualitative",
      stringValue: "No somatic mutation detected (wild-type)",
    });

    expect(result.category).toBe("cancer_biomarker");
    expect(result.relevanceReasons).toEqual(["oncology_relevant"]);
    expect(result.eligible).toBe(true);
  });

  it("rejects microbiology culture rows", () => {
    const result = classifyLabResult({
      name: "Aerobic culture",
      resultType: "qualitative",
      stringValue: "Negative",
    });

    expect(result.category).toBe("other_relevant");
    expect(result.relevanceReasons).toEqual([]);
    expect(result.eligible).toBe(false);
    expect(isEligibleLabResult(result)).toBe(false);
  });

  it("normalizes names through existing biomarker aliases", () => {
    expect(normalizeLabResultName("serum ca125")).toBe("CA 125");
  });
});
```

- [ ] **Step 2: Run the failing domain tests**

Run:

```bash
pnpm exec vitest run tests/clinical.lab-results.test.ts
```

Expected: FAIL because `~/lib/clinical/lab-results` does not exist.

- [ ] **Step 3: Implement the lab-result domain module**

Create `app/lib/clinical/lab-results.ts`:

```ts
import {
  getBiomarkerReferenceRange,
  normalizeBiomarkerName,
} from "~/lib/clinical/biomarkers";

export const LAB_RESULT_CATEGORIES = [
  "cancer_biomarker",
  "blood_counts",
  "kidney_electrolytes",
  "liver_nutrition",
  "metabolic_endocrine",
  "inflammation_coagulation",
  "other_relevant",
] as const;

export type LabResultCategory = (typeof LAB_RESULT_CATEGORIES)[number];

export const LAB_RESULT_RELEVANCE_REASONS = [
  "outside_range",
  "oncology_relevant",
  "cancer_care_monitoring",
] as const;

export type LabResultRelevanceReason =
  (typeof LAB_RESULT_RELEVANCE_REASONS)[number];

export type LabResultInput = {
  name: string;
  resultType: "numeric" | "qualitative";
  value?: number | null;
  stringValue?: string | null;
  unit?: string | null;
  referenceMin?: number | null;
  referenceMax?: number | null;
  abnormalFlag?: boolean | null;
  relevanceReasons?: LabResultRelevanceReason[] | null;
};

export type LabResultClassification = {
  name: string;
  category: LabResultCategory;
  relevanceReasons: LabResultRelevanceReason[];
  eligible: boolean;
};

const LEADING_SPECIMEN_PATTERN =
  /^(?:serum|plasma|whole blood|blood|urine|csf|tissue|biopsy)\s+/i;

const CANCER_BIOMARKER_NAMES = new Set([
  "PSA",
  "FREE PSA",
  "CEA",
  "CA 19-9",
  "CA 125",
  "CA 15-3",
  "CA 27-29",
  "AFP",
  "HCG",
  "BETA-HCG",
  "LDH",
  "HE4",
  "THYROGLOBULIN",
  "CALCITONIN",
  "CHROMOGRANIN A",
  "B2M",
  "BETA-2 MICROGLOBULIN",
  "PD-L1",
  "PD L1",
  "ER",
  "PR",
  "HER2",
  "KI-67",
  "MSI",
  "MMR",
  "TMB",
  "EGFR",
  "KRAS",
  "NRAS",
  "BRAF",
  "ALK",
  "ROS1",
  "RET",
  "NTRK",
  "MET",
  "BRCA1",
  "BRCA2",
  "PIK3CA",
  "PTEN",
  "TP53",
  "ATM",
  "IDH1",
  "IDH2",
  "FGFR2",
  "FGFR3",
  "KIT",
]);

const BLOOD_COUNT_NAMES = new Set([
  "WBC",
  "WHITE BLOOD CELL COUNT",
  "RBC",
  "RED BLOOD CELL COUNT",
  "HEMOGLOBIN",
  "HGB",
  "HB",
  "HEMATOCRIT",
  "HCT",
  "MCV",
  "MCH",
  "MCHC",
  "RDW",
  "PLATELET",
  "PLATELET COUNT",
  "PLT",
  "MPV",
  "NEUTROPHILS",
  "NEUTROPHIL COUNT",
  "LYMPHOCYTES",
  "LYMPHOCYTE COUNT",
  "MONOCYTES",
  "EOSINOPHILS",
  "BASOPHILS",
  "ANC",
  "ABSOLUTE NEUTROPHIL COUNT",
]);

const KIDNEY_ELECTROLYTE_NAMES = new Set([
  "SODIUM",
  "NA",
  "POTASSIUM",
  "K",
  "CHLORIDE",
  "CL",
  "BICARBONATE",
  "CO2",
  "CALCIUM",
  "CA",
  "MAGNESIUM",
  "MG",
  "PHOSPHATE",
  "PHOSPHORUS",
  "CREATININE",
  "BUN",
  "UREA",
  "UREA NITROGEN",
  "BUN/CREATININE RATIO",
  "EGFR",
  "ESTIMATED GFR",
]);

const LIVER_NUTRITION_NAMES = new Set([
  "ALT",
  "ALANINE AMINOTRANSFERASE",
  "SGPT",
  "AST",
  "ASPARTATE AMINOTRANSFERASE",
  "SGOT",
  "ALP",
  "ALKALINE PHOSPHATASE",
  "GGT",
  "GAMMA-GLUTAMYL TRANSFERASE",
  "BILIRUBIN",
  "TOTAL BILIRUBIN",
  "DIRECT BILIRUBIN",
  "INDIRECT BILIRUBIN",
  "ALBUMIN",
  "TOTAL PROTEIN",
  "PROTEIN",
  "GLOBULIN",
  "A/G RATIO",
]);

const METABOLIC_ENDOCRINE_NAMES = new Set([
  "GLUCOSE",
  "FASTING GLUCOSE",
  "RANDOM GLUCOSE",
  "HBA1C",
  "HEMOGLOBIN A1C",
  "GLYCATED HEMOGLOBIN",
  "CHOLESTEROL",
  "TOTAL CHOLESTEROL",
  "LDL",
  "HDL",
  "TRIGLYCERIDES",
  "TSH",
  "THYROID STIMULATING HORMONE",
  "FREE T4",
  "FT4",
  "FREE T3",
  "FT3",
  "TOTAL T4",
  "TOTAL T3",
  "CORTISOL",
  "TESTOSTERONE",
  "ESTRADIOL",
  "PROLACTIN",
  "FSH",
  "LH",
]);

const INFLAMMATION_COAGULATION_NAMES = new Set([
  "CRP",
  "C-REACTIVE PROTEIN",
  "HS-CRP",
  "ESR",
  "ERYTHROCYTE SEDIMENTATION RATE",
  "FERRITIN",
  "PT",
  "PROTHROMBIN TIME",
  "INR",
  "PTT",
  "APTT",
  "ACTIVATED PARTIAL THROMBOPLASTIN TIME",
  "FIBRINOGEN",
  "D-DIMER",
]);

const COMMON_CANCER_CARE_MONITORING_NAMES = new Set([
  ...BLOOD_COUNT_NAMES,
  ...KIDNEY_ELECTROLYTE_NAMES,
  ...LIVER_NUTRITION_NAMES,
  "LDH",
  "TSH",
  "THYROID STIMULATING HORMONE",
  "FREE T4",
  "FT4",
  "PT",
  "INR",
  "PTT",
  "APTT",
  "FIBRINOGEN",
  "D-DIMER",
  "CRP",
  "C-REACTIVE PROTEIN",
  "ESR",
  "FERRITIN",
]);

const MICROBIOLOGY_PATTERN =
  /\b(?:culture|microbiology|organism|gram stain|susceptibility|aerobic|anaerobic|fungal|yeast|bacteria|bacterial|mycology|ova and parasite|acid fast|afb)\b/i;

const QUALITATIVE_ABNORMAL_PATTERN =
  /\b(?:abnormal|critical|high|low|positive|detected|mutation|mutated|amplified|fusion|overexpressed)\b/i;

export function normalizeLabResultName(name: string): string {
  return normalizeBiomarkerName(name.replace(LEADING_SPECIMEN_PATTERN, ""));
}

export function classifyLabResult(
  input: LabResultInput,
): LabResultClassification {
  const name = normalizeLabResultName(input.name);
  const category = categorizeLabResultName(name);
  const reasons = new Set<LabResultRelevanceReason>();

  for (const reason of input.relevanceReasons ?? []) {
    reasons.add(reason);
  }

  if (isOutsideReferenceRange(input)) {
    reasons.add("outside_range");
  }

  if (isOncologyRelevantLabResult(name)) {
    reasons.add("oncology_relevant");
  }

  if (COMMON_CANCER_CARE_MONITORING_NAMES.has(name)) {
    reasons.add("cancer_care_monitoring");
  }

  if (MICROBIOLOGY_PATTERN.test(name)) {
    return {
      name,
      category: "other_relevant",
      relevanceReasons: [],
      eligible: false,
    };
  }

  return {
    name,
    category,
    relevanceReasons: [...reasons],
    eligible: reasons.size > 0,
  };
}

export function isEligibleLabResult(
  value: Pick<LabResultClassification, "eligible" | "relevanceReasons">,
): boolean {
  return value.eligible && value.relevanceReasons.length > 0;
}

function categorizeLabResultName(name: string): LabResultCategory {
  if (isOncologyRelevantLabResult(name)) return "cancer_biomarker";
  if (BLOOD_COUNT_NAMES.has(name)) return "blood_counts";
  if (KIDNEY_ELECTROLYTE_NAMES.has(name)) return "kidney_electrolytes";
  if (LIVER_NUTRITION_NAMES.has(name)) return "liver_nutrition";
  if (METABOLIC_ENDOCRINE_NAMES.has(name)) return "metabolic_endocrine";
  if (INFLAMMATION_COAGULATION_NAMES.has(name)) {
    return "inflammation_coagulation";
  }
  return "other_relevant";
}

function isOncologyRelevantLabResult(name: string): boolean {
  if (CANCER_BIOMARKER_NAMES.has(name)) return true;
  if (/\b(?:MUTATION|VARIANT|FUSION|REARRANGEMENT|AMPLIFICATION)\b/.test(name)) {
    return true;
  }
  if (/\b(?:EXON|P\.|C\.)[A-Z0-9_>.-]*\b/.test(name)) {
    return true;
  }
  return false;
}

function isOutsideReferenceRange(input: LabResultInput): boolean {
  if (input.abnormalFlag) return true;

  if (input.resultType === "qualitative") {
    return QUALITATIVE_ABNORMAL_PATTERN.test(input.stringValue ?? "");
  }

  const value = input.value;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return false;
  }

  const fallback = getBiomarkerReferenceRange(input.name);
  const min = input.referenceMin ?? fallback?.min ?? null;
  const max = input.referenceMax ?? fallback?.max ?? null;

  return (
    (min != null && value < min) ||
    (max != null && value > max)
  );
}
```

- [ ] **Step 4: Run the domain tests until they pass**

Run:

```bash
pnpm exec vitest run tests/clinical.lab-results.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit domain utilities**

Run:

```bash
git add app/lib/clinical/lab-results.ts tests/clinical.lab-results.test.ts
git commit -m "feat: add lab result classification"
```

## Task 2: Legacy Storage Metadata

**Files:**
- Modify: `app/lib/database/schema.ts`
- Create: `drizzle/0027_add_lab_result_metadata.sql`
- Modify: `tests/document-structured-data.flagging.test.ts`

- [ ] **Step 1: Write a failing persistence metadata test**

Append this test to `tests/document-structured-data.flagging.test.ts` inside the existing `describe("biomarker is_flagged logic", () => { ... })` block:

```ts
  it("persists lab result category and relevance metadata", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "ALT",
          value: 88,
          unit: "U/L",
          observedAt: "2025-08-25",
          referenceMin: 7,
          referenceMax: 56,
          category: "liver_nutrition",
          relevanceReasons: ["outside_range", "cancer_care_monitoring"],
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.category).toBe("liver_nutrition");
    expect(JSON.parse(rows[0]?.relevanceReasons ?? "[]")).toEqual([
      "outside_range",
      "cancer_care_monitoring",
    ]);
  });
```

- [ ] **Step 2: Run the failing persistence test**

Run:

```bash
pnpm exec vitest run tests/document-structured-data.flagging.test.ts -t "persists lab result category"
```

Expected: FAIL because `category` and `relevanceReasons` are not schema fields.

- [ ] **Step 3: Add schema columns**

In `app/lib/database/schema.ts`, update the `biomarkerResults` table definition by inserting these fields after `observedAt`:

```ts
    category: text("category").notNull().default("other_relevant"),
    relevanceReasons: text("relevance_reasons").notNull().default("[]"),
    sourcePanel: text("source_panel"),
    clinicalNote: text("clinical_note"),
```

Add a category index to the same table callback:

```ts
    index("biomarker_results_category_idx").on(table.category),
```

- [ ] **Step 4: Add the migration**

Create `drizzle/0027_add_lab_result_metadata.sql`:

```sql
ALTER TABLE `biomarker_results`
  ADD COLUMN `category` text NOT NULL DEFAULT 'other_relevant';

ALTER TABLE `biomarker_results`
  ADD COLUMN `relevance_reasons` text NOT NULL DEFAULT '[]';

ALTER TABLE `biomarker_results`
  ADD COLUMN `source_panel` text;

ALTER TABLE `biomarker_results`
  ADD COLUMN `clinical_note` text;

CREATE INDEX `biomarker_results_category_idx`
  ON `biomarker_results` (`category`);
```

- [ ] **Step 5: Run the metadata test**

Run:

```bash
pnpm exec vitest run tests/document-structured-data.flagging.test.ts -t "persists lab result category"
```

Expected: the test still FAILS because persistence does not write metadata.

- [ ] **Step 6: Commit schema and migration scaffolding**

Run:

```bash
git add app/lib/database/schema.ts drizzle/0027_add_lab_result_metadata.sql tests/document-structured-data.flagging.test.ts
git commit -m "feat: add lab result metadata storage"
```

The test is intentionally red at this point and will pass in Task 4 after persistence is updated.

## Task 3: Structured Extraction Lab Result Payloads

**Files:**
- Modify: `app/lib/documents/structured-extraction.ts`
- Modify: `tests/structured-extraction.normalise.test.ts`

- [ ] **Step 1: Write failing normalization tests**

Add these tests to `tests/structured-extraction.normalise.test.ts`:

```ts
  it("normalizes labResults payloads with category and relevance reasons", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "ALT",
            value: 88,
            unit: "U/L",
            referenceMin: 7,
            referenceMax: 56,
            date: "2025-01-15",
            category: "liver_nutrition",
            relevanceReasons: ["outside_range", "cancer_care_monitoring"],
            sourcePanel: "Comprehensive metabolic panel",
            clinicalNote: "High on report",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults).toEqual([
      {
        type: "numeric",
        name: "ALT",
        value: 88,
        unit: "U/L",
        observedAt: "2025-01-15",
        referenceMin: 7,
        referenceMax: 56,
        category: "liver_nutrition",
        relevanceReasons: ["outside_range", "cancer_care_monitoring"],
        sourcePanel: "Comprehensive metabolic panel",
        clinicalNote: "High on report",
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });

  it("accepts legacy biomarkers payloads during the transition", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        biomarkers: [
          {
            name: "KRAS",
            qualitativeValue: "No somatic mutation detected (wild-type)",
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults).toEqual([
      {
        type: "qualitative",
        name: "KRAS",
        value: "No somatic mutation detected (wild-type)",
        observedAt: "2025-01-15",
        category: "cancer_biomarker",
        relevanceReasons: ["oncology_relevant"],
        sourcePanel: null,
        clinicalNote: null,
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });

  it("drops normal routine labs that do not pass the relevance gate", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Vitamin D",
            value: 80,
            unit: "nmol/L",
            referenceMin: 50,
            referenceMax: 250,
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults).toEqual([]);
  });

  it("keeps normal cancer-care monitoring labs", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 142,
            unit: "g/L",
            referenceMin: 130,
            referenceMax: 170,
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults[0]).toMatchObject({
      type: "numeric",
      name: "HEMOGLOBIN",
      category: "blood_counts",
      relevanceReasons: ["cancer_care_monitoring"],
    });
  });
```

- [ ] **Step 2: Run the failing normalization tests**

Run:

```bash
pnpm exec vitest run tests/structured-extraction.normalise.test.ts -t "labResults|legacy biomarkers|normal routine|cancer-care"
```

Expected: FAIL because `labResults`, categories, and relevance reasons are not returned.

- [ ] **Step 3: Update structured extraction types**

In `app/lib/documents/structured-extraction.ts`, import lab-result types and helpers:

```ts
import {
  classifyLabResult,
  type LabResultCategory,
  type LabResultRelevanceReason,
} from "~/lib/clinical/lab-results";
```

Replace `StructuredNumericBiomarker`, `StructuredQualitativeBiomarker`, and `StructuredBiomarker` with lab-result equivalents that keep compatibility aliases:

```ts
type StructuredLabResultBase = {
  name: string;
  observedAt: string;
  category?: LabResultCategory;
  relevanceReasons?: LabResultRelevanceReason[];
  sourcePanel?: string | null;
  clinicalNote?: string | null;
};

export type StructuredNumericLabResult = StructuredLabResultBase & {
  type: "numeric";
  value: number;
  unit: string;
  referenceMin?: number;
  referenceMax?: number;
};

export type StructuredQualitativeLabResult = StructuredLabResultBase & {
  type: "qualitative";
  value: string;
};

export type StructuredLabResult =
  | StructuredNumericLabResult
  | StructuredQualitativeLabResult;

export type StructuredNumericBiomarker = StructuredNumericLabResult;
export type StructuredQualitativeBiomarker = StructuredQualitativeLabResult;
export type StructuredBiomarker = StructuredLabResult;
```

Update `StructuredExtractionResult`:

```ts
export type StructuredExtractionResult = {
  clinicalImplications: string | null;
  documentDate: string | null;
  entities: StructuredEntitySet;
  labResults: StructuredLabResult[];
  biomarkers: StructuredLabResult[];
  timelineEvents: StructuredTimelineEvent[];
};
```

Add a shared payload entry type above `GeminiStructuredPayload`:

```ts
type GeminiStructuredLabResultEntry = {
  name?: string;
  value?: number | string;
  unit?: string;
  date?: string;
  qualitativeValue?: string;
  referenceMin?: number;
  referenceMax?: number;
  category?: string;
  relevanceReasons?: string[];
  abnormalFlag?: boolean;
  sourcePanel?: string;
  clinicalNote?: string;
};
```

Update `GeminiStructuredPayload` result shape:

```ts
  labResults?: GeminiStructuredLabResultEntry[];
  biomarkers?: GeminiStructuredLabResultEntry[];
```

- [ ] **Step 4: Update normalization logic**

In `normaliseStructuredPayload`, replace the current `biomarkers` mapping with:

```ts
  const rawLabResults = Array.isArray(payload.labResults)
    ? payload.labResults
    : Array.isArray(payload.biomarkers)
      ? payload.biomarkers
      : [];

  const labResults: StructuredLabResult[] = rawLabResults
    .map((entry): StructuredLabResult | null => {
      if (!entry?.name) return null;
      const observedAt = resolveObservedDate(entry.date, fallbackObserved);
      if (!observedAt) return null;

      const rawQualitative =
        typeof entry.qualitativeValue === "string" &&
        entry.qualitativeValue.trim().length > 0
          ? entry.qualitativeValue.trim()
          : typeof entry.value === "string" &&
              entry.value.trim().length > 0 &&
              !isStrictNumericString(entry.value.trim())
            ? entry.value.trim()
            : null;

      if (rawQualitative) {
        const classification = classifyLabResult({
          name: entry.name,
          resultType: "qualitative",
          stringValue: rawQualitative,
          abnormalFlag: entry.abnormalFlag,
          relevanceReasons: normaliseRelevanceReasons(entry.relevanceReasons),
        });
        if (!classification.eligible) return null;
        return {
          type: "qualitative",
          name: classification.name,
          value: rawQualitative,
          observedAt,
          category: classification.category,
          relevanceReasons: classification.relevanceReasons,
          sourcePanel: normaliseNullableString(entry.sourcePanel),
          clinicalNote: normaliseNullableString(entry.clinicalNote),
        };
      }

      const numericValue =
        typeof entry.value === "number"
          ? entry.value
          : Number.parseFloat(String(entry.value ?? ""));
      if (!Number.isFinite(numericValue)) return null;

      const referenceMin =
        typeof entry.referenceMin === "number" &&
        Number.isFinite(entry.referenceMin)
          ? entry.referenceMin
          : undefined;
      const referenceMax =
        typeof entry.referenceMax === "number" &&
        Number.isFinite(entry.referenceMax)
          ? entry.referenceMax
          : undefined;

      const classification = classifyLabResult({
        name: entry.name,
        resultType: "numeric",
        value: numericValue,
        unit: (entry.unit ?? "").trim(),
        referenceMin,
        referenceMax,
        abnormalFlag: entry.abnormalFlag,
        relevanceReasons: normaliseRelevanceReasons(entry.relevanceReasons),
      });
      if (!classification.eligible) return null;

      return {
        type: "numeric",
        name: classification.name,
        value: numericValue,
        unit: (entry.unit ?? "").trim(),
        observedAt,
        referenceMin,
        referenceMax,
        category: classification.category,
        relevanceReasons: classification.relevanceReasons,
        sourcePanel: normaliseNullableString(entry.sourcePanel),
        clinicalNote: normaliseNullableString(entry.clinicalNote),
      };
    })
    .filter((entry): entry is StructuredLabResult => Boolean(entry));
```

Return both names:

```ts
  return {
    clinicalImplications,
    documentDate,
    entities,
    labResults,
    biomarkers: labResults,
    timelineEvents,
  };
```

Add helper functions near `normaliseStringArray`:

```ts
function normaliseNullableString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normaliseRelevanceReasons(
  value: unknown,
): LabResultRelevanceReason[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is LabResultRelevanceReason =>
      entry === "outside_range" ||
      entry === "oncology_relevant" ||
      entry === "cancer_care_monitoring",
  );
}
```

Update `emptyStructuredResult`:

```ts
function emptyStructuredResult(): StructuredExtractionResult {
  return {
    clinicalImplications: null,
    documentDate: null,
    entities: { diagnoses: [], treatments: [], medications: [] },
    labResults: [],
    biomarkers: [],
    timelineEvents: [],
  };
}
```

- [ ] **Step 5: Update the extraction prompt contract**

In `buildStructuredPrompt`, replace the biomarker extraction rules with this block:

```ts
- Lab results must include only findings that meet at least one relevance reason:
  1. outside_range: the report marks the row high, low, abnormal, positive, detected, critical, or the value is outside a stated reference range.
  2. oncology_relevant: tumor markers, IHC, molecular/genomic findings, MSI/MMR/TMB, PD-L1, germline/somatic cancer variants, and cancer-associated markers.
  3. cancer_care_monitoring: CBC/differential, ANC, hemoglobin, platelets, kidney function, liver function, electrolytes, albumin/protein, bilirubin, LDH, thyroid monitoring, coagulation studies, inflammatory markers, and nutritional markers commonly followed during cancer care.
- Do NOT extract every normal routine lab row. Normal routine labs should be skipped unless they are oncology-relevant or common cancer-care monitoring labs.
- For numeric lab results, provide 'value', 'unit', and optionally 'referenceMin' and 'referenceMax' if the document states reference ranges.
- For qualitative, IHC, and genetic results, provide 'qualitativeValue' with the finding.
- Include explicitly stated negative/normal oncology-relevant molecular findings when clinically meaningful.
- If the report contains a very large gene panel, do not output hundreds of individual negative genes. Summarize long negative lists in clinicalImplications and output only genes called out in the report interpretation/summary.
- Standardize lab result names: use canonical analyte names without specimen/method qualifiers.
```

Change the JSON example key from `"biomarkers"` to `"labResults"` and include metadata fields:

```json
 "labResults": [
   {
     "name": "CA 19-9",
     "value": 45.2,
     "unit": "U/mL",
     "referenceMin": 0,
     "referenceMax": 37,
     "date": "2025-01-15",
     "category": "cancer_biomarker",
     "relevanceReasons": ["outside_range", "oncology_relevant"],
     "sourcePanel": "Tumor markers",
     "clinicalNote": "Above reference range"
   },
   {
     "name": "PD-L1",
     "qualitativeValue": "Positive (10%)",
     "date": "2025-01-15",
     "category": "cancer_biomarker",
     "relevanceReasons": ["oncology_relevant"]
   }
 ],
```

- [ ] **Step 6: Run normalization tests**

Run:

```bash
pnpm exec vitest run tests/structured-extraction.normalise.test.ts tests/structured-extraction.report-date.test.ts tests/structured-extraction.international-dates.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit extraction payload changes**

Run:

```bash
git add app/lib/documents/structured-extraction.ts tests/structured-extraction.normalise.test.ts
git commit -m "feat: extract structured lab results"
```

## Task 4: Persistence Eligibility and Metadata

**Files:**
- Modify: `app/lib/services/document-structured-data.server.ts`
- Modify: `tests/document-structured-data.flagging.test.ts`
- Modify: `tests/worker.pipeline.test.ts`
- Modify: `tests/document-insights.server.test.ts`
- Modify: `tests/document-recovery.worker.test.ts`
- Modify: `tests/documents.binary-ingest.test.ts`

- [ ] **Step 1: Add persistence filtering tests**

Add these tests to `tests/document-structured-data.flagging.test.ts`:

```ts
  it("does not persist normal routine labs that fail the lab-result gate", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "VITAMIN D",
          value: 80,
          unit: "nmol/L",
          observedAt: "2025-08-25",
          referenceMin: 50,
          referenceMax: 250,
          category: "metabolic_endocrine",
          relevanceReasons: [],
          sourcePanel: null,
          clinicalNote: null,
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(0);
  });

  it("persists normal cancer-care monitoring labs", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "HEMOGLOBIN",
          value: 142,
          unit: "g/L",
          observedAt: "2025-08-25",
          referenceMin: 130,
          referenceMax: 170,
          category: "blood_counts",
          relevanceReasons: ["cancer_care_monitoring"],
          sourcePanel: "CBC",
          clinicalNote: null,
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.biomarker).toBe("HEMOGLOBIN");
    expect(rows[0]?.category).toBe("blood_counts");
    expect(JSON.parse(rows[0]?.relevanceReasons ?? "[]")).toEqual([
      "cancer_care_monitoring",
    ]);
  });
```

- [ ] **Step 2: Update `makeStructured` test helper**

In `tests/document-structured-data.flagging.test.ts`, change `makeStructured` to return both `labResults` and `biomarkers`:

```ts
  function makeStructured(
    labResults: StructuredExtractionResult["labResults"],
  ): StructuredExtractionResult {
    return {
      clinicalImplications: null,
      documentDate: null,
      entities: { diagnoses: [], treatments: [], medications: [] },
      labResults,
      biomarkers: labResults,
      timelineEvents: [],
    };
  }
```

- [ ] **Step 3: Run persistence tests and confirm failures**

Run:

```bash
pnpm exec vitest run tests/document-structured-data.flagging.test.ts
```

Expected: FAIL because `persistStructuredData` still reads `structured.biomarkers` and does not write metadata.

- [ ] **Step 4: Update persistence row creation**

In `app/lib/services/document-structured-data.server.ts`, import lab helpers:

```ts
import {
  classifyLabResult,
  isEligibleLabResult,
} from "~/lib/clinical/lab-results";
```

Replace all `structured.biomarkers` persistence input reads with:

```ts
  const structuredLabResults =
    structured.labResults.length > 0 ? structured.labResults : structured.biomarkers;
```

Replace the current `biomarkerRows` mapping with:

```ts
  const labResultRows =
    structuredLabResults.length > 0
      ? structuredLabResults
          .map((labResult) => {
            const classification = classifyLabResult({
              name: labResult.name,
              resultType: labResult.type,
              value: labResult.type === "numeric" ? labResult.value : null,
              stringValue:
                labResult.type === "qualitative" ? labResult.value : null,
              unit: labResult.type === "numeric" ? labResult.unit : "",
              referenceMin:
                labResult.type === "numeric"
                  ? (labResult.referenceMin ?? null)
                  : null,
              referenceMax:
                labResult.type === "numeric"
                  ? (labResult.referenceMax ?? null)
                  : null,
        relevanceReasons: labResult.relevanceReasons ?? [],
            });
            if (!isEligibleLabResult(classification)) {
              return null;
            }

            if (labResult.type === "qualitative") {
              const value = labResult.value.toLowerCase();
              const negativePhrase =
                /(not\s+detected|no\s+mutation|negative\b|wild[-\s]?type|absent|retained|intact)/i;
              const positiveSignal =
                /(positive|detected|mutation|mutated|amplified|fusion|overexpress)/i;
              const isFlagged =
                !negativePhrase.test(value) && positiveSignal.test(value);

              return {
                id: crypto.randomUUID(),
                patientId,
                documentId,
                sourceJobId: jobId,
                biomarker: classification.name,
                resultType: "qualitative" as const,
                value: null,
                stringValue: labResult.value,
                unit: "",
                referenceMin: null,
                referenceMax: null,
                isFlagged,
                observedAt: authoritativeDocumentDate ?? labResult.observedAt,
                category: classification.category,
                relevanceReasons: JSON.stringify(classification.relevanceReasons),
                sourcePanel: labResult.sourcePanel ?? null,
                clinicalNote: labResult.clinicalNote ?? null,
                createdAt: now,
                updatedAt: now,
              };
            }

            const standardized = standardizeBiomarker(
              classification.name,
              labResult.value,
              labResult.unit ?? "",
              labResult.referenceMin ?? null,
              labResult.referenceMax ?? null,
            );

            const isFlagged =
              (standardized.referenceMin != null &&
                standardized.value < standardized.referenceMin) ||
              (standardized.referenceMax != null &&
                standardized.value > standardized.referenceMax);

            return {
              id: crypto.randomUUID(),
              patientId,
              documentId,
              sourceJobId: jobId,
              biomarker: classification.name,
              resultType: "numeric" as const,
              value: standardized.value,
              stringValue: null,
              unit: standardized.unit,
              referenceMin: standardized.referenceMin,
              referenceMax: standardized.referenceMax,
              isFlagged,
              observedAt: authoritativeDocumentDate ?? labResult.observedAt,
              category: classification.category,
              relevanceReasons: JSON.stringify(classification.relevanceReasons),
              sourcePanel: labResult.sourcePanel ?? null,
              clinicalNote: labResult.clinicalNote ?? null,
              createdAt: now,
              updatedAt: now,
            };
          })
          .filter((row): row is NonNullable<typeof row> => Boolean(row))
      : [];
```

Rename local references from `biomarkerRows` to `labResultRows` in the dedup, insert, logging, snapshot, and restore blocks while keeping `biomarkerResults` as the table name.

- [ ] **Step 5: Update structured mocks**

In each mocked structured extraction result in these files, add `labResults` and keep `biomarkers` as the same array:

- `tests/worker.pipeline.test.ts`
- `tests/document-insights.server.test.ts`
- `tests/document-recovery.worker.test.ts`
- `tests/documents.binary-ingest.test.ts`

Example replacement:

```ts
      const labResults = [
        {
          type: "numeric" as const,
          name: "CA 19-9",
          value: 45.2,
          unit: "U/mL",
          observedAt: "2025-01-15",
          category: "cancer_biomarker" as const,
          relevanceReasons: ["outside_range", "oncology_relevant"] as const,
          sourcePanel: "Tumor markers",
          clinicalNote: "Above range",
        },
      ];
```

Then set:

```ts
      labResults,
      biomarkers: labResults,
```

- [ ] **Step 6: Run persistence and pipeline tests**

Run:

```bash
pnpm exec vitest run tests/document-structured-data.flagging.test.ts tests/worker.pipeline.test.ts tests/document-insights.server.test.ts tests/document-recovery.worker.test.ts tests/documents.binary-ingest.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit persistence changes**

Run:

```bash
git add app/lib/services/document-structured-data.server.ts tests/document-structured-data.flagging.test.ts tests/worker.pipeline.test.ts tests/document-insights.server.test.ts tests/document-recovery.worker.test.ts tests/documents.binary-ingest.test.ts
git commit -m "feat: persist relevant lab results"
```

## Task 5: Lab Result Selectors and Summaries

**Files:**
- Modify: `app/lib/services/patient-dashboard.server.ts`
- Modify: `app/lib/patient-insights/biomarker-summary.ts`
- Modify: `tests/patient-dashboard.biomarkers.test.ts`
- Modify: `tests/patient-insights.summaries.test.ts`

- [ ] **Step 1: Write selector tests**

Append to `tests/patient-dashboard.biomarkers.test.ts`:

```ts
  it("returns all eligible lab results for the lab results page", async () => {
    const now = new Date();

    await context.db.insert(biomarkerResults).values([
      {
        id: randomUUID(),
        patientId,
        documentId,
        biomarker: "HEMOGLOBIN",
        resultType: "numeric",
        value: 142,
        stringValue: null,
        unit: "g/L",
        referenceMin: 130,
        referenceMax: 170,
        isFlagged: false,
        observedAt: "2026-04-10",
        category: "blood_counts",
        relevanceReasons: JSON.stringify(["cancer_care_monitoring"]),
        sourcePanel: "CBC",
        clinicalNote: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        patientId,
        documentId,
        biomarker: "KRAS",
        resultType: "qualitative",
        value: null,
        stringValue: "No somatic mutation detected (wild-type)",
        unit: "",
        referenceMin: null,
        referenceMax: null,
        isFlagged: false,
        observedAt: "2026-04-10",
        category: "cancer_biomarker",
        relevanceReasons: JSON.stringify(["oncology_relevant"]),
        sourcePanel: "NGS",
        clinicalNote: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const module = await import("~/lib/services/patient-dashboard.server");
    const rows = await module.getPatientLabResults(patientId, { limit: 10 });

    expect(rows.map((row) => row.biomarker)).toEqual(["HEMOGLOBIN", "KRAS"]);
    expect(rows[0]).toMatchObject({
      category: "blood_counts",
      relevanceReasons: ["cancer_care_monitoring"],
      sourcePanel: "CBC",
    });
  });

  it("returns only cancer biomarkers for oncology-specific selectors", async () => {
    const now = new Date();

    await context.db.insert(biomarkerResults).values([
      {
        id: randomUUID(),
        patientId,
        documentId,
        biomarker: "HEMOGLOBIN",
        resultType: "numeric",
        value: 142,
        stringValue: null,
        unit: "g/L",
        referenceMin: 130,
        referenceMax: 170,
        isFlagged: false,
        observedAt: "2026-04-10",
        category: "blood_counts",
        relevanceReasons: JSON.stringify(["cancer_care_monitoring"]),
        sourcePanel: "CBC",
        clinicalNote: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        patientId,
        documentId,
        biomarker: "KRAS",
        resultType: "qualitative",
        value: null,
        stringValue: "No somatic mutation detected (wild-type)",
        unit: "",
        referenceMin: null,
        referenceMax: null,
        isFlagged: false,
        observedAt: "2026-04-10",
        category: "cancer_biomarker",
        relevanceReasons: JSON.stringify(["oncology_relevant"]),
        sourcePanel: "NGS",
        clinicalNote: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const module = await import("~/lib/services/patient-dashboard.server");
    const rows = await module.getPatientCancerBiomarkers(patientId, {
      limit: 10,
    });

    expect(rows.map((row) => row.biomarker)).toEqual(["KRAS"]);
  });
```

- [ ] **Step 2: Run failing selector tests**

Run:

```bash
pnpm exec vitest run tests/patient-dashboard.biomarkers.test.ts -t "eligible lab results|oncology-specific"
```

Expected: FAIL because selectors and metadata mapping do not exist.

- [ ] **Step 3: Update patient dashboard types and selectors**

In `app/lib/services/patient-dashboard.server.ts`, import category types:

```ts
import { classifyLabResult } from "~/lib/clinical/lab-results";
import type {
  LabResultCategory,
  LabResultRelevanceReason,
} from "~/lib/clinical/lab-results";
```

Extend `PatientBiomarkerReading`:

```ts
export type PatientLabResultReading = {
  id: string;
  biomarker: string;
  resultType: "numeric" | "qualitative";
  value: number | null;
  stringValue: string | null;
  unit: string;
  referenceMin: number | null;
  referenceMax: number | null;
  isFlagged: boolean;
  observedAt: string;
  documentId: string | null;
  category: LabResultCategory;
  relevanceReasons: LabResultRelevanceReason[];
  sourcePanel: string | null;
  clinicalNote: string | null;
};

export type PatientBiomarkerReading = PatientLabResultReading;
```

Add helpers near `getPatientBiomarkers`:

```ts
function parseLabResultReasons(value: string | null): LabResultRelevanceReason[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is LabResultRelevanceReason =>
        entry === "outside_range" ||
        entry === "oncology_relevant" ||
        entry === "cancer_care_monitoring",
    );
  } catch {
    return [];
  }
}

function mapLabResultRow(row: typeof biomarkerResults.$inferSelect): PatientLabResultReading {
  return {
    id: row.id,
    biomarker: row.biomarker,
    resultType: row.resultType,
    value: row.value,
    stringValue: row.stringValue,
    unit: row.unit,
    referenceMin: row.referenceMin,
    referenceMax: row.referenceMax,
    isFlagged: Boolean(row.isFlagged),
    observedAt: row.observedAt,
    documentId: row.documentId,
    category: row.category as LabResultCategory,
    relevanceReasons: parseLabResultReasons(row.relevanceReasons),
    sourcePanel: row.sourcePanel,
    clinicalNote: row.clinicalNote,
  };
}

function isLegacyRelevantLabResult(
  row: typeof biomarkerResults.$inferSelect,
): boolean {
  const reasons = parseLabResultReasons(row.relevanceReasons);
  if (row.documentId === null || reasons.length > 0) return true;
  if (row.category !== "other_relevant") return true;
  return classifyLabResult({
    name: row.biomarker,
    resultType: row.resultType,
    value: row.value,
    stringValue: row.stringValue,
    unit: row.unit,
    referenceMin: row.referenceMin,
    referenceMax: row.referenceMax,
  }).eligible;
}

function isCancerBiomarkerReading(reading: PatientLabResultReading): boolean {
  if (reading.category === "cancer_biomarker") return true;
  if (reading.relevanceReasons.includes("oncology_relevant")) return true;
  return classifyLabResult({
    name: reading.biomarker,
    resultType: reading.resultType,
    value: reading.value,
    stringValue: reading.stringValue,
    unit: reading.unit,
    referenceMin: reading.referenceMin,
    referenceMax: reading.referenceMax,
  }).category === "cancer_biomarker";
}
```

Replace `getPatientBiomarkers` with these selectors:

```ts
export async function getPatientLabResults(
  patientId: string,
  { limit = 100 }: { limit?: number } = {},
): Promise<PatientLabResultReading[]> {
  const rows = await db.query.biomarkerResults.findMany({
    where: eq(biomarkerResults.patientId, patientId),
    orderBy: (result, { desc: orderDesc }) => [
      orderDesc(result.observedAt),
      orderDesc(result.createdAt),
    ],
    limit,
  });

  return rows
    .filter(isLegacyRelevantLabResult)
    .map(mapLabResultRow);
}

export async function getPatientCancerBiomarkers(
  patientId: string,
  { limit = 100 }: { limit?: number } = {},
): Promise<PatientLabResultReading[]> {
  const rows = await getPatientLabResults(patientId, { limit });
  return rows.filter(isCancerBiomarkerReading);
}

export async function getPatientAbnormalLabResults(
  patientId: string,
  { limit = 100 }: { limit?: number } = {},
): Promise<PatientLabResultReading[]> {
  const rows = await getPatientLabResults(patientId, { limit });
  return rows.filter(
    (row) =>
      row.isFlagged || row.relevanceReasons.includes("outside_range"),
  );
}

export async function getPatientCancerCareMonitoringLabs(
  patientId: string,
  { limit = 100 }: { limit?: number } = {},
): Promise<PatientLabResultReading[]> {
  const rows = await getPatientLabResults(patientId, { limit });
  return rows.filter((row) =>
    row.relevanceReasons.includes("cancer_care_monitoring"),
  );
}

export async function getPatientBiomarkers(
  patientId: string,
  options: { limit?: number } = {},
): Promise<PatientBiomarkerReading[]> {
  return getPatientCancerBiomarkers(patientId, options);
}
```

Update `getPatientDashboardOverview` to call `getPatientLabResults(patientId, { limit: 6 })` for the dashboard lab-results card.

- [ ] **Step 4: Add lab result summary export**

In `app/lib/patient-insights/biomarker-summary.ts`, add a new export that reuses the current logic:

```ts
export function composeLabResultSummary(
  readings: PatientBiomarkerReading[],
  options: BiomarkerSummaryOptions = {},
): BiomarkerSummary {
  return composeBiomarkerSummary(readings, options);
}
```

In `tests/patient-insights.summaries.test.ts`, add:

```ts
    it("supports lab result summary naming", () => {
      const readings: PatientBiomarkerReading[] = [
        {
          id: "lab-1",
          biomarker: "HEMOGLOBIN",
          resultType: "numeric",
          value: 92,
          unit: "g/L",
          referenceMin: 130,
          referenceMax: 170,
          isFlagged: true,
          observedAt: "2024-02-10",
          stringValue: null,
          documentId: null,
          category: "blood_counts",
          relevanceReasons: ["outside_range", "cancer_care_monitoring"],
          sourcePanel: "CBC",
          clinicalNote: null,
        },
      ];

      const summary = composeLabResultSummary(readings);
      expect(summary.tone).toBe("critical");
      expect(summary.flaggedCount).toBe(1);
      expect(summary.summary).toContain("HEMOGLOBIN");
    });
```

Update the import in that test:

```ts
import {
  composeBiomarkerSummary,
  composeLabResultSummary,
} from "~/lib/patient-insights/biomarker-summary";
```

- [ ] **Step 5: Run selector and summary tests**

Run:

```bash
pnpm exec vitest run tests/patient-dashboard.biomarkers.test.ts tests/patient-insights.summaries.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit selector changes**

Run:

```bash
git add app/lib/services/patient-dashboard.server.ts app/lib/patient-insights/biomarker-summary.ts tests/patient-dashboard.biomarkers.test.ts tests/patient-insights.summaries.test.ts
git commit -m "feat: add lab result selectors"
```

## Task 6: Patient-Facing Lab Results UI

**Files:**
- Modify: `app/routes/dashboard/biomarkers.tsx`
- Modify: `app/routes/dashboard/managed-patients.$proxyPatientId/biomarkers.tsx`
- Modify: `app/routes/dashboard/support.patients.$patientId/biomarkers.tsx`
- Modify: `app/lib/i18n/locales/en.ts`

- [ ] **Step 1: Update English source copy**

In `app/lib/i18n/locales/en.ts`, within `dashboard.biomarkers`, change copy to lab-result language:

```ts
      header: {
        showingTemplate:
          "Showing {results} result(s) · {readings} total readings · {flagged} outside range",
        toggleAll: "Show all",
        toggleFlaggedOnly: "Outside Range Only",
      },
      table: {
        test: "Test",
        trend: "Trend",
        latestValue: "Latest value",
        referenceRange: "Reference range",
        date: "Date",
        status: "Status",
      },
```

Replace category copy with:

```ts
      categories: {
        needsAttention: {
          title: "Needs attention",
          description: "Results outside range or marked abnormal in the source report.",
        },
        cancerBiomarkers: {
          title: "Cancer biomarkers",
          description:
            "Tumor markers, molecular findings, IHC, MSI/MMR/TMB, PD-L1, and germline or somatic cancer results.",
        },
        treatmentMonitoring: {
          title: "Treatment monitoring",
          description:
            "Blood counts, kidney, liver, electrolytes, thyroid, coagulation, and other labs commonly followed during cancer care.",
        },
        otherRelevant: {
          title: "Other relevant results",
          description:
            "Abnormal or care-relevant results that do not fit the main sections.",
        },
      },
```

Change dialog copy from biomarker to lab result:

```ts
        title: "Add lab result",
        description:
          "Log a lab result to keep your trends up-to-date and compare it to reference ranges.",
        form: {
          biomarkerLabel: "Test",
          biomarkerPlaceholder: "e.g. Hemoglobin or CA 125",
```

- [ ] **Step 2: Update the main route imports and loader**

In `app/routes/dashboard/biomarkers.tsx`, replace imports:

```ts
import { composeLabResultSummary } from "~/lib/patient-insights/biomarker-summary";
import {
  createBiomarkerReading,
  getPatientLabResults,
  type PatientLabResultReading,
} from "~/lib/services/patient-dashboard.server";
```

Change loader:

```ts
    biomarkersPromise: getPatientLabResults(user.id, { limit: 200 }),
```

Change Await typing:

```tsx
                {(readings: PatientLabResultReading[]) => (
                  <BiomarkersView readings={readings} />
                )}
```

Change component prop types from `PatientBiomarkerReading` to `PatientLabResultReading` in this route.

- [ ] **Step 3: Update summary and section helpers**

In `BiomarkersView`, replace summary creation:

```ts
      composeLabResultSummary(normalizedReadings, {
        copy: td.biomarkers.assistantSummary,
        language,
      }),
```

In `BiomarkersTable`, change count replacement:

```tsx
            {t.header.showingTemplate
              .replace("{results}", String(visibleBiomarkerCount))
              .replace("{readings}", String(readings.length))
              .replace("{flagged}", String(flaggedCount))}
```

Replace category helper types and functions:

```ts
type LabResultSectionKey =
  | "needsAttention"
  | "cancerBiomarkers"
  | "treatmentMonitoring"
  | "otherRelevant";

type LabResultSectionGroup = {
  key: LabResultSectionKey;
  title: string;
  description: string;
  biomarkers: string[];
};

type LabResultSectionCopy = Record<
  LabResultSectionKey,
  { title: string; description: string }
>;

function buildBiomarkerCategories(
  grouped: Record<string, PatientLabResultReading[]>,
  categories: LabResultSectionCopy,
): LabResultSectionGroup[] {
  const buckets: Record<LabResultSectionKey, string[]> = {
    needsAttention: [],
    cancerBiomarkers: [],
    treatmentMonitoring: [],
    otherRelevant: [],
  };

  for (const [name, history] of Object.entries(grouped)) {
    if (!history || history.length === 0) continue;
    const latest = history
      .slice()
      .sort((a, b) => (a.observedAt < b.observedAt ? -1 : 1))
      .at(-1);
    if (!latest) continue;
    const section = categorizeLabResultSection(latest);
    buckets[section].push(name);
  }

  return (Object.keys(buckets) as LabResultSectionKey[])
    .map((key) => ({
      key,
      title: categories[key].title,
      description: categories[key].description,
      biomarkers: buckets[key].sort((a, b) => a.localeCompare(b)),
    }))
    .filter((category) => category.biomarkers.length > 0);
}

function categorizeLabResultSection(
  reading: PatientLabResultReading,
): LabResultSectionKey {
  if (reading.isFlagged || reading.relevanceReasons.includes("outside_range")) {
    return "needsAttention";
  }
  if (reading.category === "cancer_biomarker") {
    return "cancerBiomarkers";
  }
  if (reading.relevanceReasons.includes("cancer_care_monitoring")) {
    return "treatmentMonitoring";
  }
  return "otherRelevant";
}
```

Change the desktop table first header cell:

```tsx
                <TableHead>{t.table.test}</TableHead>
```

- [ ] **Step 4: Add category/relevance badges in row and card views**

In `BiomarkerCardView`, after the status badge, add:

```tsx
        <div className="mt-2 flex flex-wrap gap-1">
          <Badge variant="secondary">{formatLabResultCategory(latest.category)}</Badge>
          {latest.relevanceReasons.map((reason) => (
            <Badge key={reason} variant="outline">
              {formatLabResultReason(reason)}
            </Badge>
          ))}
        </div>
```

In `BiomarkerRow`, under the reading count span, add:

```tsx
          <div className="mt-1 flex flex-wrap gap-1">
            <Badge variant="secondary">{formatLabResultCategory(latest.category)}</Badge>
            {latest.relevanceReasons.map((reason) => (
              <Badge key={reason} variant="outline">
                {formatLabResultReason(reason)}
              </Badge>
            ))}
          </div>
```

Add helper functions near `renderRange`:

```ts
function formatLabResultCategory(category: PatientLabResultReading["category"]) {
  switch (category) {
    case "cancer_biomarker":
      return "Cancer biomarker";
    case "blood_counts":
      return "Blood count";
    case "kidney_electrolytes":
      return "Kidney/electrolytes";
    case "liver_nutrition":
      return "Liver/nutrition";
    case "metabolic_endocrine":
      return "Metabolic/endocrine";
    case "inflammation_coagulation":
      return "Inflammation/coagulation";
    case "other_relevant":
      return "Other relevant";
  }
}

function formatLabResultReason(
  reason: PatientLabResultReading["relevanceReasons"][number],
) {
  switch (reason) {
    case "outside_range":
      return "Outside range";
    case "oncology_relevant":
      return "Oncology relevant";
    case "cancer_care_monitoring":
      return "Care monitoring";
  }
}
```

- [ ] **Step 5: Update managed-patient and support routes**

In both `app/routes/dashboard/managed-patients.$proxyPatientId/biomarkers.tsx` and `app/routes/dashboard/support.patients.$patientId/biomarkers.tsx`, replace `getPatientBiomarkers` with `getPatientLabResults` for page loaders.

Use this import shape:

```ts
import {
  createBiomarkerReading,
  getPatientLabResults,
  type PatientLabResultReading,
} from "~/lib/services/patient-dashboard.server";
```

Change loader calls:

```ts
    biomarkersPromise: getPatientLabResults(proxyPatientId, { limit: 200 }),
```

and:

```ts
    biomarkersPromise: getPatientLabResults(patientId, { limit: 200 }),
```

Change local prop types from `PatientBiomarkerReading` to `PatientLabResultReading`.

- [ ] **Step 6: Run UI-focused checks**

Run:

```bash
pnpm exec vitest run tests/patient-tool-access.test.tsx tests/patient-dashboard.biomarkers.test.ts tests/patient-insights.summaries.test.ts
pnpm exec tsc --noEmit
```

Expected: PASS.

Run copy audit:

```bash
rg -n "\"Biomarker\"|\"Biomarkers\"|biomarker\\(s\\)|Biomarker reading|Add biomarker|Patient Biomarkers" app/routes/dashboard/biomarkers.tsx app/lib/i18n/locales/en.ts
```

Expected: matches only inside cancer biomarker section names, compatibility function/type names, or non-visible route/file identifiers.

- [ ] **Step 7: Commit UI changes**

Run:

```bash
git add app/routes/dashboard/biomarkers.tsx app/routes/dashboard/managed-patients.$proxyPatientId/biomarkers.tsx app/routes/dashboard/support.patients.$patientId/biomarkers.tsx app/lib/i18n/locales/en.ts
git commit -m "feat: present lab results by relevance"
```

## Task 7: Downstream Consumers and Exports

**Files:**
- Modify: `app/lib/services/patient-context.server.ts`
- Modify: `app/lib/services/deep-search-worker.server.ts`
- Modify: `app/lib/services/patient-data-export.server.ts`
- Modify: tests flagged by TypeScript and targeted test runs

- [ ] **Step 1: Update patient context wording**

In `app/lib/i18n/locales/en.ts`, update patient context headings and table headers:

```ts
        labResults: "## Lab Results",
        cancerBiomarkers: "## Cancer Biomarkers",
```

For tables:

```ts
        labResults: {
          headers: {
            test: "Test",
            value: "Value",
            range: "Range",
            category: "Category",
            relevance: "Relevance",
            flagged: "Flagged",
            observed: "Observed",
          },
        },
```

Keep existing `biomarkers` keys for compatibility until all locales are migrated through the normal i18n workflow.

- [ ] **Step 2: Refactor patient context section builder**

In `app/lib/services/patient-context.server.ts`, rename `buildBiomarkerSection` to `buildLabResultSection` and change row construction to include category and relevance reasons:

```ts
function parseLabResultReasons(value: string | null): string {
  if (!value) return "";
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed)
      ? parsed.map((entry) => String(entry)).join(", ")
      : "";
  } catch {
    return "";
  }
}

function buildLabResultSection(
  labResults: (typeof biomarkerResults.$inferSelect)[],
  copy: PatientContextSnapshotCopy,
): string[] | null {
  if (labResults.length === 0) {
    return null;
  }
  const rows = labResults.map((result) => [
    sanitizeMarkdownText(result.biomarker ?? copy.defaults.unknownBiomarker),
    sanitizeMarkdownText(
      describeBiomarkerValue(result, copy.defaults.notReported),
    ),
    sanitizeMarkdownText(
      formatBiomarkerRange(result, copy.defaults.notReported),
    ),
    sanitizeMarkdownText(result.category ?? copy.defaults.other),
    sanitizeMarkdownText(parseLabResultReasons(result.relevanceReasons)),
    result.isFlagged ? copy.defaults.yes : copy.defaults.no,
    formatObservedDate(result.observedAt, copy.defaults.unknownDate),
  ]);
  return [
    copy.headings.labResults ?? copy.headings.biomarkers,
    ...buildMarkdownTable(
      [
        copy.tables.labResults?.headers.test ??
          copy.tables.biomarkers.headers.biomarker,
        copy.tables.labResults?.headers.value ??
          copy.tables.biomarkers.headers.value,
        copy.tables.labResults?.headers.range ??
          copy.tables.biomarkers.headers.range,
        copy.tables.labResults?.headers.category ?? "Category",
        copy.tables.labResults?.headers.relevance ?? "Relevance",
        copy.tables.labResults?.headers.flagged ??
          copy.tables.biomarkers.headers.flagged,
        copy.tables.labResults?.headers.observed ??
          copy.tables.biomarkers.headers.observed,
      ],
      rows,
      { emptyCellFallback: copy.defaults.dash },
    ),
    "",
  ];
}
```

Change the call site from:

```ts
  appendSection(buildBiomarkerSection(biomarkers, copy));
```

to:

```ts
  appendSection(buildLabResultSection(biomarkers, copy));
```

- [ ] **Step 3: Filter deep-search oncology context**

In `app/lib/services/deep-search-worker.server.ts`, filter biomarker context rows:

```ts
  const biomarkers = (
    await db.query.biomarkerResults.findMany({
      where: eq(biomarkerResults.patientId, patientId),
      orderBy: (result, { desc: orderDesc }) => [
        orderDesc(result.observedAt),
        orderDesc(result.createdAt),
      ],
      limit: 50,
    })
  ).filter((row) => row.category === "cancer_biomarker");
```

Keep the variable name if surrounding prompt text still says biomarker; the filtered data is oncology-specific.

- [ ] **Step 4: Update export naming without breaking export shape**

In `app/lib/services/patient-data-export.server.ts`, keep the exported JSON key `biomarkers` for compatibility and add `labResults` as an alias:

```ts
  if (sections.includes("biomarkers")) {
    const biomarkerRows = await db
      .select({
        biomarker: biomarkerResults.biomarker,
        resultType: biomarkerResults.resultType,
        value: biomarkerResults.value,
        stringValue: biomarkerResults.stringValue,
        unit: biomarkerResults.unit,
        referenceMin: biomarkerResults.referenceMin,
        referenceMax: biomarkerResults.referenceMax,
        isFlagged: biomarkerResults.isFlagged,
        observedAt: biomarkerResults.observedAt,
        category: biomarkerResults.category,
        relevanceReasons: biomarkerResults.relevanceReasons,
      })
      .from(biomarkerResults)
      .where(eq(biomarkerResults.patientId, patientId));

    const exportedRows = biomarkerRows.map((row) => ({
      ...row,
      relevanceReasons: parseExportedRelevanceReasons(row.relevanceReasons),
    }));
    payload.biomarkers = exportedRows;
    payload.labResults = exportedRows;
    activeSections.push("biomarkers");
  }
```

Add helper:

```ts
function parseExportedRelevanceReasons(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.map((entry) => String(entry)) : [];
  } catch {
    return [];
  }
}
```

- [ ] **Step 5: Run downstream tests**

Run:

```bash
pnpm exec vitest run tests/assistant-workspace.server.test.ts tests/patient-dashboard.biomarkers.test.ts tests/document-storage.server.test.ts tests/clinical-trials.server.test.ts tests/trial-matcher.engine.test.ts tests/trial-matcher.worker.test.ts tests/trial-matching.worker.server.test.ts
pnpm exec tsc --noEmit
```

Expected: PASS.

- [ ] **Step 6: Commit downstream changes**

Run:

```bash
git add app/lib/services/patient-context.server.ts app/lib/services/deep-search-worker.server.ts app/lib/services/patient-data-export.server.ts app/lib/i18n/locales/en.ts
git commit -m "feat: route lab results through explicit selectors"
```

## Task 8: Final Verification

**Files:**
- Check: all modified files

- [ ] **Step 1: Run targeted test suite**

Run:

```bash
pnpm exec vitest run tests/clinical.lab-results.test.ts tests/structured-extraction.normalise.test.ts tests/structured-extraction.report-date.test.ts tests/structured-extraction.international-dates.test.ts tests/document-structured-data.flagging.test.ts tests/patient-dashboard.biomarkers.test.ts tests/patient-insights.summaries.test.ts tests/worker.pipeline.test.ts tests/document-insights.server.test.ts tests/document-recovery.worker.test.ts tests/documents.binary-ingest.test.ts tests/document-storage.server.test.ts
```

Expected: PASS.

- [ ] **Step 2: Run full lint/typecheck**

Run:

```bash
pnpm lint
```

Expected: PASS.

- [ ] **Step 3: Run full Vitest suite if time budget allows**

Run:

```bash
pnpm test
```

Expected: PASS. If this command exceeds the execution budget, record the last completed test file and the targeted suite results in the final handoff.

- [ ] **Step 4: Run diff hygiene checks**

Run:

```bash
git diff --check
git status --short
```

Expected: `git diff --check` prints no output. `git status --short` only shows intentional files before the final commit.

- [ ] **Step 5: Commit final cleanup**

If any verification-only fixes were needed, commit them:

```bash
git add .
git commit -m "chore: verify lab results refactor"
```

If there are no additional changes, do not create an empty commit.
