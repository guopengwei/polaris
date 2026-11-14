-- Polaris bootstrap seed data.
-- Local D1 database can be seeded using `pnpm db:seed` after copying wrangler.jsonc.
-- Provision the default admin login separately via `pnpm db:create-admin`.

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------------
-- Users & Better Auth bootstrap
-- ---------------------------------------------------------------------------

INSERT INTO "user" (
  id,
  name,
  email,
  emailVerified,
  image,
  role,
  banned,
  banReason,
  banExpires,
  createdAt,
  updatedAt
) VALUES
(
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'John Doe',
  'john@example.com',
  1,
  NULL,
  'user',
  0,
  NULL,
  NULL,
  1704067200,
  1704067200
),
(
  'caregiver_123456789',
  'Alex Doe',
  'caregiver@example.com',
  1,
  NULL,
  'caregiver',
  0,
  NULL,
  NULL,
  1704067200,
  1704067200
);

INSERT INTO account (
  id,
  issuer,
  accountId,
  providerId,
  userId,
  accessToken,
  refreshToken,
  idToken,
  accessTokenExpiresAt,
  refreshTokenExpiresAt,
  scope,
  password,
  createdAt,
  updatedAt
) VALUES
(
  'Ostf4Fx16wNiBV7Et6DDJzLWWEAZ0FyJ',
  'local:credential',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'credential',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  '9eef0c5c41fddc1869f3e27dd52b8aea:5c25fec52b69576c13cbd06e013d2fe5fba3742ef9128cc98fa70e6ba9f8206a564bbdeaee23c8a295f96246d5ca465db86b025185924447eef94b3f6801dcb4',
  1704067200,
  1704067200
);

-- ---------------------------------------------------------------------------
-- Patient profile & care team
-- ---------------------------------------------------------------------------

INSERT INTO patient_profiles (
  patient_id,
  preferred_name,
  date_of_birth,
  primary_diagnosis,
  diagnosis_stage,
  care_facility,
  oncology_lead,
  metadata,
  care_plan_version,
  created_at,
  updated_at
) VALUES (
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'John',
  '1978-06-21',
  'Stage III colorectal cancer',
  'III',
  'Polaris Oncology Center',
  'Dr. Jane Smith',
  '{"language":"en","preferred_contact":"email"}',
  1,
  1704153600,
  1704153600
);

INSERT INTO care_team_members (
  id,
  patient_id,
  member_email,
  member_name,
  relationship,
  role,
  status,
  invited_by,
  invited_at,
  responded_at,
  revoked_at,
  created_at,
  updated_at
) VALUES (
  'ctm_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'caregiver@example.com',
  'Alex Doe',
  'Spouse',
  'caregiver',
  'active',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  1704240000,
  1704326400,
  NULL,
  1704240000,
  1704326400
);

INSERT INTO patient_caregivers (
  id,
  patient_id,
  caregiver_id,
  status,
  relationship,
  access_level,
  invited_by,
  invited_at,
  accepted_at,
  revoked_at,
  created_at,
  updated_at
) VALUES (
  'pc_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'caregiver_123456789',
  'accepted',
  'Spouse',
  'view',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  1704240000,
  1704326400,
  NULL,
  1704240000,
  1704326400
);

-- ---------------------------------------------------------------------------
-- Documents & ingestion pipeline
-- ---------------------------------------------------------------------------

INSERT INTO documents (
  id,
  patient_id,
  title,
  document_type,
  source_type,
  storage_key,
  checksum,
  content_type,
  size_bytes,
  status,
  priority,
  version,
  uploaded_by,
  uploaded_at,
  archived_at,
  metadata,
  created_at,
  updated_at
) VALUES (
  'doc_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'Pathology Report',
  'pathology',
  'upload',
  'patients/nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ/documents/doc_001.pdf',
  'checksum-doc-001',
  'application/pdf',
  204800,
  'ready',
  'standard',
  1,
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  1704240000,
  NULL,
  '{"pages":12}',
  1704240000,
  1704326400
);

INSERT INTO document_processing_jobs (
  id,
  document_id,
  patient_id,
  job_type,
  status,
  priority,
  attempts,
  max_attempts,
  last_error,
  trace_id,
  payload,
  queued_at,
  started_at,
  completed_at,
  updated_at
) VALUES (
  'dpj_001',
  'doc_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'ocr_ingest',
  'completed',
  'standard',
  1,
  5,
  NULL,
  'trace-doc-001',
  '{"source":"upload"}',
  1704243600,
  1704243660,
  1704243720,
  1704243720
);

