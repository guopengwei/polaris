# R&D Contribution (Data Safety + Control) Refactor Plan

## Implementation status (core refactor complete)
- ✅ Patient-facing rename: `/dashboard/rnd-contribution` (legacy `/dashboard/data-marketplace` redirects).
- ✅ Support workspace rename: `/dashboard/support/:patientId/rnd-contribution` (legacy `/dashboard/support/:patientId/marketplace` redirects).
- ✅ Admin API wired + renamed: `/api/admin/rnd-contribution` (legacy `/api/admin/marketplace` alias).
- ✅ Landing page messaging updated across supported locales (optional R&D contribution + compensation framing).
- ✅ Consent “receipt” hashing stored with each consent update (audit-friendly integrity hash).
- ✅ Consent receipts are viewable/downloadable (patient + support/admin) with access logged.
- ✅ Patient export requests require active consent (prevents queueing without opt-in).
- ✅ Revocation cancels queued/in-flight exports and records cancellation reasons.
- ✅ Export completion now creates an auditable event entry (export receipt trail).
- ✅ De-identification policy version is linked to consent receipts and every export.
- ✅ Compensation is per export (completed exports create reward ledger entries and references).

## Remaining roadmap (future work)
- Download UX: expiring encrypted links + re-issue flow gated on active consent.
- Transparency: patient-friendly activity log + “requested vs shared” section summaries.
- Governance: stronger PHI detection with manual review queue + auditable dataset/training-run provenance.

## Goals (patient‑first)
- **Patient control:** default opt‑out; explicit opt‑in per R&D program; revoke anytime; clear “what changes after revocation”.
- **Research‑only use:** contributed data is used **only** for approved R&D (better drugs/therapies) and **never** for marketing.
- **Transparency:** patients can see **what was shared**, **when**, **to whom (sponsor)**, and **what compensation is associated**.
- **Compensation:** compensation is **per export**, defined per campaign and funded by the sponsor (pharma/biotech/healthcare model developers), tracked end‑to‑end with receipts.
- **Security & compliance:** HIPAA + GDPR + PDPA aligned, fully auditable, least‑privilege access, encrypted exports, redaction/de‑identification, retention controls.

## Current state (quick audit)
- Patient dashboard has an opt‑in consent flow, export history, reward ledger, and payment batch visibility.
- Admin dashboard can manage campaigns/status, request exports, and queue payouts.
- Support workspace exposes an **R&D Contribution** tab for oversight and export triggering (requires manage access).
- Legal docs already state **we do not sell PHI for marketing** and provide export/delete/right‑to‑revoke language.

## Phase 0 (now): rename + messaging consistency
**Objective:** remove “marketplace” framing in patient‑facing UI and make the R&D intent explicit.
- Rename patient route and navigation to **R&D Contribution** and keep a legacy redirect for old URLs.
- Update i18n strings across supported locales:
  - Breadcrumbs/page titles/hero messaging
  - “Research‑only / not marketing” language
  - “Compensation available” language (without implying guaranteed payout)
- Update support workspace tab label to **R&D Contribution** for consistent framing.
- Add a landing page mention (trust badge + patient section copy) that contributions are **optional**, **research‑only**, and **compensation‑tracked**.

## Phase 1: consent model hardening (“consent receipts”)
**Objective:** make consent legally/technically robust, reviewable, and auditable by patients.
- **Consent receipt artifact**
  - Store: campaign terms version, sponsor name, purpose (R&D), data scope, revocation semantics, payout rules.
  - Generate a human‑readable receipt (PDF/HTML) and store a cryptographic hash for integrity.
  - Expose receipts in patient UI and support/admin UI (read‑only).
- **Revocation semantics**
  - Define and display: what stops immediately (future exports), and that **queued/in‑flight exports are canceled on revocation** (with a recorded cancellation reason/status).
  - Add “revoke all campaigns” UX (with confirmation + optional reason).
- **Audit completeness**
  - Ensure every consent create/update/revoke has an audit entry (actor, patient, timestamp, IP/UA, campaign id, receipt hash).

## Phase 2: “what data is shared” transparency
**Objective:** patients can verify the scope and content of what was exported.
- **Per‑campaign export scope**
  - Make export sections explicit (documents/biomarkers/timeline/derived summaries).
  - Show “requested sections” vs “shared sections” per export job.
