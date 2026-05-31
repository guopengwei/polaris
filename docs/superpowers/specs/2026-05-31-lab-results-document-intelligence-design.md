# Lab Results Document Intelligence Design

Date: 2026-05-31

## Background

Polaris currently presents the patient-facing route as "Lab results", but the
document intelligence workflow still uses a biomarker-first model. Structured
extraction returns `biomarkers`, persistence writes to `biomarker_results`, and
several UI/table labels still describe rows as biomarkers even when the page is
intended to represent broader lab results.

The existing clinical registry already contains many non-cancer labs such as
CBC, CMP, lipids, thyroid, iron, inflammatory markers, coagulation markers, and
vitamins. The main refactor is therefore not only adding more analytes. The goal
is to make "lab results" the real product model while keeping cancer biomarkers
as a first-class section inside it.

## Goals

- Extract lab/test results when they are useful for cancer care context, not
  every normal row from a lab report.
- Make "Lab results" the parent domain model across extraction, persistence,
  services, and UI.
- Preserve oncology-specific behavior for trials, guidelines, molecular tumor
  board, deep search, and patient context.
- Present cancer biomarkers as a dedicated section on the Lab Results page.
- Keep migration incremental and compatible with existing patient data.

## Non-Goals

- Do not build a full general-purpose lab results EHR.
- Do not extract every routine normal lab value from dense lab reports.
- Do not rename every database table in the first implementation pass.
- Do not use broad lab abnormalities to generate diagnosis or treatment advice.

## Extraction Eligibility

A result should be extracted only when at least one relevance reason applies:

1. `outside_range`
   - The report marks the row abnormal, high, low, positive, detected, critical,
     or otherwise out of expected range.
   - The value is outside a stated reference range.

2. `oncology_relevant`
   - Tumor markers such as CA 19-9, CA 125, CEA, PSA, AFP, beta-HCG, LDH when
     used as a tumor marker, or similar cancer-associated markers.
   - Molecular/genomic findings such as EGFR, KRAS, BRAF, ALK, ROS1, RET, NTRK,
     BRCA1/2, MSI, MMR, TMB, and PD-L1.
   - IHC or pathology markers relevant to tumor classification, treatment
     selection, prognosis, or recurrence monitoring.
   - Germline or somatic testing results that are explicitly reported, including
     negative or normal findings when clinically meaningful.

3. `cancer_care_monitoring`
   - Results commonly monitored during cancer treatment or surveillance, even
     when normal. Examples include CBC/differential, ANC, hemoglobin, platelets,
     kidney function, liver function, electrolytes, albumin/protein, bilirubin,
     LDH, thyroid labs when relevant to immunotherapy, coagulation studies,
     inflammatory markers, and key nutritional markers.

The extraction prompt should explicitly reject noisy extraction:

- Do not extract every normal routine lab row.
- Do not create hundreds of rows from large negative gene panels.
- Do not extract prior comparison values unless the current document reports
  them as current results.
- Do not infer abnormality without a reported flag, stated range, or strong
  structured evidence.

## Category Model

Persist each row with one canonical category:

- `cancer_biomarker`: tumor markers, molecular/genomic findings, IHC,
  MSI/MMR/TMB, PD-L1, germline/somatic cancer variants.
- `blood_counts`: WBC, RBC, hemoglobin, hematocrit, platelets, ANC, and other
  CBC or differential results.
- `kidney_electrolytes`: creatinine, eGFR, BUN/urea, sodium, potassium,
  chloride, bicarbonate, calcium, magnesium, phosphate.
- `liver_nutrition`: AST, ALT, ALP, GGT, bilirubin, albumin, total protein,
  globulin, and related hepatic or nutritional markers.
- `metabolic_endocrine`: glucose, HbA1c, lipids, thyroid labs, cortisol, sex
  hormones, and other endocrine/metabolic results.
- `inflammation_coagulation`: CRP, ESR, ferritin when inflammatory, PT/INR,
  PTT/APTT, fibrinogen, D-dimer, and similar monitoring labs.
- `other_relevant`: abnormal or care-relevant results that do not fit the
  categories above.

The UI may derive additional display sections from these categories, such as
"Needs attention", without storing them as separate categories.

## Data Model

Introduce an app-level `LabResult` type and gradually move services away from
biomarker naming. The first implementation can keep the `biomarker_results`
table as legacy storage while exposing lab-result names in code.

Recommended row shape:

```ts
type LabResult = {
  id: string;
  patientId: string;
  documentId: string | null;
  sourceJobId: string | null;
  name: string;
  resultType: "numeric" | "qualitative";
  value: number | null;
  stringValue: string | null;
  unit: string;
  referenceMin: number | null;
  referenceMax: number | null;
  isFlagged: boolean;
  observedAt: string;
  category: LabResultCategory;
  relevanceReasons: LabResultRelevanceReason[];
  sourcePanel: string | null;
  clinicalNote: string | null;
};
```