INSERT INTO document_insights (
  job_id,
  document_id,
  patient_id,
  summary,
  highlights,
  extracted_text,
  insight_metadata,
  token_count,
  created_at,
  updated_at
) VALUES (
  'dpj_001',
  'doc_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'Pathology confirms moderately differentiated adenocarcinoma.',
  '["Margins negative", "Lymph nodes 2/15 positive"]',
  'Full OCR text captured for downstream processing.',
  '{"version":1}',
  1536,
  1704243720,
  1704243720
);

INSERT INTO document_entities (
  id,
  document_id,
  patient_id,
  job_id,
  entity_type,
  value,
  confidence,
  metadata,
  created_at,
  updated_at
) VALUES (
  'dent_001',
  'doc_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'dpj_001',
  'diagnosis',
  'Adenocarcinoma',
  0.97,
  '{"source_page":3}',
  1704243720,
  1704243720
);

INSERT INTO document_audit_entries (
  id,
  document_id,
  action,
  actor_id,
  notes,
  created_at
) VALUES (
  'daudit_001',
  'doc_001',
  'ingested',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'Initial ingestion completed successfully.',
  1704243720
);

-- ---------------------------------------------------------------------------
-- Assistant & AI
-- ---------------------------------------------------------------------------

INSERT INTO assistant_sessions (
  id,
  patient_id,
  session_type,
  status,
  context_version,
  started_at,
  last_active_at,
  archived_at
) VALUES (
  'asess_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'patient',
  'active',
  1,
  1704326400,
  1704330000,
  NULL
);

-- ---------------------------------------------------------------------------
-- Reminders & notifications
-- ---------------------------------------------------------------------------

INSERT INTO reminder_schedules (
  id,
  patient_id,
  schedule_type,
  cadence,
  send_minutes,
  timezone,
  channels,
  active,
  next_run_at,
  last_run_at,
  metadata,
  created_at,
  updated_at
) VALUES (
  'rem_sched_daily_digest',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'daily_digest',
  'daily',
  480,
  'UTC',
  '["email","sms"]',
  1,
  1704351600,
  NULL,
  '{"template":"daily_digest_v1"}',
  1704330000,
  1704330000
);

INSERT INTO reminder_deliveries (
  id,
  schedule_id,
  patient_id,
  channel,
  status,
  scheduled_for,
  sent_at,
  payload,
  error,
  created_at,
  updated_at
) VALUES
(
  'rem_delivery_001',
  'rem_sched_daily_digest',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'email',
  'sent',
  1704265200,
  1704265500,
  '{"subject":"Your daily Polaris summary"}',
  NULL,
  1704265200,
  1704265500
),
(
  'rem_delivery_002',
  'rem_sched_daily_digest',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'sms',
  'sent',
  1704265200,
  1704265500,
  '{"message":"Reminder: review today''s care summary"}',
  NULL,
  1704265200,
  1704265500
);

INSERT INTO assistant_messages (
  id,
  session_id,
  patient_id,
  role,
  content,
  token_count,
  metadata,
  created_at
) VALUES
('amsg_001', 'asess_001', 'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ', 'user', 'What should I expect from chemotherapy next week?', 32, '{"tone":"concerned"}', 1704328200),
('amsg_002', 'asess_001', 'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ', 'assistant', 'Here is a personalized overview of your expected side effects and preparation tips.', 128, '{"model":"gemini-4-hydrogen"}', 1704328260);

INSERT INTO assistant_usage_daily (
  id,
  patient_id,
  usage_date,
  prompts,
  responses,
  tokens_prompt,
  tokens_completion,
  created_at,
  updated_at
) VALUES (
  'aud_2024-01-03',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  '2024-01-03',
  3,
  3,
  256,
  768,
  1704329400,
  1704329400
);

INSERT INTO assistant_rate_limits (
  id,
  bucket_key,
  window_start,
  window_end,
  allowance,
  used,
  metadata,
  created_at,
  updated_at
) VALUES (
  'arl_pat_001',
  'patient:nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  1704326400,
  1704412800,
  100,
  3,
  '{"plan":"standard"}',
  1704326400,
  1704329400
);