- **Download UX**
  - Expiring, encrypted links with clear expiry messaging; re‑issue flow requiring active consent.
  - Display export provenance: generated at, records count, schema/version, and redaction/de‑identification policy version.
- **Patient‑visible activity log**
  - A patient‑friendly subset of audit entries related to contributions (consent, exports, payouts).

## Phase 3: de‑identification + minimization pipeline
**Objective:** technical guarantees for “research‑only, de‑identified, minimum necessary”.
- **De‑identification policy**
  - Define policy per jurisdiction (HIPAA Safe Harbor / Expert Determination where applicable).
  - Maintain versioned policy documents; link the policy version to every export.
- **Model‑training governance (Polaris internal only)**
  - Allow medical model training **only for Polaris internal use** (explicitly disclosed in consent).
  - Prohibit any third‑party AI vendors from using patient/contribution data for training (contract + technical enforcement).
  - Enforce: segregated training datasets, access approvals, dataset provenance, and auditable training runs.
- **Data minimization**
  - Export only fields required by campaign scope; avoid free‑text when possible; prefer structured summaries.
  - Apply deterministic pseudonyms for longitudinal linkage without direct identifiers.
- **PHI redaction**
  - Automated detection + removal for common identifiers in free‑text.
  - Block export if redaction confidence is low; route to manual review queue (admin).
- **Access controls**
  - Strict role‑based access; separate “ops/admin” from “export generation” privileges.
  - Time‑bound access tokens for downloads; no public buckets; rotate signing keys.

## Phase 4: sponsor + compensation workflows
**Objective:** make compensation reliable, trackable, and fair.
- **Campaign/sponsor model**
  - Require sponsor metadata: legal entity, contact, purpose, allowed uses, payout terms (**per export**), retention policy (indefinite).
  - Enforce campaign status gating: only “active” campaigns can accept consent.
- **Ledger invariants**
  - Ensure payouts are tied to exports/receipt references and are immutable once reconciled.
  - Add reconciliation views and alerts for stuck/failed payouts.
- **Patient payout experience**
  - Show payout eligibility rules, expected timelines, and status progression.
  - Provide payout method onboarding (if applicable) with clear privacy boundaries.

## Phase 5: admin + support UX tightening
**Objective:** admin/support can operate programs without over‑exposure to PHI.
- **Admin**
  - Campaign lifecycle controls (pause/resume), export queue monitoring, payout batching, dispute handling.
  - Built‑in compliance checklist per campaign (required fields + policy version).
- **Support workspace**
  - Keep oversight view; require manage permission for export triggers.
  - Add quick links to patient consent receipt + “what was shared”.

## Testing + verification (ongoing)
- Add Vitest coverage for:
  - Consent create/revoke semantics, audit entry creation, permission checks.
  - Export scheduling gating on active consent and campaign status.
  - Cancellation of queued/in‑flight exports on revocation (and payout behavior for canceled exports).
  - Redirect/route changes and navigation links.
- Add security checks:
  - Ensure no PHI is logged; redaction helpers enforced in server logs.
  - Verify export download links expire and cannot be re‑used.

## Confirmed policy decisions (product/legal)
- **Compliance:** satisfy HIPAA + GDPR + PDPA with end‑to‑end auditability (immutable audit log + consent receipts + export receipts).
- **Model training:** allowed for Polaris internal use only; **no third‑party AI companies** may train on patient/contribution data.
- **Compensation:** **per export**, sponsor‑funded, tracked with receipts/references.
- **Revocation:** cancel queued/in‑flight exports on revocation; stop all future sharing immediately; record the cancellation/audit trail.
- **Retention:** contribution artifacts **persist indefinitely** (consent receipts, audit logs, export receipts, and de‑identified contribution datasets). Where GDPR/PDPA require deletion, delete/pseudonymize direct identifiers while retaining the minimum necessary records for compliance/audit and financial reporting.

## Success metrics
- % patients who understand the program (in‑app comprehension prompt)
- Opt‑in rate vs revoke rate; median time‑to‑revoke
- Export completion SLA; payout reconciliation SLA
- Audit coverage (100% of consent/export/payout actions logged)
- Incident rate (0 PHI leakage events)
