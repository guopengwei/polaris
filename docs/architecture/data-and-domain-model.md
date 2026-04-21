# Data And Domain Model

The D1 schema in `app/lib/database/schema.ts` is large, but it clusters into a
small number of business domains. Understanding those domains is more useful
than memorizing individual tables.

## 1. Identity, Roles, And Session State

Core tables:

- `user`
- `session`
- `account`
- `verification`
- `rateLimit`

Key design traits:

- users have a required role drawn from `app/lib/constants/roles.ts`
- Better Auth stores session state in D1 and secondary auth state in KV
- proxy users are modeled as user records with `isProxy` and `proxyOwnerId`
- professional caregiver state is stored on the user profile

## 2. Patient And Care Team Core

Core tables:

- `patient_profiles`
- `care_team_members`
- `patient_caregivers`
- `caregiver_role_events`
- `patient_attention_events`

Important model choices:

- the patient is the primary aggregate root
- caregivers attach to patients through relationship rows, not loose sharing
- attention events drive caregiver queue prioritization
- invitation lifecycle and access changes are stored durably

### Permission model note

`patient_caregivers` contains both:

- legacy `accessLevel` (`view` / `edit`)
- newer `role` (`view` / `manage`)

The schema comments indicate `role` is the intended authoritative field, but
significant app code still reads and writes `accessLevel`. Treat this as an
active migration boundary.

## 3. Collaboration And Workspace State

Core tables:

- `message_threads`
- `messages`
- `message_attachments`
- `todo`
- `task_attachments`
- `task_activity_log`
- `support_audit_entries`

Design intent:

- collaboration is patient-scoped
- caregiver and patient messaging live in explicit threads
- tasks are durable and auditable, not ephemeral UI reminders
- support actions are recorded independently of generic task history

## 4. Documents And Clinical Signal Extraction

Core tables:

- `documents`
- `document_processing_jobs`
- `document_insights`
- `document_entities`
- `document_annotations`
- `document_audit_entries`
- `document_attachments`

This is the foundation layer for the rest of the product.

Documents feed:

- patient summaries
- biomarkers and timeline enrichment
- guideline, second opinion, deep search, and MTB context
- exports, PDFs, and support review workflows

## 5. Assistant And General AI Runtime

Core tables:

- `assistant_sessions`
- `assistant_messages`
- `assistant_usage_daily`
- `assistant_rate_limits`
- `external_api_rate_limits`
- `llm_cache_entries`
- `llm_jobs`
- `ai_tasks`
- `ai_task_outputs`
- `patient_context_snapshots`

This domain separates:

- conversational history
- job orchestration state
- cache/encryption state
- patient snapshot context used by multiple AI features

## 6. Feature-Specific AI And Report Domains

Feature tables include:

- `guideline_analysis_runs`
- `guideline_jobs`
- `user_guideline_selections`
- `second_opinion_reports`
- `deep_search_reports`
- `deep_search_rounds`
- `deep_search_citations`
- `clinical_trial_matches`
- `trial_matching_jobs`
- `trial_search_pdfs`
- `molecular_tumor_board_reports`
- `deep_research_requests`
- `deep_research_sections`
- `deep_research_trials`

Pattern:

- every major feature persists state in its own domain tables
- report completion is durable
- many features link back to a patient snapshot or document-derived context
- polling endpoints read from D1 rather than holding in-memory job state

## 7. Longitudinal Patient Tracking

Core tables:

- `timeline_events`
- `biomarker_results`
- `patient_self_reports`
- `reminder_schedules`
- `reminder_deliveries`

These tables support a patient timeline model that combines structured clinical
history, self-reporting, and ongoing monitoring.

## 8. Billing, Credits, And Payments

Core tables:

- `credit_balances`
- `credit_transactions`
- `stripe_customers`
- `stripe_checkout_sessions`
- `job_payment_records`
- `payment_records`
- `payment_batches`
- `payment_batch_items`
- `reward_ledger_entries`

Observed design:

- credits are the main app-facing billing abstraction
- AI jobs can reserve, confirm, or refund credits
- Stripe handles purchase intake
- downstream payment/payout systems manage rewards and disbursement

## 9. Data Marketplace, Consent, And Exports

Core tables:

- `data_campaigns`
- `patient_consents`
- `consent_events`
- `data_exports`
- `campaign_documents`
- `campaign_cohort_filters`
- `campaign_matches`
- `campaign_export_jobs`
- `campaign_export_results`
- `integration_dead_letters`

This domain gives Polaris a second operating mode beyond patient care:

- consent capture
- campaign and research workflows
- export generation and payout support

## 10. Notifications And Preferences

Core tables:

- `email_notifications`
- `notification_preferences`

The notification model is durable and user-configurable. It is not only a
best-effort fire-and-forget email layer.

## Domain Relationships

At a high level:

- `user` anchors identity
- `patient_profiles` extends the patient actor
- `patient_caregivers` binds patient and caregiver workspaces
- `documents` and `patient_context_snapshots` provide AI substrate
- feature-specific report tables layer on top of those patient facts
- credits/payments/consents/exports support commercialization and operations

## Schema Design Strengths

- most operationally important workflows persist explicit state
- tables map cleanly to product features
- audit and notification history are first-class concerns
- schema supports both interactive UX and long-running async jobs

## Schema Complexity Risks

- dual permission fields in caregiver relationships
- many AI domains with similar but not identical job/report patterns
- broad operational surface area across care, billing, notifications, and
  research workflows
- schema growth may outpace developer mental models without supporting docs
