# Product Requirements Document (PRD): Polaris

## 1. Product Vision & Value Proposition
Polaris is an enterprise-grade oncology clinical intelligence and research orchestration platform designed to bridge the critical gap between complex medical datasets, patients, proxy caregivers, and scientific research.

Navigating oncology diagnoses, genetic alterations, and treatment pathways is notoriously overwhelming. Polaris solves this by leveraging `gemini-3.7-flash` to process, structure, and synthesize unstructured medical reports (e.g., pathology, genomics, clinical notes) into actionable clinical insights.

The platform delivers value across three core pillars:
1. **Clinical Decision Support**: Translating raw genomics, pathology, and clinical summaries into patient-friendly bottom lines, variant interpretations, clinical trial matches, and guideline alignment reports.
2. **Care Team Empowerment**: Enabling complex proxy relationship management, allowing caregivers and professionals to coordinate care plans, securely upload reports, and interact with clinical assistants on behalf of dependents.
3. **Real-World Evidence (RWE) Marketplace**: An operator-approved workflow for purpose-specific patient consent, validated de-identification, sponsor release, and idempotent reward ledgers. Deployed export remains fail-closed unless the explicit release flag is enabled, and each export still requires active campaign consent.

---

## 2. Target Audiences & Workflows

Polaris enforces a strict, role-based interaction model supporting five primary user profiles: Patients, Caregivers (Proxy Users), Medical Professionals, Support Agents, and Administrators.

```mermaid
graph TD
    Patient[Patient Profile] -->|Consents & Self-Reports| Platform[Polaris Platform]
    Caregiver[Caregiver / Proxy] -->|Upload Links & Task Board| Platform
    Clinician[Medical Professional] -->|Advanced MTB & Guideline Review| Platform
    Support[Support Agent] -->|Live Chat & Queue Streaming| Platform
    Admin[Administrator] -->|Cache Flush & Campaign Approval| Platform
```

### 2.1 Patients
* **Core Value**: Direct visibility into clinical trends, trial options, and simplified medical terminology.
* **Key Workflows**:
  * **Self-Reporting & Timeline**: Daily logging of symptoms, severity, and category (e.g., medication, diet, exercise) to visualize their longitudinal care journey.
  * **Clinical Ingestion Viewer**: Interactive access to parsed pathology summaries, biomarkers, clinical implication reports, and lazily loaded full-text markdown when a user opens the full-text view.
  * **Document Assistant**: Inline querying of their aggregated clinical context using natural language.
  * **Consent Portal**: Granular toggle of participation in de-identified research campaigns.

### 2.2 Caregivers (Proxy Users)
* **Core Value**: Seamless management of one or more dependents with varying permission levels.
* **Key Workflows**:
  * **Proxy Relationship Setup**: Inviting a caregiver via email with strict permission roles (`view` for read-only timeline and report visibility, `manage` for editing self-reports, tasks, and billing).
  * **Managed Upload Links**: Creating secure, unauthenticated, single-use upload tokens. Caregivers can send these links to third-party clinics, enabling them to upload reports directly into the patient's record without requiring platform registration.
  * **Task Coordination**: Managing a shared Kanban todo board tracking medication schedules, clinic visits, and lab-work tasks.

### 2.3 Medical Professionals
* **Core Value**: Accelerated synthesis of complex genomic alterations and standard care guidelines to support therapeutic decisions.
* **Key Workflows**:
  * **Molecular Tumor Board (MTB) Synthesis**: Triggering two-pass reviews combining pathology and genomic data into evidence-backed clinical reports.
  * **Guideline Compliance Review**: Comparing the patient's current treatment status and biomarker profile against NCCN standard guidelines.
  * **Advanced Trial Matching**: Fine-tuning search parameters, selecting therapy focus areas (targeted, immunotherapy, or cell therapy), and generating professional PDF reports for patient consultation.

### 2.4 Support Agents
* **Core Value**: Real-time triage, live assistance, and queue monitoring for patients undergoing complex AI assessments.
* **Key Workflows**:
  * **Support Workspace**: Monitoring active patient tasks, live queue streams of asynchronous LLM jobs (e.g., trial matching, guideline analysis runs), and queue telemetry.
  * **Document Triage**: Reviewing documents that require manual review with persisted reason codes such as extraction errors, empty structured results with prior data, or missing extraction provider configuration.
  * **Recovery Oversight**: Inspecting stuck document jobs, queue enqueue failures, and sweeper recovery outcomes without bypassing guarded document status transitions.
  * **Interactive Live Chat**: Access-controlled messaging threads for patients and caregivers, with actor attribution and deployment-specific audit coverage that must be independently validated for any regulated use.