INSERT INTO patient_context_snapshots (
  id,
  patient_id,
  snapshot_level,
  input_hash,
  document_ids,
  document_count,
  summary,
  metadata,
  token_count,
  generated_at,
  last_accessed_at,
  created_at
) VALUES (
  'ctxsnap_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'patient_overview',
  'hash-doc-001',
  'doc_001',
  1,
  'Personalized treatment context summarizing diagnosis, staging, and current therapy.',
  '{"version":1}',
  2048,
  1704327000,
  1704330000,
  1704327000
);

INSERT INTO llm_cache_entries (
  cache_key,
  namespace,
  payload,
  version,
  expires_at,
  created_at,
  updated_at
) VALUES (
  'ctxsnap_001#patient_overview',
  'assistant_context',
  '{"ciphertext":"...","version":1}',
  1,
  1704585600,
  1704327000,
  1704327000
);

INSERT INTO ai_tasks (
  id,
  patient_id,
  task_type,
  status,
  priority,
  attempts,
  last_error,
  idempotency_key,
  payload,
  trace_id,
  queued_at,
  started_at,
  completed_at,
  updated_at
) VALUES (
  'aitask_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'guideline_summary',
  'completed',
  'interactive',
  1,
  NULL,
  'aitask_001_key',
  '{"guideline":"NCCN"}',
  'trace-aitask-001',
  1704327600,
  1704327660,
  1704327720,
  1704327720
);

INSERT INTO ai_task_outputs (
  task_id,
  artifact_type,
  artifact_key,
  result,
  metadata,
  created_at,
  updated_at
) VALUES (
  'aitask_001',
  'guideline_overview',
  NULL,
  'Summary of NCCN colorectal cancer guidance tailored to the patient profile.',
  '{"version":1}',
  1704327720,
  1704327720
);

-- ---------------------------------------------------------------------------
-- Patient experience
-- ---------------------------------------------------------------------------

INSERT INTO timeline_events (
  id,
  patient_id,
  document_id,
  source_job_id,
  event_type,
  event_date,
  title,
  description,
  metadata,
  created_at,
  updated_at
) VALUES (
  'tline_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'doc_001',
  'dpj_001',
  'treatment',
  '2024-01-05',
  'Chemotherapy cycle 1 scheduled',
  'Oxaliplatin and capecitabine planned for outpatient infusion.',
  '{"location":"Polaris Infusion Center"}',
  1704333600,
  1704333600
);

INSERT INTO biomarker_results (
  id,
  patient_id,
  document_id,
  source_job_id,
  biomarker,
  value,
  unit,
  reference_min,
  reference_max,
  is_flagged,
  observed_at,
  created_at,
  updated_at
) VALUES (
  'bio_cea',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'doc_001',
  'dpj_001',
  'CEA',
  16.5,
  'ng/mL',
  0.0,
  3.0,
  1,
  '2023-12-29',
  1704067200,
  1704067200
);

INSERT INTO biomarker_results (
  id,
  patient_id,
  document_id,
  source_job_id,
  biomarker,
  result_type,
  value,
  string_value,
  unit,
  reference_min,
  reference_max,
  is_flagged,
  observed_at,
  created_at,
  updated_at
) VALUES (
  'bio_msi_h',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'doc_001',
  'dpj_001',
  'MSI-H',
  'qualitative',
  NULL,
  'positive',
  '',
  NULL,
  NULL,
  0,
  '2023-11-15',
  1703462400,
  1703462400
),
(
  'bio_kras_g12c',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'doc_001',
  'dpj_001',
  'KRAS',
  'qualitative',
  NULL,
  'G12C',
  '',
  NULL,
  NULL,
  0,
  '2023-11-15',
  1703462400,
  1703462400
);

INSERT INTO patient_self_reports (
  id,
  patient_id,
  recorded_at,
  category,
  symptom,
  severity,
  notes,
  metadata,
  created_at,
  updated_at
) VALUES (
  'psr_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  '2024-01-04T10:00:00Z',
  'symptom',
  'Fatigue',
  'moderate',
  'Feeling more tired ahead of treatment.',
  '{"source":"mobile_app"}',
  1704362400,
  1704362400
);

-- ---------------------------------------------------------------------------
-- Clinical intelligence
-- ---------------------------------------------------------------------------

INSERT INTO clinical_trial_matches (
  id,
  patient_id,
  nct_id,
  trial_title,
  trial_status,
  location,
  decision,
  ranking_score,
  rationale,
  matched_criteria,
  missing_information,
  context_hash,
  matched_at,
  created_at
) VALUES (
  'ctm_match_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'NCT01234567',
  'Targeted Therapy for Advanced Colorectal Cancer',
  'Recruiting',
  'Polaris Research Hospital',
  'reviewing',
  92,
  'Meets biomarker and staging criteria.',
  '{"biomarkers":["KRAS"],"stage":"III"}',
  'Requires ECOG performance status update.',
  'ctx-guideline-001',
  1704412800,
  1704412800
);