Recommended migration fields on the legacy table:

- `category text`
- `relevance_reasons text` storing JSON string array
- `source_panel text`
- `clinical_note text`

Manual entry can default to `other_relevant` unless the entered name maps to a
known category. Document-extracted rows should always have at least one
relevance reason.

## Processing Workflow

1. OCR/text extraction remains unchanged.
2. Structured extraction prompt asks for `labResults` instead of `biomarkers`.
3. Normalization maps aliases to canonical lab result names.
4. Eligibility filtering runs after model output as a server-side guard.
5. Categorization assigns a canonical category and relevance reasons.
6. Persistence writes compatible rows to the existing storage layer.
7. Context snapshots and downstream services consume selectors rather than
   reading all lab results as if they were oncology biomarkers.

Compatibility adapter:

- Accept old `biomarkers` payloads during a transition window.
- Convert old `StructuredBiomarker` rows to `LabResult` rows with inferred
  category and relevance reasons.
- Keep existing document reprocessing stable while tests move to `labResults`.

## UI/UX Presentation

The page remains titled "Lab results". The visible language should say "lab",
"test", or "result" except inside the cancer biomarker section.

Primary display sections:

- **Needs attention**: outside-range or abnormal results.
- **Cancer biomarkers**: oncology-specific markers, molecular findings, IHC,
  MSI/MMR/TMB, PD-L1, and germline/somatic results.
- **Treatment monitoring**: CBC, kidney, liver, electrolytes, albumin/protein,
  bilirubin, LDH, thyroid when relevant, and coagulation monitoring.
- **Other relevant results**: abnormal or care-relevant results that do not fit
  the main sections.

The table should use:

- "Test" or "Result" instead of "Biomarker".
- "Latest value", "Reference range", "Date", and "Status" as current columns.
- Category and relevance reason badges when helpful.
- Trend charts only for numeric, trendable results.
- Qualitative rows shown as findings rather than forced into numeric trend
  behavior.

Summary cards should emphasize:

- Total tracked lab results.
- Results outside range.
- Cancer biomarkers found.
- Last updated date.

## Downstream Consumers

Do not pass every lab result to oncology-specific services without filtering.
Introduce selectors such as:

- `getPatientLabResults(patientId)`
- `getPatientCancerBiomarkers(patientId)`
- `getPatientTrendableLabResults(patientId)`
- `getPatientAbnormalLabResults(patientId)`
- `getPatientCancerCareMonitoringLabs(patientId)`

Trial matching, guidelines, molecular tumor board, and deep search should use
the cancer biomarker selector when they need oncology markers. Patient context
and assistant summaries can include broader abnormal and monitoring labs, but
should label them as lab results.

## Testing Strategy

Add or update focused tests for:

- Extraction normalization accepts `labResults` and transitionally accepts
  legacy `biomarkers`.
- Normal routine labs are skipped unless they meet relevance rules.
- Abnormal non-cancer labs are persisted with `outside_range`.
- Oncology-relevant negative molecular findings are retained.
- Common cancer-care monitoring labs are retained even when in range.
- Large negative gene panels are summarized or limited rather than expanded
  into hundreds of rows.
- Lab Results UI copy no longer says "biomarker" outside the cancer biomarker
  section.
- Downstream selectors return oncology-only results where required.

## Migration Plan

1. Add `LabResult` types, categorization utilities, and selectors while keeping
   existing storage.
2. Add legacy table columns for category, relevance reasons, source panel, and
   clinical note.
3. Update structured extraction prompt and normalizer from `biomarkers` to
   `labResults`, with a compatibility adapter.
4. Update persistence to apply eligibility filtering and categorization.
5. Refactor patient and caregiver Lab Results routes to use lab-result copy and
   sections.
6. Update patient context, assistant, trials, guidelines, deep search, and
   exports to use explicit selectors.
7. Consider a later table rename or view-based migration from
   `biomarker_results` to `lab_results` if the compatibility cost becomes
   worthwhile.

## Risks

- Too much extraction may create patient anxiety and noisy dashboards. The
  relevance gate is the main control.
- Too little extraction may hide important general-health context. Common
  cancer-care monitoring labs should be intentionally covered.
- Broad lab interpretation can drift into medical advice. UI and assistant copy
  should present values, ranges, trends, and questions for clinicians rather
  than diagnosis or treatment conclusions.
- Legacy naming can confuse future code changes. New services should use
  `LabResult` names even before the table is renamed.