### 2.5 Administrators
* **Core Value**: Platform governance, billing reconciliation, and security auditing.
* **Key Workflows**:
  * **Campaign Management**: Creating, reviewing, and approving data campaigns, managing reward amounts, and auditing export batch outputs.
  * **System Auditing**: Inspecting user roles, monitoring daily AI token consumption, adjusting credit wallets, and clearing platform caches.

---

## 3. Core Clinical Intelligence Engine

The core of Polaris’s intelligence is a multi-agent orchestration architecture that executes deep clinical assessments. These operations are offloaded to background worker queues to accommodate large token payloads and prevent HTTP request timeouts.

### 3.1 Document Ingestion & Context Reuse
Document ingestion converts uploaded clinical files into structured clinical context with explicit recovery and reuse boundaries.

* **Idempotent Uploads & Recovery**:
  * Client uploads include a patient-scoped idempotency key so retries do not create duplicate charges or duplicate document records.
  * The platform writes durable document, job, payment, and upload-attempt state before queue delivery. If queue enqueue fails after the durable state exists, the document worker's scheduled sweep re-enqueues eligible jobs.
  * Document status writes are guarded by legal transitions, status versioning, and job recency so older queue deliveries cannot overwrite newer document state.
* **Hot-Path Storage Split**:
  * Original files and extracted full text/markdown artifacts live in Cloudflare R2.
  * D1 stores summaries, highlights, structured rows, metadata, artifact references, and legacy fallback text for rows awaiting backfill.
  * Polling responses update local job state during processing and defer full route revalidation until terminal status changes.
* **Analysis Lineage**:
  * The latest successful extraction from each ready document automatically refreshes the patient snapshot and is available to analysis features without a separate approval step.
  * Explore reminds users to compare AI-extracted information with the original record before using an analysis; optional review metadata remains provenance rather than an access gate.
  * Completed analyses record which document insights fed each run. This supports auditability, safer invalidation, and selective reuse across guideline, second-opinion, trial-matching, deep-search, and molecular tumor board workflows.
  * Manual document review edits surface the grouped downstream analyses that used the edited insight revision, giving the product a precise refresh/warning payload instead of a blanket "all analyses may be stale" signal.

### 3.2 Advanced Clinical Trial Matching
Matches patients against registered studies via a sophisticated 3-phase heuristic and LLM pipeline.

```mermaid
seqDiagram
    participant API as wrangler.jsonc React Router app
    participant Queue as trials-queue
    participant Worker as wrangler.trials.jsonc
    participant CT as ClinicalTrials.gov API
    participant D1 as D1 Database

    API->>D1: Write LLM Job (Status: queued)
    API->>Queue: Dispatch trial match job
    Queue->>Worker: Consume queue message
    Worker->>Worker: Phase 1: Extract Semantic Terms (Gemini)
    Worker->>CT: Search studies using extracted keywords
    Worker->>Worker: Phase 1: Pre-Assessment & Location Check (Heuristics)
    Worker->>D1: Store provisional matches (Provisional Heuristic Scores)
    Worker->>Worker: Phase 2: Batch Criterion Findings (AI)
    Worker->>Worker: Phase 3: Review Signals & Candidate Ranking
    Worker->>D1: Update LLM Job (Status: completed) & replace trial matches
```

* **Phase 1: Extract Semantic Search Terms**:
  * The system processes the aggregated patient context using `gemini-3.7-flash` to extract structured clinical vectors: primary condition, cancer subtype, biomarkers (prioritized by chronological date provenance), genetic mutations/variants, cancer staging, demographics, and negative keywords (exclusion criteria).
  * When a completed guideline analysis exists for the same context hash, the trial matcher seeds search-term and assessment prompts with that prior guideline summary instead of re-deriving the same treatment-path context from scratch.
  * Synthesizes focused search phrases (e.g., `"olaparib BRCA2 metastatic pancreatic cancer second-line"`).