INSERT INTO deep_research_requests (
  id,
  patient_id,
  requested_by,
  document_id,
  topic,
  status,
  priority,
  metadata,
  trace_id,
  error,
  created_at,
  updated_at,
  started_at,
  completed_at
) VALUES (
  'drreq_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'doc_001',
  'Second-line therapy landscape',
  'completed',
  'urgent',
  '{"audience":"care_team"}',
  'trace-drreq-001',
  NULL,
  1704416400,
  1704418200,
  1704416460,
  1704417000
);

INSERT INTO deep_research_sections (
  id,
  request_id,
  section_key,
  title,
  content,
  ordering,
  created_at,
  updated_at
) VALUES (
  'drsec_background',
  'drreq_001',
  'background',
  'Background',
  'Summary of current first-line treatment response and rationale for exploring second-line options.',
  1,
  1704417000,
  1704417000
);

INSERT INTO deep_research_trials (
  id,
  request_id,
  nct_id,
  title,
  phase,
  status,
  sponsor,
  location,
  rationale,
  match_level,
  created_at,
  updated_at
) VALUES (
  'drtrial_001',
  'drreq_001',
  'NCT09876543',
  'Immunotherapy Combination Study',
  'II',
  'Recruiting',
  'Polaris BioTech',
  'Multiple locations',
  'Patient meets MSI-high and KRAS criteria.',
  'high',
  1704417000,
  1704417000
);

-- ---------------------------------------------------------------------------
-- Data contribution & rewards
-- ---------------------------------------------------------------------------

INSERT INTO data_campaigns (
  id,
  title,
  description,
  campaign_type,
  organization_name,
  requestor_type,
  usage_type,
  purpose,
  cohort_criteria,
  reward_type,
  reward_amount_cents,
  reward_currency,
  start_date,
  end_date,
  status,
  eligibility_criteria,
  data_snapshot_version,
  metadata,
  created_by,
  approved_by,
  approved_at,
  created_at,
  updated_at
) VALUES (
  'campaign_001',
  'Side Effect Experience Study',
  'Collecting symptom diaries to improve supportive care algorithms.',
  'academic',
  'Polaris Research Collaborative',
  'academic',
  'research',
  'Understand toxicity patterns across regimens.',
  '{"diagnosis":["colorectal"],"stage":["II","III"],"ageRange":{"min":30,"max":70}}',
  'tango_amazon_gift_card',
  5000,
  'USD',
  '2024-01-01',
  '2024-06-30',
  'active',
  '{"diagnosis":["colorectal"],"stage":["II","III"]}',
  'v1',
  '{"contact":"research@polaris.dpath.ai"}',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  1704153600,
  1704153600,
  1704153600
),
(
  'campaign_002',
  'Precision Oncology R&D',
  'Anonymized genomic and treatment exports for commercial biomarker discovery.',
  'commercial',
  'Helix Therapeutics',
  'commercial',
  'commercial',
  'Fuel biomarker-based therapy discovery.',
  '{"biomarkers":["MSI-H","KRAS"],"ageRange":{"min":18,"max":80}}',
  'tango_amazon_gift_card',
  15000,
  'USD',
  '2024-03-01',
  '2024-12-31',
  'active',
  '{"biomarkers":["MSI-H","KRAS G12C"]}',
  'v2',
  '{"contact":"partnerships@helixtx.com","rewardValueCents":15000}',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  1706745600,
  1706745600,
  1706745600
);

INSERT INTO patient_consents (
  id,
  patient_id,
  campaign_id,
  consent_given,
  consent_date,
  consent_form_version,
  payload_hash,
  ip_address,
  user_agent,
  metadata,
  revoked_at,
  revoke_reason,
  created_at,
  updated_at
) VALUES (
  'consent_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'campaign_001',
  1,
  1704240000,
  'v1',
  'hash-consent-001',
  '203.0.113.10',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)',
  '{"channel":"web"}',
  NULL,
  NULL,
  1704240000,
  1704240000
),
(
  'consent_002',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'campaign_002',
  1,
  1706918400,
  'v2',
  'hash-consent-002',
  '198.51.100.25',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X)',
  '{"channel":"mobile"}',
  NULL,
  NULL,
  1706918400,
  1706918400
);

