# Design Documents

This directory contains Technical Design Documents (TDDs) and Request for Comments (RFCs) for the Polaris project.

## Process

1.  **Draft**: Copy `000-template.md` to `NNN-short-title.md` (where NNN is the next available number).
2.  **Propose**: Fill out the template with your proposed design.
3.  **Review**: Submit a Pull Request for team review. Discuss alternatives and trade-offs.
4.  **Approve**: Once accepted, merge the PR. The design is now the plan of record.
5.  **Implement**: Build the feature according to the design. Update the doc if the design changes significantly during implementation.
6.  **Status**: Update the status in the doc header (Draft -> Accepted -> Implemented -> Deprecated).

## Index

| ID | Title | Status | Author |
|----|-------|--------|--------|
| 000 | [Template](./000-template.md) | - | - |
| 001 | [Language Preferences + AI Output Language](./001-language-preferences-ai.md) | Implemented | Codex |
| 002 | [Patient-Friendly AI Result Layout](./002-patient-ai-result-layout.md) | Implemented | Codex |
| 003 | [Patient + Family UX Principles](./003-patient-family-ux-principles.md) | Implemented | Codex |
| 004 | [Secure Messaging Overhaul](./004-secure-messaging-overhaul.md) | Implemented | Codex |
| 005 | [Trial Matcher Overhaul](./005-trial-matcher-overhaul.md) | Implemented | Codex |
| 006 | [Proxy Patients Feature Design](../plans/2026-02-26-proxy-patients-design.md) | Implemented | Codex |
| 007 | [Sidebar Mobile Microinteractions Design](../plans/2026-02-27-sidebar-mobile-microinteractions-design.md) | Implemented | Codex |
| 008 | [Professional Report PDF Generation Design](../plans/2026-02-27-professional-report-printing-design.md) | Implemented | Codex |
| 009 | [Professional Caregiver Membership Design](../superpowers/specs/2026-03-18-professional-caregiver-membership-design.md) | Implemented | Codex |

> Entries 006+ link to `docs/plans/` or `docs/superpowers/specs/` where design docs are co-located with their implementation plans.