* **Phase 1: Heuristic Pre-Assessment**:
  * Executes a REST query against ClinicalTrials.gov.
  * Computes a **Disease Match Factor**: Evaluates how closely the study’s target condition aligns with the patient. Applies a penalty factor (`0.7`) for broad "basket trials" (e.g., "solid tumors" or "advanced malignancies") to prioritize trials targeting their specific cancer subtype (e.g., Non-Small Cell Lung Cancer).
  * Evaluates geographic location tiering: matches patient and trial locations across `city` (tier 1), `region` (tier 2), and `country` (tier 3).
  * Checks basic eligibility parameters (sex, age boundaries) and recruitment status (`RECRUITING`, `ENROLLING_BY_INVITATION`, `NOT_YET_RECRUITING`).
* **Phase 2: Batch Criterion Findings**:
  * For Trial Candidates passing the heuristic pre-assessment, the worker prepares structured batch prompts containing the trial criteria and Patient Snapshot evidence.
  * `gemini-3.7-flash` produces structured screening signals for support, conflicts, missing evidence, and rationale. These signals prioritize qualified human review and never confirm eligibility.
* **Phase 3: Candidate Ranking**:
  * Computes an internal review-priority score combining assessment signals (`0.7` scaling factor) and heuristic relevance factors (`0.3` scaling factor). The score is not an eligibility probability.
  * Heuristic weight variables:
    * Condition overlap: 40 points
    * Subtype overlap: 30 points
    * Biomarker matches: 12 points
    * Mutation matches: 18 points
    * Exact genetic variant bonus: 8 points
    * Targeted therapy context: 4 points
    * Location tier match: 4 points (city), 3 points (region), 2 points (country)
    * Recruitment status match: up to 25 points
  * Generates granular match signals (e.g., `Biomarker: BRAF`, `Mutation: V600E`) and warning flags, persisting the final ranked cohort directly to D1.

### 3.3 NCCN Guideline Analysis
Validates the patient's historical and active treatment regimen against standard care guidelines (e.g., NCCN).
* **Standardized Guideline Mapping**: Maps the patient's clinical profile against standard oncology guideline trees.
* **Acronym & Alias Resolution**: Translates legacy names, abbreviations, and clinical acronyms (e.g., `PDAC` -> "Pancreatic Adenocarcinoma", `RCC` -> "Kidney Cancer", `AML` -> "Acute Myeloid Leukemia") to standard NCCN guideline identifiers.
* **Primary Site Prioritization**: If multiple diagnoses or metastatic sites are detected (e.g., adenocarcinoma found in both the stomach and duodenum), the engine applies site priority rules to identify the primary tumor site, ensuring the correct guideline hierarchy is evaluated.
* **Confidence & Rationale Output**: Outputs compliance status, confidence scores (0.0 to 1.0), and a structured clinical rationale referencing specific clinical reports.
* **Lineage Recording**: Completed guideline analyses persist document-insight lineage so downstream workers can safely reuse fresh guideline context for the same patient snapshot.

### 3.4 Molecular Tumor Board (MTB) Synthesis
Processes massive, unstructured genomics and pathology OCR outputs to generate comprehensive, simulated tumor board summaries.
* **Two-Pass AI Architecture**:
  * *Pass 1 (Extraction)*: Extracts structured genetic alterations (SNVs, indels, CNVs, fusions), specimen parameters, platform assays, and biomarkers (MSI, TMB, PD-L1).
  * *Pass 2 (Synthesis)*: Combines the structured data, patient profile, and real-time Google Search grounding to produce a simulated tumor board summary.
* **AI Quality Correction Loop**:
  * Reviews reports against the **`MTB_QUALITY_PROFILE_V5`** standard, verifying:
    * Total word count: minimum 700 words.
    * Inline citations count: minimum 8 unique citations.
    * References count: minimum 6 verified reference URLs.
    * Presence and minimum word count of **13 required sections**:
      1. *Patient-Friendly Bottom Line* (>= 30 words)
      2. *What We Read In Your Reports (Facts Only)* (>= 25 words)
      3. *Key Takeaways* (>= 45 words)
      4. *Variant-by-Variant Interpretation* (>= 90 words)
      5. *Pathways and Tumor Biology* (>= 70 words)
      6. *Treatment Implications* (>= 90 words)
      7. *Immunotherapy Assessment* (>= 55 words)
      8. *Cell Therapy Assessment* (>= 45 words)
      9. *Hereditary / Germline Considerations* (>= 45 words)
      10. *Clinical Trials* (>= 70 words)
      11. *Suggested Next Steps + Care Team Questions* (>= 55 words)
      12. *Missing Data / Uncertainty* (>= 45 words)
      13. *References* (>= 1 list)
  * If the initial report fails any threshold, the worker triggers a **Quality Correction Prompt** containing granular failure feedback, generating a second pass and selecting the higher-scoring draft.