INSERT INTO consent_events (
  id,
  consent_id,
  event_type,
  payload,
  created_at
) VALUES (
  'consev_001',
  'consent_001',
  'consent_signed',
  '{"ip":"127.0.0.1"}',
  1704240000
),
(
  'consev_002',
  'consent_002',
  'consent_signed',
  '{"ip":"198.51.100.25"}',
  1706918400
);

INSERT INTO reward_ledger_entries (
  id,
  patient_id,
  campaign_id,
  consent_id,
  entry_type,
  status,
  amount_cents,
  currency,
  reference,
  notes,
  created_at,
  updated_at
) VALUES (
  'reward_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'campaign_001',
  'consent_001',
  'sign-up-bonus',
  'pending',
  5000,
  'USD',
  NULL,
  'Sign-up reward awaiting payout batch.',
  1704240000,
  1704240000
),
(
  'reward_002',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'campaign_002',
  'consent_002',
  'export',
  'pending',
  15000,
  'USD',
  NULL,
  'Awaiting commercial export verification.',
  1707004800,
  1707004800
);

INSERT INTO payment_batches (
  id,
  processor,
  status,
  submitted_by,
  submitted_at,
  notes,
  metadata,
  retry_attempts,
  created_at,
  updated_at
) VALUES (
  'batch_001',
  'tango-card',
  'pending',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  NULL,
  'Initial batch for January incentives.',
  '{"payout_window":"2024-01"}',
  0,
  1704326400,
  1704326400
);

INSERT INTO payment_batch_items (
  id,
  batch_id,
  ledger_entry_id,
  status,
  amount_cents,
  currency,
  error_code,
  error_message,
  metadata,
  updated_at,
  created_at
) VALUES (
  'batch_item_001',
  'batch_001',
  'reward_001',
  'pending',
  5000,
  'USD',
  NULL,
  NULL,
  NULL,
  1704326400,
  1704326400
),
(
  'batch_item_002',
  'batch_001',
  'reward_002',
  'pending',
  15000,
  'USD',
  NULL,
  NULL,
  '{"campaign":"campaign_002"}',
  1707004800,
  1707004800
);

INSERT INTO payment_records (
  id,
  ledger_entry_id,
  patient_id,
  campaign_id,
  consent_id,
  batch_id,
  status,
  payment_method,
  processor,
  amount_cents,
  currency,
  reference,
  notes,
  metadata,
  processed_by,
  processed_at,
  created_at,
  updated_at
) VALUES (
  'payrec_001',
  'reward_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'campaign_001',
  'consent_001',
  'batch_001',
  'pending',
  'gift_card',
  'tango-card',
  5000,
  'USD',
  NULL,
  'Ready for batching once document export completes.',
  '{"window":"2024-01"}',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  NULL,
  1704326400,
  1704326400
);

INSERT INTO data_exports (
  id,
  patient_id,
  campaign_id,
  export_date,
  data_types,
  anonymized_data,
  export_format,
  storage_key,
  download_url,
  url_expires_at,
  exported_by,
  downloaded_at,
  metadata,
  validation_report_key,
  record_count,
  payment_status,
  payment_reference,
  created_at
) VALUES (
  'export_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'campaign_001',
  1704499200,
  '["documents","timeline"]',
  '{"checksum":"export-001"}',
  'json',
  'exports/campaign_001/export_001.json',
  'https://r2.example/campaign_001/export_001.json',
  1704585600,
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  NULL,
  '{"version":"v1"}',
  'campaigns/campaign_001/results/export_001.json',
  12,
  'pending',
  NULL,
  1704499200
),
(
  'export_002',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'campaign_002',
  1707081600,
  '["documents","biomarkers","timeline"]',
  '{"checksum":"export-002"}',
  'zip',
  'exports/campaign_002/export_002.zip',
  'https://r2.example/campaign_002/export_002.zip',
  1707168000,
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  NULL,
  '{"version":"v2"}',
  'campaigns/campaign_002/results/export_002.json',
  28,
  'pending',
  NULL,
  1707081600
);

INSERT INTO campaign_documents (
  id,
  campaign_id,
  document_type,
  storage_key,
  version,
  uploaded_by,
  uploaded_at
) VALUES (
  'campdoc_001',
  'campaign_001',
  'terms',
  'campaigns/campaign_001/terms_v1.pdf',
  1,
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  1704153600
);

