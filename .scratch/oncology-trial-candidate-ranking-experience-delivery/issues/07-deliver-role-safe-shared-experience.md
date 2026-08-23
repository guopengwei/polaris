# 07 — Deliver the role-safe shared assessment experience

**What to build:** Give patients, caregivers, clinicians, and support staff one
shared Trial Candidate Assessment and ordering while applying permissions only
to sensitive evidence, contacts, review actions, and mutations.

**Blocked by:** 05 — Deliver explainable Candidate Ranking and Review Portfolio.

**Status:** completed

- [x] Patient, managed-patient, clinician, support, and assessment deep-link
      routes use one normalized presentation contract and shared results
      component.
- [x] Assessment identity, Patient Snapshot, Clinical Relevance Rationale,
      Screening Outlook, canonical rank, portfolio state, and site facts remain
      semantically identical across audiences.
- [x] Withholding sensitive patient evidence never changes a Criterion Finding,
      Screening Outlook, ordering reason, or site fact into an apparently absent
      value.
- [x] Contacts, raw evidence, audit factors, criterion-review actions,
      reassessment, shortlist, and export capabilities follow the explicit role
      matrix independently.
- [x] Clinician review actions append confirm, reject, and correct events without
      mutating the published assessment and clearly explain when reassessment is
      required.
- [x] The card keeps all three answers visible, with exact criteria, evidence,
      alternate sites, interventions, sponsor, and registry details available
      through progressive disclosure.
- [x] Desktop details preserve list context in a focused side panel; mobile
      details use a full-screen surface and restore list position on close.
- [x] Coverage, stale Patient Snapshot, reassessing, failed, empty, partial, and
      restricted states remain truthful for every audience.
- [x] Cross-audience conformance tests compare clinical meaning separately from
      permitted actions and sensitive fields.