* **Lineage Recording**:
  * Completed MTB reports persist lineage for the prompt-selected pathology and genomics document insights under the report input hash, preserving the exact inputs even if newer insight rows arrive while generation is running. This hash is specific to the MTB inputs and is not treated as a reusable patient snapshot.
* **Terminology-Frozen Medical Translation**:
  * Translates prose into the user's preferred language while strictly freezing English medical terms (e.g., gene symbols like *EGFR*, drug names like *Olaparib*, trial IDs, and markdown citation markers).

### 3.5 Deep Search & Research Grounding
Enables deep exploration of specific medical queries using real-time search engine grounding.
* **3-Round Iterative Grounding**:
  * **Round 1: Landscape Scan**: Surveys clinical trials, consensus guidelines, and new FDA approvals (within 36 months) matching the patient's primary diagnosis.
  * **Round 2: Deep Dive**: Focuses on efficacy data (ORR, PFS, OS), cohort sizes, and biomarkers of targeted therapies surfaced in Round 1.
  * **Round 3: Case Studies & Verification**: Cross-references findings against real-world registries, late-breaking studies, safety profiles, and quality-of-life metrics.
  * If a completed guideline analysis exists for the same patient, context hash, and language, Deep Search seeds the prompts with that guideline context and downshifts to the focused deep-dive plus validation rounds instead of repeating the broad landscape scan.
* **Citation Directory**: Builds a structured bibliography mapping every claim in the final report to its source URL, publication date, and author credentials.

---

## 4. R&D Contributions & Data Marketplace

Polaris facilitates direct patient participation in clinical research through a de-identified data marketplace, prioritizing transparency and patient agency.

```mermaid
sequenceDiagram
    actor Patient
    participant DB as D1 Database
    participant Export as Export Queue

    Patient->>DB: Consent to Campaign (Opt-in)
    DB->>DB: Generate Canonical Receipt
    DB->>DB: Sign & Store SHA-256 Hash
    Note over Patient, DB: Research Export Starts
    Patient->>DB: Revoke Consent (Opt-out)
    DB->>DB: Update Consent status to revoked
    DB->>Export: Cancel pending & processing export jobs (CONSENT_REVOKED)
    DB->>DB: Audit Log Revocation event
```

* **Cohort Filters & Campaign Matching**:
  * Researchers define campaigns targeting specific cohorts (e.g., `"KRAS G12C mutated metastatic colorectal cancer after progression on irinotecan"`).
  * System executes background matching against de-identified patient contexts. Eligible patients receive opt-in notifications details.
* **Versioned Consent Receipt Records**:
  * Opting in generates a structured `polarisConsentReceipt` containing: campaign specs, data use policies (prohibiting third-party AI training), de-identification techniques, compensation models (e.g., Tango Amazon Gift Cards), and revocation clauses.
  * The receipt is serialized into canonical JSON and hashed via SHA-256 as an integrity reference; the hash is not a digital signature or proof of legal consent.
* **Revocation Handling**:
  * Patients can revoke consent at any time.
  * Revocation updates consent status, records an event, and requests cancellation of related jobs. The export worker rechecks consent before persisting an export.
* **De-identification and Export Validation Boundary**:
  * Sponsor export is activated through the explicit operator-approved release flag after external validation.
  * Activation is an operational authorization, not a repository-local claim of HIPAA Safe Harbor, expert determination, or regulatory compliance. Purpose-specific consent, revocation checks, deployment evidence, and the approved multilingual leakage assessment remain mandatory controls.

---

## 5. Credit Wallet & Stripe Monetization

Polaris implements a credit ledger system to manage the high computational costs of multi-agent LLM analysis and specialized reports.

```mermaid
stateDiagram-v2
    [*] --> Reserved: Request Job (Hold Credits)
    Reserved --> Charged: Job Completed (Confirm Deduct)
    Reserved --> Released: Job Canceled (Return Credits)
    Reserved --> Refunded: Job Failed (Revert Deduct)
    Charged --> [*]
    Released --> [*]
    Refunded --> [*]
```

* **Stripe Customer Integration**:
  * Links user profiles to Stripe Customer records, managing subscriptions (e.g., Professional Caregiver packages) and pay-as-you-go credit packages.
