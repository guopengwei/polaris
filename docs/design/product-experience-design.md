# Product Experience Design

This document describes the product and interface design that is already
expressed in the codebase.

## Design Thesis

Polaris is designed as a role-aware healthcare workspace, not a feature menu.
Users do not arrive to "run AI." They arrive to manage a patient context,
collaborate with a care circle, and use AI tools when the record is ready.

That thesis shows up in three ways:

- navigation is workspace-centric
- AI features are embedded as artifacts and flows, not stand-alone demos
- each role sees a different default home and set of priorities

## Primary Experience Pillars

### 1. Role-specific homes

Patients and caregivers do not share the same top-level dashboard.

- patients land in a self-management workspace
- caregivers land in a care-operations workspace
- admins land in a management console

This is a strong design choice because it prevents the app from becoming a
single overloaded interface.

### 2. Document-first intelligence

The product assumes that meaningful AI output depends on patient evidence. The
document pipeline is therefore not a back-office concern. It is the foundation
for:

- summaries
- second opinions
- guidelines
- deep search
- tumor board output
- reports and exports

### 3. Durable outputs over transient chat

Many AI systems stop at chat responses. Polaris instead promotes durable
artifacts:

- structured extraction
- stored reports
- citations
- PDFs
- audit history
- reusable patient snapshots

### 4. Collaboration is part of the core product

Messaging, tasks, queueing, invitations, proxy patients, and audit logs are
not optional add-ons. The repo treats them as core experience layers.

## Information Architecture

### Public shell

Public routes handle acquisition, trust, and legal framing:

- home
- features
- pricing
- about/contact
- security/privacy/terms/help

### Auth shell

The auth stack supports:

- email/password
- Google sign-in
- profile completion
- password reset and verification

### Patient workspace

The patient workspace emphasizes:

- overview and recent activity
- document upload and tracking
- biomarkers and self reports
- timeline
- assistant and premium AI features
- caregivers and permissions
- settings and billing

### Caregiver workspace

The caregiver experience is split into two layers:

- a multi-patient overview/queue (`/dashboard/caregiver/overview`)
- patient-specific workspace routes

This split is appropriate because caregivers switch context frequently. The
overview answers "who needs attention now?" while the workspace answers "what
do I do for this specific patient?"

### Admin console

The admin surface is table-heavy, operational, and scoped to:

- dashboard metrics
- patients
- caregivers
- users
- cache
- audit
- marketplace/export/payout workflows

## Interaction Patterns

### Async-first UX

The product expects long-running work. The design pattern is:

1. user starts an action
2. app persists intent and status
3. background worker processes the job
4. UI polls or refreshes until completion
5. durable artifact becomes visible

This is used repeatedly across reports, document jobs, and PDF generation.

### Progressive clinical detail

The patient and caregiver workspaces usually expose:

- summary cards first
- detailed tabs or panels second
- raw markdown or fallback content only when needed

That is the correct cognitive pattern for clinically dense output.

### Action-oriented empty states

The workspace code suggests empty states are intended to direct users toward
the next high-value step: upload a document, invite support, start tracking a
biomarker, or run a feature once context exists.

### Mobile and responsive design

The codebase includes:

- patient and caregiver sidebars
- bottom navigation
- mobile page summaries
- pull-to-refresh
- workspace-specific mobile navigation

This indicates the interface is deliberately designed for active mobile use,
not only desktop administration.

### Multilingual experience

Language is a product feature, not only a localization layer. It affects:

- UI
- email
- AI prompt language
- translated display of AI outputs for support scenarios

## AI Workflow Design Principles

Across the product, AI features follow recurring design rules:

- charge or gate expensive workflows explicitly
- persist run state and allow recovery/polling
- associate outputs with a patient record
- prefer structured sections over unbounded prose
- generate printable and shareable artifacts when useful

## Experience Debt

The current code shape suggests several UX design debts:

- caregiver and support naming are still mixed in code and copy
- route sprawl is growing as each feature gets patient, caregiver, and proxy
  variants
- realtime caregiver queue expectations exceed the current implementation
- the permission model is conceptually moving from `accessLevel` to `role`, but
  the surface language still exposes the legacy model heavily

## Recommended Design Heuristics For Future Work

- preserve role-specific homes instead of collapsing patient/caregiver/admin
  into shared pages
- keep AI features anchored to patient context and durable artifacts
- avoid introducing new feature entrypoints without fitting them into the
  existing workspace mental model
- when adding a major workflow, define its patient, caregiver, admin, and PDF
  story up front
