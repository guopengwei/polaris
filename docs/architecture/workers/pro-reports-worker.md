# Pro Reports Worker

**Entry Point:** `workers/pro-reports/index.ts`

## Overview
The Pro Reports Worker provides exclusive AI-powered features for Professional caregivers. It handles the generation of clinical-grade HIS/EMR documentation and plain-language patient education materials.

## Responsibilities
- **HIS/EMR Clinical Input Generation**: Transforms complex guideline analysis results and patient snapshots into structured JSON and professional narrative notes ready for clinical systems.
- **Patient Education Reporting**: Generates compassionate, actionable take-home reports for patients at a 6th-8th grade reading level.
- **Credit Gating**: Integrates with the payment gate to charge `HIS_EXPORT_CREDITS` or `PATIENT_EDUCATION_CREDITS` (9 credits each).
- **PDF Integration**: Enqueues PDF generation tasks for patient education reports to the shared PDF worker.
- **Lifecycle Management**: Uses the **Canonical LLM Job Runtime** (`llm_jobs`) for state tracking and is protected by the **Stuck-Job Sweeper**.

## Workflow
1. **Trigger**: Consumes messages from the `polaris-pro-reports` queue.
2. **Claim**: Uses the shared runtime to claim the job and set an idempotency key.
3. **Context Loading**:
   - For **HIS Export**: Loads the referenced guideline analysis report and the latest patient context snapshot.
   - For **Patient Education**: Loads the latest patient context snapshot.
4. **Generation**:
   - Invokes **Gemini 3-Flash** with specialized prompts for the requested report type.
   - Respects the caregiver's preferred language for output.
5. **Persistence**:
   - Stores the generated result (JSON or Markdown) in R2 under `pro-reports/{type}/{jobId}`.
   - Updates the job record with the `resultRef` (R2 key).
6. **Finalization**:
   - For Patient Education, enqueues a job to the `polaris-report-pdf` queue.
   - Marks the job as completed and emits quality metrics.

## Queues
- **Consumer**: `polaris-pro-reports`
- **Producer**: `polaris-report-pdf` (for patient education reports)

## Key Bindings
- `DB`: For reading guideline results, patient context, and updating job status.
- `R2`: For storing generated report artifacts.
- `GEMINI_API_KEY`: For model execution.
- `PRO_REPORTS_QUEUE`: For task dispatch.
- `PDF_QUEUE`: For enqueuing PDF generation.