* **Credit Ledgers & Transaction States**:
  * AI operations require credit reservations based on their complexity:
    * `document_ingestion`: 1 credit per page
    * `second_opinion` & `deep_search`: 5 credits
    * `molecular_tumor_board`: 10 credits
  * Implements strict multi-state ledger transitions:
    * `purchase`: Stripe-completed session adds credits.
    * `free_trial`: Allocates initial credits upon registration.
    * `reservation`: Temporarily holds credits when a background job is queued.
    * `release`: Releases reserved credits if a job is canceled before execution.
    * `usage` / `charged`: Confirms credit deduction upon successful job completion.
    * `refund`: Reverts charges to the wallet if a job fails during processing.
    * `adjustment`: Manual adjustments performed by system administrators.
* **Idempotency Controls**:
  * Stripe webhook handlers and queue messages utilize idempotency keys (e.g., Stripe session ID tracking, queue delivery IDs) to prevent double-charging or duplicate transactions.

---

## 6. Support Workspace & Live Chat

To bridge AI insights with human expertise, Polaris provides a dedicated workspace for support agents and medical professionals.

* **Live Queue Streaming**:
  * Support agents monitor live queue streams of active, processing, and failed LLM jobs.
  * Integrated dead-letter queues (DLQ) allow agents to review failures, inspect trace logs, and resubmit jobs.
* **Document Recovery Triage**:
  * Manual-review outcomes include a structured reason in document insight metadata, allowing support and analytics views to distinguish extraction failures, empty structured results, and missing provider configuration.
  * Stuck upload and enqueue failures are recovered through idempotency keys, guarded status transitions, and the document worker sweeper rather than direct status mutation.
* **Interactive DM Threads**:
  * Live messaging threads connect patients and caregivers with support teams.
  * Supports Markdown rendering and file attachments (e.g., clinical report PDFs).
* **Care Team Kanban Board**:
  * A Kanban dashboard tracking active clinical todos for patients.
  * Categorizes tasks (medication, appointments, exercise, diet, lab work, other) with due dates, assignees, and a complete change activity log for clinical accountability.
* **Auditable Access Trails**:
  * The system records supported access and change events. Coverage, retention, immutability, and operator procedures must be validated before making any regulatory-compliance claim.

---

## 7. Operational & Non-Functional Requirements

### 7.1 Security and regulated-deployment boundaries
* **Encryption**: Transport and provider-managed at-rest encryption depend on the deployed Cloudflare configuration. Application-level envelope encryption is not universal and must not be implied.
* **External AI processing**: Raw clinical-file AI processing is enabled in the checked-in deployment configuration through an explicit operator-approved release flag. Activation records the operator's validation of the processor contract, region, retention, consent, minimum-necessary data flow, and incident controls; it is not itself proof of regulatory compliance.
* **Auditing**: Polaris records defined security and clinical workflow events, but coverage is not universal and database rows are not inherently immutable. Retention, access review, tamper evidence, and monitoring are deployment responsibilities.
* **Compliance**: The codebase alone does not establish HIPAA, GDPR, PDPA, medical-device, or other regulatory compliance. Qualified privacy, security, clinical, and regulatory review is required for each intended use and jurisdiction.

### 7.2 Scalability & Architecture
* **Edge Execution**: React Router v7 application runs on Cloudflare Workers edge nodes.
* **Asynchronous Queue Orchestration**: Computations exceeding 30 seconds are queued via Cloudflare Queues, preventing gateway timeouts.
* **D1 Rate Limiting**: Request-based rate limiters protect the database from cost spikes and API abuse.
* **Recoverable D1 Workflows**: D1 multi-step operations must be safe after every statement; the product relies on idempotency keys, guarded updates, and queue sweepers rather than SQL transaction wrappers.
* **Cost-Aware Context Reuse**: Analysis runs cache by context hash and record lineage so workers can seed prompts from fresh completed outputs where clinically appropriate.
* **Selective Analysis Refresh**: Document insight mutations can query lineage by exact insight id and return impacted analysis runs to downstream UI flows without assuming D1 transaction semantics or invalidating unrelated contexts.

### 7.3 Internationalization (i18n)
* **Multi-language Support**: Supports full localization of UI and complex clinical reports (e.g., MTB, second opinions) while strictly preserving medical terminology.
localization of UI and complex clinical reports (e.g., MTB, second opinions) while strictly preserving medical terminology.