INSERT INTO campaign_cohort_filters (
  id,
  campaign_id,
  json_filter,
  description,
  created_by,
  created_at
) VALUES (
  'campfilter_001',
  'campaign_001',
  '{"stage":["II","III"],"age_range":["35-65"]}',
  'Initial eligibility filter.',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  1704153600
);

INSERT INTO campaign_matches (
  id,
  campaign_id,
  patient_id,
  eligibility_status,
  match_reason,
  matched_at,
  updated_at
) VALUES (
  'campmatch_001',
  'campaign_001',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'matched',
  'Meets symptom diary requirement.',
  1704240000,
  1704240000
),
(
  'campmatch_002',
  'campaign_002',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'matched',
  'Eligible biomarker profile detected.',
  1706918400,
  1706918400
);

INSERT INTO campaign_export_jobs (
  id,
  campaign_id,
  status,
  requested_by,
  priority,
  record_count,
  estimated_size_bytes,
  export_url,
  validation_report_key,
  encryption_key_id,
  error_code,
  error_message,
  created_at,
  started_at,
  completed_at
) VALUES (
  'campexport_001',
  'campaign_001',
  'completed',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'standard',
  10,
  81920,
  'https://r2.example/export/campexport_001.zip',
  'campaigns/campaign_001/validation_campexport_001.json',
  'key_001',
  NULL,
  NULL,
  1704499200,
  1704499260,
  1704499320
),
(
  'campexport_002',
  'campaign_002',
  'queued',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'high',
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  1707081600,
  NULL,
  NULL
);

INSERT INTO campaign_export_results (
  job_id,
  pii_findings,
  completeness_score,
  anonymization_score,
  validation_summary,
  generated_at
) VALUES (
  'campexport_001',
  '{"status":"clean"}',
  0.98,
  0.95,
  'Data export passed validation checks.',
  1704499320
);

-- ---------------------------------------------------------------------------
-- Integration helpers
-- ---------------------------------------------------------------------------

INSERT INTO integration_dead_letters (
  id,
  queue_name,
  payload,
  last_error,
  attempts,
  status,
  acknowledged_by,
  acknowledged_at,
  created_at,
  updated_at
) VALUES (
  'dlq_001',
  'polaris-ai-aggregation',
  '{"job_id":"aitask_002"}',
  'Gemini API timeout',
  2,
  'pending',
  NULL,
  NULL,
  1704418200,
  1704418200
);

-- ---------------------------------------------------------------------------
-- Payout worker automation fixtures
-- ---------------------------------------------------------------------------

INSERT INTO data_campaigns (
  id,
  title,
  description,
  campaign_type,
  organization_name,
  reward_type,
  reward_amount_cents,
  reward_currency,
  start_date,
  status,
  eligibility_criteria,
  data_snapshot_version,
  metadata,
  created_at,
  updated_at
) VALUES (
  'payout_test_campaign',
  'Payout Test Campaign',
  'Seeded for payout worker tests',
  'academic',
  'Test Org',
  'gift_card',
  1000,
  'USD',
  '2025-11-25',
  'active',
  'Seeded',
  'v1',
  '{}',
  1764030937,
  1764030937
);

INSERT INTO user (
  id,
  email,
  name,
  emailVerified,
  image,
  role,
  banned,
  banReason,
  banExpires,
  createdAt,
  updatedAt
) VALUES (
  'payout_test_patient',
  'payout-test@example.com',
  'Payout Test Patient',
  1,
  NULL,
  'patient',
  0,
  NULL,
  NULL,
  1764030937,
  1764030937
);

INSERT INTO patient_consents (
  id,
  patient_id,
  campaign_id,
  consent_given,
  consent_date,
  consent_form_version,
  payload_hash,
  metadata,
  revoked_at,
  revoke_reason,
  ip_address,
  user_agent,
  created_at,
  updated_at
) VALUES (
  'payout_test_consent',
  'payout_test_patient',
  'payout_test_campaign',
  1,
  1764030937,
  'v1',
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  1764030937,
  1764030937
);

-- ---------------------------------------------------------------------------
-- Legacy template support (todo list)
-- ---------------------------------------------------------------------------

INSERT INTO todo (
  id,
  title,
  user_id,
  patient_id,
  created_by,
  completed,
  priority,
  category,
  created_at,
  updated_at
) VALUES (
  1,
  'Review onboarding checklist',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  'nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ',
  0,
  'normal',
  'other',
  1704067200,
  1704067200
);
