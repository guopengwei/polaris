# Polaris Web Platform

Polaris is a comprehensive healthcare patient management platform that empowers patients to manage their health data, collaborate with caregivers, and leverage AI-powered insights.

## Overview

Polaris provides a secure, HIPAA-ready platform for:
- **Patient Health Record Management**: Upload, process, and manage medical documents with AI-powered extraction
- **Care Team Collaboration**: Secure messaging and data sharing between patients and their support network
- **Proxy Patient Management**: Enable caregivers to create and fully manage health records for patients who do not use the platform directly
- **AI-Powered Insights**: Automated document analysis, biomarker tracking, timeline generation, and clinical guideline matching
- **Task & Reminder Management**: Coordinated care plans with medication tracking, appointments, and health goals
- **Reward Programs**: Integrated payment processing for patient engagement incentives

The platform leverages a multi-worker edge architecture for scalability, with queue-based async processing, encrypted data caching, and comprehensive observability across all services.

> **Terminology note:** The product UI now uses the phrase "caregivers" wherever patients collaborate with others. Internal modules, database tables, and service names still use the historical `caregiver` label for continuity. When updating code, prefer the existing `caregiver*` identifiers unless there is a strong reason to migrate the underlying model.

## Technology Stack

### Core Infrastructure
- **Runtime**: Cloudflare Workers (V8 isolates at the edge)
- **Frontend**: React Router 7 with server-side rendering
- **Database**: Cloudflare D1 (SQLite) with Drizzle ORM
- **Storage**: Cloudflare R2 for document binaries
- **Queues**: Cloudflare Queues for async job processing
- **Cache**: Cloudflare KV with AES-GCM encryption for LLM responses
- **Analytics**: Cloudflare Analytics Engine for metrics and observability

### Application Layer
- **Language**: TypeScript with strict mode enabled
- **Validation**: Zod schemas for all inputs and API boundaries
- **Authentication**: Better Auth with Google OAuth, email/password, and session management
- **AI/ML**: Google Gemini (`gemini-3.1-pro-preview`) via `@google/genai` for document processing and reasoning
- **Payment Integration**: Stripe for service billing; external provider API for Amazon gift card rewards
- **Development & Quality**: Biome linting, Vitest testing, GitHub Actions CI/CD

### Development & Quality
- **Linting**: Biome for code formatting and static analysis
- **Testing**: Vitest with jsdom for unit and integration tests (758 test files)
- **Type Safety**: Full TypeScript coverage with comprehensive type inference
- **CI/CD**: GitHub Actions for automated testing and deployment

## Architecture

### Worker Services

Polaris employs a microservices architecture with specialized workers:

1. **App Worker** (`workers/app/index.ts`)
   - Main React Router SSR application
   - Handles all user-facing routes and pages
   - Session management and authentication
   - Co-located with UI components

2. **API Worker** (`workers/api/index.ts`)
   - RESTful API for external integrations
   - Token-based authentication with timing-safe comparison
   - Document upload coordination and queue management
   - CORS-enabled for cross-origin requests

3. **Document Worker** (`workers/doc/index.ts`)
   - Asynchronous document processing pipeline
   - R2 binary retrieval with checksum validation (MD5/SHA-256)
   - Gemini-powered text extraction from PDFs and images
   - Structured data extraction (diagnoses, treatments, biomarkers, timeline events, clinical implications, and report dates)
   - Prepares patient context snapshots; NCCN guideline analysis is triggered manually from the Guidelines page

4. **AI Worker** (`workers/ai/index.ts`)
   - Background AI task processing
   - Patient context aggregation from multiple documents
   - Deep search and research workflows
   - Encrypted LLM response caching with versioned keys

5. **Notification Worker** (`workers/notification/index.ts`)
   - Email notification delivery
   - Reminder scheduling and delivery
   - Queue-based retry logic with exponential backoff

6. **Payment Worker** (`workers/payments/index.ts`)
   - Reward batch processing
   - Amazon gift card distribution
   - Payment provider webhook handling
   - Ledger entry management

7. **Guideline Worker** (`workers/guideline/index.ts`)
   - Clinical guideline analysis against NCCN data
   - Patient profile matching to treatment protocols
   - Recommendation scoring and ranking

8. **Deep Search Worker** (`workers/deep-search/index.ts`)
   - Research workflow orchestration
   - Multi-step question refinement and exploration
   - Comprehensive literature synthesis

9. **Campaign Export Worker** (`workers/exports/index.ts`)
   - Asynchronous data export jobs for research campaigns
   - Generates encrypted export bundles
   - Stores results in R2 for secure download

10. **Payout Worker** (`workers/payouts/index.ts`)
    - Automates reward ledger processing
    - Batches pending payments for provider submission
    - Manages payout lifecycle and status tracking

11. **Cohort Worker** (`workers/cohorts/index.ts`)
    - Background patient-to-campaign matching
    - Evaluates eligibility criteria against patient records
    - Manages campaign enrollment opportunities

12. **Molecular Tumor Board Worker** (`workers/molecular-tumor-board/index.ts`)
    - Runs deep research across paired pathology and genomics reports using Gemini 3.1 Pro with Google Search grounding.
    - Employs a two-pass architecture: structured JSON extraction followed by comprehensive narrative generation.
    - Implements automated quality enforcement (word count, citations, references) with one-time regeneration retry.
    - Persists AI board reports to `molecular_tumor_board_reports` with PHI redaction.
    - Charges `MOLECULAR_TUMOR_BOARD_CREDITS` via the payment gate and emits metrics.

13. **Trial Matcher Worker** (`workers/trials/index.ts`)
    - Matches patients to clinical trials from ClinicalTrials.gov.
    - Uses batch screening and chain-of-thought assessment for high precision.
    - Implements hardened concurrency (one active job per patient) and robust retry logic with exponential backoff (up to 5 attempts).
    - Features tiered location matching (city/region/country) and de-duplication of matches via patient/NCT unique constraints.

14. Second Opinion Worker (`workers/second-opinion/index.ts`)
    - Generates AI-powered second opinions based on the latest patient context.
    - Allows users to submit specific focus questions for clinical review.

15. PDF Worker (`workers/pdf/index.ts`)
    - Asynchronously generates production-grade PDF versions of all AI reports (Guidelines, Second Opinion, Deep Search, MTB, Trials, Patient Education).
    - Uses `@react-pdf/pdfkit` for high-performance, edge-compatible PDF rendering with support for CJK characters (Chinese, Japanese, Korean) via dynamic font loading from R2.
    - Employs a custom markdown-to-PDF orchestration layer that handles complex clinical data structures, tables, and nested lists.
    - Stores generated PDFs in R2 for authenticated download and secure email delivery.

16. Pro Reports Worker (`workers/pro-reports/index.ts`)
    - Exclusive to Professional caregivers.
    - Generates HIS/EMR-ready clinical data and narrative notes from guideline analysis reports.
    - Produces plain-language patient education reports with actionable take-home advice.
    - Integrates with the shared PDF worker for professional report generation and uses the canonical LLM job runtime for resilience.

17. Analytics Monitors (`workers/analytics/*.ts`)
    - Specialized monitor workers that feed data into Cloudflare Analytics Engine.
    - Includes monitors for Cost, Streaming reliability, Doc Ingestion success, and Queue Reliability.
    - Supports synthetic smoke probes for non-production environment verification.

### Data Architecture

**Database Schema** (`app/lib/database/schema.ts`):
- **Users & Auth**: User accounts, sessions, OAuth providers, rate limiting, and `preferredLanguage` (source of truth for UI/AI).
- **Patient Profiles**: Health records, care plans, biomarkers, timeline events
- **Care Team**: Patient-caregiver relationships with invitation workflow
- **Messaging**: Threaded conversations with read receipts and attachments
- **Documents**: Upload metadata, processing jobs, insights, entities, annotations
- **AI Assistant**: Conversation sessions, message history, usage tracking
- **Tasks**: Patient todos with priority, due dates, and categories
- **Notifications**: Email queue, delivery tracking, user preferences
- **Payments**: Reward batches, ledger entries, transaction history
- **Guidelines**: Clinical protocol matches and recommendations

**Composite Indexes** for optimized queries:
- Patient document lookups by status and upload date
- Message threads by creation time and deletion status
- Todo filtering by patient, completion, and due date

### Security & Compliance

- **Authentication**: HTTP-only secure cookies with SameSite protection
- **Authorization**: Role-based access control (Patient, Caregivers, Admin)
- **Encryption**: AES-GCM for cached LLM responses with key versioning
- **Input Validation**: Zod schemas on all API boundaries and user inputs
- **SQL Injection Protection**: Parameterized queries via Drizzle ORM
- **XSS Prevention**: React auto-escaping with Content Security Policy (CSP) nonces
- **CSRF Protection**: SameSite cookies and origin validation
- **Rate Limiting**: Configurable limits on auth and API endpoints
- **Timing Attack Protection**: Constant-time string comparison for tokens
- **Audit Logging**: Document access and modification tracking
- **Data Sanitization**: Email/PII redaction in logs
- **Environment Isolation**: Explicit environment variable validation with Zod

### Observability

- **Structured Logging**: Context-aware logging with trace IDs across all workers
- **Metrics Collection**: Analytics Engine integration for performance tracking
- **Error Reporting**: Centralized error handling with `reportError` utility (ready for Sentry/Datadog)
- **Circuit Breakers**: Automatic failure detection with exponential backoff
- **Health Checks**: Worker status monitoring and queue depth tracking
- **Cost Monitoring**: Token usage, API calls, and resource consumption dashboards

## Recent Updates

**Professional Caregiver Membership (March 2026)**:
- **Exclusive AI Tools**: Introduced a "Professional" membership tier for caregivers, granting access to two new AI-powered tools: **HIS/EMR Clinical Input Generator** and **Patient Education Report**.
- **Clinical Documentation Support**: Professional caregivers can now generate structured clinical data and narrative consultation notes from guideline analysis reports, optimized for direct entry into Hospital Information Systems (HIS) or Electronic Medical Records (EMR).
- **Patient-Centric Reports**: Added the ability to generate plain-language, actionable take-home reports for patients at a 6th-8th grade reading level, complete with downloadable PDF versions.
- **Admin Grant Workflow**: Implemented an admin-only toggle in the caregiver management suite to grant or revoke Professional status, with full audit logging of membership changes.
- **Dedicated Worker Pipeline**: Deployed a new `pro-reports` worker utilizing the canonical LLM job runtime for high reliability and automated stuck-job recovery.

**AI Resilience (March 2026)**:
- **Canonical LLM Job Runtime**: Introduced a centralized system for managing background AI task lifecycles (Molecular Tumor Board, Clinical Trial Matching, Guideline Analysis, Second Opinion, and Deep Research).
- **Stuck-Job Sweepers**: Implemented automated detection and recovery (re-queuing) for tasks stuck in 'queued' or 'processing' states, significantly increasing pipeline reliability.
- **Unified Polling & State Tracking**: Standardized `/api/poll/*` endpoints to read from the canonical job state, providing consistent progress tracking and status indicators across all AI features.
- **Enhanced Retries & Idempotency**: Hardened the processing pipeline with explicit idempotency key support and refined retry logic (up to 5 attempts) to prevent duplicate processing and handle transient failures.

**Professional Report PDF Generation (Feb 2026)**:
- **Asynchronous PDF Engine**: Introduced a dedicated `pdf-worker` that generates high-quality medical reports using `@react-pdf/renderer` when AI tasks complete.
- **R2 Persistence**: All generated reports are stored securely in R2 with authenticated access controls.
- **Email Delivery**: Added support for sending PDF reports directly to clinicians or patients via the notification worker with Resend integration.
- **Split Action Menu**: Updated report UIs with a consistent "Download / Email / Print" split menu, featuring real-time status polling for PDF generation.

**Explore Tools "Run All" for Proxy Patients (March 2026)**:
- **One-Click Comprehensive Analysis**: Introduced a "Run All" feature in the Explore Tools page specifically for proxy patients. Caregivers can now trigger a full suite of AI reports (Guidelines, Second Opinion, Clinical Trials, and Molecular Tumor Board) in a single action.
- **Automated Tool Sequencing**: The system automatically fetches guideline recommendations first, persists the selection in `user_guideline_selections`, and then parallelizes subsequent AI tasks.
- **Targeted Polling Integration**: The Explore page uses a dedicated `/api/poll/explore-jobs` endpoint with the `useTargetedPolling` hook to efficiently track the progress of all triggered tasks simultaneously.
- **Enhanced Error Handling**: Robust handling for insufficient credits or missing document sources, with localized feedback for partial task failures.

**Admin & Settings Refinements (Feb 2026)**:
- **Sidebar Mobile Microinteractions**: Implemented auto-closing of the mobile sidebar on navigation and added tactile scale-press + ripple touch feedback to all sidebar navigation items for improved responsiveness.
- **Comprehensive Admin Suite**: Standardized the Admin console with consistent `Card` layouts, improved headers, and responsive action bars. Enhanced the `/admin/caregivers` and `/admin/users` management views.
- **Settings Overhaul**: Redesigned all settings pages (Appearance, Language, Notifications, Credits, Connections, Sessions) to follow a modern card-based architecture with optimized touch targets (44px) for mobile users.
- **Mobile Touch Targets**: Enforced a strict 44px minimum height for all interactive elements (buttons, form inputs, select triggers) to ensure accessibility on mobile devices.
- **Visual Consistency**: Unified the use of shadows, borders, and gradients across the dashboard and admin management interfaces.

**Targeted Polling & Admin Enhancements (Feb 2026)**:
- **Targeted Polling**: Replaced adaptive polling with a more efficient "targeted" mechanism. Pages (Documents, Guidelines, Second Opinion, Trials, Explore) now poll lightweight `/api/poll/*` endpoints for state signatures, triggering a full revalidation only when the underlying job state actually changes.
- **Admin Caregiver Management**: Introduced a dedicated `/admin/caregivers` section for listing, creating, and deleting caregiver accounts, along with patient connection management.
- **Manual Credit Adjustments**: Admins can now manually adjust user credit balances from the Users table with mandatory reason logging and full audit trail support.
- **Improved Legal Loading**: Refactored static legal pages (Privacy, Terms, Security) to use an asynchronous document loader, ensuring cleaner localization handling.

**Second Opinion 2.0 (Feb 2026)**:
- **Standalone Functionality**: Decoupled the Second Opinion feature from the Guideline Analysis pipeline. It can now be triggered independently based on the latest patient context snapshot, significantly reducing the time-to-value for patients.
- **Improved UI/UX**: Overhauled the Second Opinion dashboard with a new "Hero" section, simplified history, and support for custom focus questions without requiring a baseline guideline run.
- **Optimized Backend**: Refactored the `second-opinion` worker and queries to support independent execution and improved state management during the multi-stage generation process.

**Pricing Transparency & Credits (Feb 2026)**:
- **New Pricing Page**: Introduced a dedicated `/pricing` page that provides a clear breakdown of credit costs for all basic and advanced AI features.
- **Increased Free Trial Credits**: Boosted the sign-up bonus from 90 to 200 free credits, allowing new users to explore more advanced AI features (like Deep Search and Tumor Board) before needing to purchase credits.
- **Animated Credit Balance**: Added real-time animations and toast notifications when credits are deducted or balances change, improving user awareness of credit consumption.

**Document Date Extraction & Management (Feb 2026)**:
- **Automated Date Extraction**: The document processing pipeline now extracts the report issue date or specimen collection date from medical records, ensuring chronological accuracy without manual entry.
- **Inline Date Editing**: Users and caregivers can now edit the document date directly from the document list.
- **Cascading Date Updates**: Updating a document's date automatically updates the associated timeline events and biomarker readings, maintaining data integrity across the entire patient record.

**Intelligent Document Extraction & Privacy (Feb 2026)**:
- **Cross-Document De-duplication**: Improved the document extraction pipeline to be context-aware. It now fetches existing patient findings (timeline, biomarkers) and instructs the AI to avoid re-extracting previously recorded data or historical results referenced for comparison.
- **On-the-fly PHI Redaction**: Gemini-based extraction now includes explicit instructions for PHI redaction (names, addresses, etc.) directly in the prompt, reducing the need for post-processing while maintaining clinical accuracy.
- **Improved Biomarker Flagging**: Refined the flagging logic to trigger if a value is outside *either* the minimum or maximum reference bound, providing more robust alerts for lab results.

**Clinical Insights & Enhanced Context (Feb 2026)**:
- **Biomarker Unit Standardization**: Implemented an automated conversion system that normalizes lab results from various units (e.g., mg/dL to mmol/L) to international standard units (SI), ensuring consistent trending across different lab providers.
- **Enhanced Patient Context Snapshot**: Significantly improved the system-wide patient context aggregation. Snapshots now include smart truncation (24k char budget), expanded reference ranges, and up to 3 historical readings per biomarker to surface clinical trends to AI features.
- **Clinical Implications**: Introduced a specialized `clinicalImplications` field for medical documents, surfacing key medical takeaways directly in the Summary tab for patients and caregivers.
- **Improved Biomarker Tracking**: Added support for qualitative biomarkers (e.g., genomic variants, IHC results) alongside standardized numeric results.
- **Robust Date Handling**: Implemented local date preservation for date-only values (self-reports, biomarker readings) to prevent timezone-related date shifts.

**UI/UX & Localization Refinements (Feb 2026)**:
- **Robust Date Handling**: Implemented local date preservation for date-only values (self-reports, biomarker readings) to prevent timezone-related date shifts, ensuring accuracy across global users.
- **Improved Self-Reports**: Enhanced the self-report entry experience by defaulting the recording date to the user's local today and ensuring stable chronological sorting (recorded date followed by creation time).
- **Legal Compliance Consolidation**: Centralized jurisdiction-specific legal documents (Terms of Service, Privacy Policy) into `legal-documents.ts` for all 14 supported locales, including specific references to local data protection laws (e.g., PDPA, GDPR, PIPL).

**Account-Level Language Preference Overhaul (Feb 2026)**:
- **Unified Source of Truth**: Migrated language preferences from `patientProfiles` to the `user` table, enabling consistent language handling for all roles (Patients, Caregivers, Admins).
- **Language Mismatch Protection**: Implemented UI-level guards that detect and hide guideline analyses or second opinions generated in a language different from the user's current account preference, providing a clear path for regeneration.
- **On-the-fly AI Translation**: Added a specialized API for caregivers to translate patient-facing AI reports into their own preferred language within the workspace, improving collaborative review.
- **Onboarding Integration**: Added language selection to the sign-up and profile completion flows, ensuring users start with their preferred language immediately.
- **Session Syncing**: Implemented automatic synchronization in the root loader to keep the `__polaris_lang` cookie aligned with the account preference, eliminating the need for manual toggles in the dashboard.
- **Service Refactoring**: Introduced `user-language.server.ts` to centralize language resolution across the app and workers, deprecating the role-specific `patient-language.server.ts`.

**Authentication & OAuth Refinement (Feb 2026)**:
- **Robust OAuth Redirects**: Updated social sign-in logic to use `redirectDocument` and manually preserve Better Auth state cookies, preventing session loss and flashing during the OAuth flow.
- **Improved Error Handling**: Centralized authentication error routing to `/api/auth/error` and refined the error boundary components to ensure a smoother recovery experience during failed sign-in attempts.

**Mobile UI/UX & Localization Overhaul (Feb 2026)**:
- **Touch Target Optimization**: Standardized interactive elements (bottom nav, sidebars, messaging) to meet 44px minimum touch targets for better accessibility.
- **Responsive Data Tables**: Introduced `ResponsiveDataTable` which automatically switches from tables to card-based layouts on mobile, starting with the Admin Patient list.
- **Improved Workspace Navigation**: Replaced the Sheet-based mobile navigation in the caregiver workspace with a horizontally scrollable pill-based tab bar for faster access.
- **Smooth UI Transitions**: Implemented CSS transform-based transitions for the messaging sidebar to eliminate layout shifts during navigation.
- **i18n Code Splitting**: Overhauled the localization system to use dynamic imports, ensuring only the active locale is loaded at runtime, reducing initial bundle size.

**Clinical Decision Support & Localization (Feb 2026)**:
- **Trial Matcher Overhaul**: Refactored the matching engine into a multi-phase asynchronous pipeline (`search` → `assess` → `finalize`) using Cloudflare Queues and KV checkpointing. This improves reliability for large matching sets and provides granular 0-100% progress tracking for users. Added a caching layer to avoid redundant runs for the same patient context.
- **Trial Matcher Hardening**: Implemented hardened concurrency (one active job per patient) and unique NCT ID constraints to prevent duplicate assessments. Added robust retry logic with exponential backoff and improved location matching with tiered city/region/country resolution.
- **AI Model Upgrade**: Migrated high-reasoning tasks (Guidelines, Second Opinion, Deep Search, Molecular Tumor Board) to Google Gemini (`gemini-3.1-pro-preview`) for improved analytical precision and grounded reasoning.
- **Document Detail UI Refactor**: Simplified the document detail page to focus on high-value content (Summary, Full Text, Original) while relegating technical metadata and job history to a secondary "Info" panel. Removed legacy "Quick Take" branding and secondary "Highlighted Findings" to reduce cognitive load for patients.
- **Secure Messaging Redesign**: Overhauled the messaging UI with a responsive split-pane layout (`app/components/messaging/redesign/`), persistent sidebar, and avatar support. Introduced `ConversationSidebar` and `ConversationView` for a native-app feel, retaining real-time polling (20s) and email notifications.
- **MTB UI/UX Refactor**: Redesigned the Molecular Tumor Board interface to match the Deep Search layout, featuring a 360px sidebar, gradient report cards, and a simplified "Latest Report" view.
- **Horizontal Sticky Navigation**: Replaced the clinical view sidebar with a space-efficient horizontal sticky tab bar that responds to manual clicks, ensuring the navigation is always accessible without taking up vertical real estate or causing unnecessary URL tracking during scrolling.
- **AI Report Quality Enforcement**: Added an automated quality layer that checks word count, inline citations, and reference counts, with automatic regeneration if thresholds aren't met.

**Admin & Support Suite Overhaul (Jan-Feb 2026)**:
- **Caregiver Management**: Full admin capabilities to list, create, and delete caregiver accounts (`/admin/caregivers`), including managing patient connections.
- **User Credit Adjustments**: Admins can now manually adjust user credit balances (e.g., for refunds or bonuses) directly from the Users table, with full audit logging.
- **Support Queue UX**: The caregiver queue features real-time updates via `EventSource`, severity-based grouping, and integrated analytics.

**System Optimizations (Jan 2026)**:
- **Biomarker Extraction**: Enhanced prompt engineering to explicitly preserve negative/normal results (e.g., wild-type, not detected) and germline findings, ensuring comprehensive structured data for tumor board analysis.
- **Robust Value Normalization**: Improved parsing of qualitative biomarker values to handle cases where models return non-numeric findings (e.g., "Positive", "2+") in the numeric value field.

**Privacy & Safety (Dec 2025)**:
- **Immediate PHI Scrubbing**: OCR outputs in the document worker are now anonymized before storage or downstream processing to prevent patient identifiers from persisting in markdown, summaries, or logs.
- **Safer Logging**: Document ingestion logs omit patient identifiers while preserving traceability via job and trace IDs.
- **Anonymizer Tuning**: Clinical headings (e.g., Assistant, Oncology) are preserved while still redacting real names; IPv6 detection tightened to avoid false positives.
- **Operational Note**: `pnpm typegen` may require a writable Wrangler config directory and permission to bind `127.0.0.1`; run outside sandboxes or set `HOME/XDG_CONFIG_HOME` appropriately if it fails locally.

**System Optimizations (Dec 2025)**:
- **Gemini Model Unification**: Consolidated document OCR/extraction and summarization on Google Gemini (`gemini-3-flash-preview`) without remote OCR dependencies.
- **Payment Safety**: Implemented automatic refunds for failed jobs (Deep Search, Guidelines, Trial Matcher) and cached results to ensure accurate credit consumption.
- **Storage Hygiene**: Added automatic cleanup of orphaned R2 binaries if database persistence fails during upload.
- **Biomarker Visualization**: Enhanced chart robustness for partial dates and non-numeric values.
- **Biomarker Normalization**: Implemented automatic stripping of specimen qualifiers (e.g., "Serum", "Plasma") to unify biomarker tracking and trending across different data sources.
- **Multi-Provider AI Gateway**: Implemented an abstraction layer to support OpenAI-compatible endpoints (e.g., OpenRouter) as a fallback or primary AI provider. This enhances system resilience by allowing failover from Google Gemini to alternative providers when quotas are exceeded or services are unavailable.
- **Model Consolidation**: Standardized high-reasoning tasks (Guidelines, Second Opinion) on Google Gemini (`gemini-3-flash-preview`).
- **Document Processing Reliability**: Implemented concurrency limits and exponential backoff retries for Gemini extraction to prevent rate limiting. Failed extractions now transition to a `manual_review` status instead of failing outright, allowing for human intervention.
- **Race Condition Handling**: Added "superseded" status for document jobs to prevent stale processing tasks from overwriting newer data. Enforced strict job ordering to ensure the latest document version always wins.
- **Structured Data Integrity**: Enhanced transactional safety during structured data persistence with fallback mechanisms and robust error handling.
- **Biomarker Visualization**: Improved date parsing logic and reference range visualization in biomarker history charts.
- **AI Configuration**: Optimized output token limits (64k) across Deep Search, Guideline, and Second Opinion workers for better latency and cost efficiency.
- **Transactional Integrity**: Structured data persistence now uses database transactions to ensure atomicity when saving timeline events, biomarkers, and entities.
- **AI Model Upgrade**: Migrated core cognitive services to Google Gemini (`gemini-3-flash-preview`) for improved reasoning and reduced latency.
- **Trial Matcher**: Enhanced matching engine with batch processing and chain-of-thought assessment for higher precision
- **Strict Output Validation**: Hardened JSON generation across Deep Search, Guideline, and Second Opinion workers
- **Second Opinion 2.0**: Major upgrade to the second opinion workflow. Now automatically generates insights based on the latest patient context (no prior guideline run needed), features a new 'Hero' UI for clear status tracking, and allows users to submit specific focus questions alongside standard clinical checks.
- **Dashboard UI Enhancements**: Standardized 'Hero' headers across Deep Search, Guidelines, and Trial Matching pages with improved visual hierarchy, gradients, and responsive layouts.
- **Payment Infrastructure**: Integrated Stripe for service billing and credit management

**Document Intelligence (Nov 2025)**: Automated the entire ingestion path so every uploaded record produces:
- Structured timelines and biomarker rows (see `app/lib/documents/structured-extraction.ts`)
- Clinical implications surfaced directly in the document Summary tab
- NCCN guideline scorecards that you trigger on-demand from the Guidelines page using the latest patient context snapshot

**Caregivers Design and Features (Nov 2025)**:
The caregivers model has been enhanced to provide comprehensive tools for patient collaboration and care management. Key aspects include:
- **Relationship Management**: Patients can invite family, friends, or professional caregivers to join their care circle with a guided invitation workflow, managing multiple connections. Caregivers can accept invitations and manage their connections to various patients.
- **Secure Messaging**: HIPAA-compliant threaded conversations with read receipts enable seamless communication between patients and their caregivers.
- **Role-Aware AI Assistant**: A specialized AI assistant provides role-aware prompts tailored for caregiver-specific tasks, offering intelligent assistance for managing patient care.
- **Patient Monitoring**: Caregivers gain a dashboard view of assigned patients, including status indicators and critical health data (with patient permission).
- **Task Coordination**: Tools to help patients manage care plans, medication reminders, and appointments, ensuring coordinated care.
- **Document Access**: Secure access to shared medical records with comprehensive audit logging, maintaining data privacy and compliance.
- **Access Controls**: Comprehensive access controls and authorization guards ensure that caregivers only access patient data relevant to their role and permissions.

**Caregiver Workspace Features (Dec 2025)**:
A comprehensive patient workspace for caregivers with permission-based access control and audit logging:
- **Timeline**: View patient health events with filters and CSV export (read-only)
- **Biomarkers**: View lab results, add new readings (manage permission required), and track trends with charts
- **Documents**: Access to patient medical records with view/edit permissions
- **Messages**: Secure threaded communication with the patient and caregivers
- **Tasks**: View and manage patient tasks with kanban board interface (manage permission required)
- **Guidelines**: View NCCN guideline analyses and trigger new analyses (manage permission required)
- **Trials**: View clinical trial matches and trigger new matching runs (manage permission required)
- **Second Opinion**: View AI-generated second opinions and request new reports (manage permission required)
- **Deep Search**: View research results and initiate new deep searches (manage permission required)
- **Assistant**: Read-only view of patient's AI assistant conversation history
- **Self Reports**: View patient-reported symptoms and add new entries (manage permission required)
- **Access**: Manage caregivers permissions and view audit logs
- **Feature Access Control**: Centralized permission system with `ensureFeatureAccess` and `withAuditLog` utilities
- **Comprehensive Audit Trail**: All caregivers actions logged with actor, resource, and metadata for HIPAA compliance
- **Queue Management**: Enhanced caregiver queue with real-time updates, multi-criteria sorting (severity, unread), persistent filters, and quick-stat metrics.
- **Workspace UX**: Redesigned patient header with "Quick Actions" shortcuts and improved information hierarchy.

**Mobile UI/UX Improvements (Nov 2025)**: Comprehensive mobile-first design system overhaul:
- **Responsive Dialog System**: New `ResponsiveDialog` component renders as Dialog on desktop and swipeable bottom Sheet on mobile (768px breakpoint)
- **Touch-Optimized Components**: All interactive elements meet 44px minimum touch target (Apple/Android HIG standards)
- **iOS Auto-Zoom Prevention**: Form inputs use `text-base` (16px) on mobile to prevent Safari zoom on focus
- **Mobile-First Sizing**: Button, Input, Select, Tabs, Label, and Command components use larger sizes on mobile with `md:` breakpoint variants
- **Navigation Enhancements**: `MobileBackButton` component for mobile navigation, `ScrollToTop` for long pages
- **Horizontal Scroll Pattern**: `HorizontalScroll` component for dense data cards (dashboard metrics) on mobile
- **Animation Optimization**: Mobile-optimized stagger timing (0.05s vs 0.12s desktop) using `getStaggerDelay()` helper
- **Safe Area Support**: CSS `env(safe-area-inset-*)` for notched device compatibility

**Code Quality & Standards (Jan 2025)**: Comprehensive code review and improvements:
- Enhanced error monitoring with structured error reporting (`app/lib/utils/error-reporting.server.ts`)
- Admin user configuration moved from JSON files to environment variables for security
- Improved JSON parsing with proper error context and logging
- Explicit checksum algorithm specification (MD5/SHA-256) in document processing
- Added composite database indexes for common query patterns (documents, messages, todos)
- Established logging standards with `LOGGING_STANDARDS.md` guide
- Fixed silent error swallowing in email delivery with monitoring integration

## Key Features

### Patient Experience
- **Health Dashboard**: Centralized view of biomarkers, timeline events, upcoming tasks
- **Document Management**: Upload medical records with automatic AI extraction and categorization
- **Clinical Insights**: Auto-generated summaries, entity extraction, and guideline matching
- **AI Assistant**: Conversational interface for health questions with context-aware responses
- **Task Management**: Medication reminders, appointment tracking, and care plan todos
- **Caregivers**: Invite and collaborate with family, friends, or professional caregivers
- **Secure Messaging**: HIPAA-compliant threaded conversations with attachments
- **Clinical Trials**: Browse and match to relevant research opportunities
- **Guidelines**: Personalized NCCN treatment protocol recommendations

### Caregivers Experience
- **Patient Monitoring**: Dashboard view of assigned patients with status indicators
- **Relationship Management**: Accept invitations and manage multiple patient connections
- **Collaborative Messaging**: Secure communication channels with read receipts
- **AI Assistant**: Role-aware prompts for caregiver-specific tasks
- **Task Coordination**: Help patients manage their care plans and reminders
- **Document Access**: View shared medical records with audit logging

### Admin Experience
- **User Management**: Account administration and role assignment
- **System Monitoring**: Real-time metrics, queue depths, worker health
- **Analytics Dashboard**: Usage statistics, cost tracking, performance metrics
- **Configuration**: Environment variable management, feature flags

### AI & Intelligence
- **Document Extraction**: Gemini-powered OCR and entity recognition for medical documents
- **Structured Data**: Automatic extraction of diagnoses, treatments, medications, test results
- **Timeline Generation**: Chronological health event reconstruction from documents
- **Biomarker Tracking**: Automated parsing and trending of lab results
- **Guideline Matching**: NCCN protocol analysis with personalized recommendations
- **Professional AI Tools**: HIS/EMR clinical input generation and plain-language patient education reports (exclusive to Professional caregivers).
- **Molecular Tumor Board**: Pairs pathology and genomics reports using Gemini 3.1 Pro + Search grounding to generate multidisciplinary summaries, pathway analysis, and therapy considerations (paywall-gated credits).
- **Deep Search**: Multi-step research workflows with question refinement using Gemini 3.1 Pro.
- **Professional PDF Generation**: Automated rendering of medical reports into downloadable PDF format with support for secure email delivery.
- **Context Aggregation**: Patient health summaries from distributed document corpus
- **Encrypted Caching**: AES-GCM encrypted LLM responses with 24-hour TTL

### Integration & APIs
- **RESTful API**: Token-authenticated endpoints for document upload and management
- **Webhook Support**: Payment provider callbacks, external event notifications
- **OAuth Integration**: Google authentication for seamless user onboarding
- **Email Delivery**: Transactional emails for verification, password reset, notifications
- **Payment Processing**: Amazon gift card rewards via external provider API

## Repository Layout
- `app/`: Route modules, loaders, UI components, and co-located assets.
- `app/routes/dashboard/`: Patient and caregiver (caregivers) dashboards, including messaging and patient management.
- `app/routes/dashboard/caregiver.$patientId/`: Caregiver workspace routes with dedicated views for each patient feature:
  - `_layout.tsx`: Tabbed navigation for caregiver workspace with breadcrumbs and patient context
  - `assistant.tsx`: Read-only view of patient's AI assistant conversations
  - `biomarkers.tsx`: View and manage patient biomarkers with charts and trending
  - `deep-search.tsx`: View and trigger deep literature searches
  - `guidelines.tsx`: View and run NCCN guideline analyses
  - `second-opinion.tsx`: View and generate AI second opinion reports
  - `self-reports.tsx`: View and add patient self-reported symptoms
  - `timeline.tsx`: View patient health timeline with filters and export
  - `trials.tsx`: View and trigger clinical trial matching
- `app/components/caregiver/`: Caregivers-facing UI components (sidebar, layouts). Filenames retain the `caregiver` prefix for internal consistency.
- `app/components/patient/`: Patient-specific UI components and workspace.
- `app/components/ui/`: Shared UI primitives including mobile-optimized components:
  - `responsive-dialog.tsx`: Dialog/Sheet hybrid for desktop/mobile
  - `horizontal-scroll.tsx`: Touch-friendly horizontal scrolling container
  - `mobile-back-button.tsx`: Navigation back button for mobile
  - `scroll-to-top.tsx`: Floating scroll-to-top button
  - `pull-to-refresh.tsx`: Pull-to-refresh gesture handler
  - `alert.tsx`: Alert component with variants for info, warning, and errors
- `app/lib/`: Shared server helpers (auth, database, bindings) plus `database/schema.ts`.
- `app/lib/services/`: Business logic (caregiver-access, messaging, assistant-workspace, support-workspace-features).
  - `support-workspace-features.server.ts`: Centralized feature access control and audit logging for caregiver workspace
- `app/lib/guards/`: Authorization guards for role-based access control.
- `app/lib/assistant/`: AI assistant prompts and role-aware templates.
- `app/lib/motion/`: Framer Motion patterns and mobile-optimized animation constants.
- `app/hooks/`: React hooks including `use-mobile.ts` for responsive behavior.
- `app/lib/constants/breakpoints.ts`: Unified breakpoint system (768px mobile threshold).
- `workers/`: Worker entrypoints; cross-worker utilities reside in `workers/shared/` with bindings defined in `workers/shared/bindings.ts`.
- `drizzle/`: SQL migrations generated via `drizzle-kit`; seed data under `app/lib/database/`.
- `tests/`: Vitest specs, including caregiver access (caregivers), messaging, and assistant role awareness tests.
- `docs/`: Operational guides (`docs/operations/local-development.md`, `cloudflare-deployment.md`, etc.).
- `.github/workflows/`: CI pipelines for lint, typecheck, and tests.

## Document Intelligence Pipeline

Polaris now extracts structured insights for every document as part of the doc-worker queue:

1. **Ingestion (`workers/doc/index.ts`)**
   - Fetches the binary from R2, validates checksums, and stores markdown/summary chunks in `document_insights`.
   - AI models are instructed to redact PHI (names, addresses, etc.) during extraction while preserving clinical accuracy and terminology.
   - Infers document type using inline `Document Type:` cues and pathology/genomics/radiology heuristics to guide downstream pairing (e.g., tumor board).
   - Performs intelligent cross-document de-duplication by injecting existing patient context into the AI prompt to avoid re-extracting previously recorded findings.
   - Calls `extractStructuredInsights` to coerce the Gemini response into normalized diagnoses/treatments/biomarkers/timeline events, clinical implications, and report dates. Results are persisted to `timeline_events`, `biomarker_results`, `document_entities`, `document_insights`, and `documents.documentDate`.
   - Updates the patient context snapshot used by guideline analysis; guideline runs are initiated manually from the Guidelines page (no automatic post-ingestion analysis).
2. **UI Surfaces**
   - **Documents**: The Summary tab now shows “Clinical notes” using the structured implications, and the full text tab reflects reviewer edits.
   - **Timeline & Biomarkers**: Empty-state copy explains that uploads auto-populate these views, while manual entry remains available.
   - **Guidelines**: Start/restart CTA kicks off guideline analysis; the page refreshes when the manual run completes.

3. **Telemetry**
   - Metrics `doc.gemini_extraction` and `doc.guideline_analysis` capture latency/success/failure counts; watch these in the analytics dashboard.

If you extend the pipeline (new entity types, alternative guideline sources, etc.), remember to:
- Update `extractStructuredInsights` prompts + normalization helpers.
- Add schema columns via Drizzle migrations before writing new data.
- Run `pnpm typegen` whenever worker bindings or config files change.

## User Roles

Polaris supports three primary user roles:
- **Patient**: Manages personal health data, invites caregivers, uses AI assistant
- **Caregivers** (internally `caregiver_*`): Monitors patient health data (with permission), participates in secure messaging, leverages role-aware AI assistant tools. Now includes the ability to manage **Proxy Patients** and a **Professional** membership tier for advanced clinical and education reporting.
- **Admin**: Platform administration and user management. Includes the ability to grant or revoke Professional status for caregivers.

### Proxy Patients
Proxy patients are a specialized category of patient records managed entirely by a caregiver.
- They have no authentication credentials and cannot log in.
- All platform interactions (document uploads, AI runs, task tracking) are performed by the owning caregiver.
- AI credit costs are billed directly to the caregiver's account via `resolveBillingUserId`.
- Designed for patients who are unable or reluctant to use digital platforms directly.

## Admin access
- Local development: seed an admin with `pnpm db:create-admin` (defaults in `app/lib/auth/admin-defaults.json`: `admin@example.com` / `admin@8899` / `admin_user_default`), then sign in via `/auth/sign-in` and open `/admin`.
- Staging/production: provision admins with strong credentials, add their IDs to `ADMIN_USER_IDS`, and follow the detailed checklist in `docs/operations/admin-manual.md`.

## Authentication Architecture

Polaris uses **explicit header-based authentication** consistently across all routes. React Router middleware has been intentionally removed due to a framework bug where actions with middleware enabled don't execute their handler code.

### Auth Pattern

All protected routes use explicit authentication checks:

```typescript
export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  // route logic...
}

export async function action({ request }: Route.ActionArgs) {
  const { user } = await requireUser(request.headers);
  // action logic...
}
```

### Available Auth Functions

From `app/middlewares/auth-guard.ts`:
- `getCurrentSession(headers: Headers)`: Returns session or null (no error)
- `getCurrentUser(headers: Headers)`: Returns user or null (no error)
- `requireUser(headers: Headers)`: Returns session or throws error
- `ensureFreshSession(request: Request)`: Validates session freshness, redirects if stale

All auth functions accept `request.headers` to ensure explicit, testable authentication without relying on framework middleware.

## Production Readiness

### Security Checklist
✅ **Authentication & Authorization**: Secure session management with role-based access control
✅ **SQL Injection**: Parameterized queries via Drizzle ORM throughout
✅ **XSS Prevention**: React auto-escaping with CSP nonces
✅ **CSRF Protection**: SameSite cookies and origin validation
✅ **Encryption**: AES-GCM for cached sensitive data with key rotation support
✅ **Rate Limiting**: Auth and API endpoint protection
✅ **Timing Attacks**: Constant-time token comparison
✅ **Input Validation**: Zod schemas on all boundaries
✅ **Audit Logging**: Document access tracking
✅ **Secure Headers**: HTTPS enforcement, secure cookie flags

⚠️ **Recommended Before Production**:
- Integrate `reportError` utility with Sentry or Datadog for real-time alerting
- Configure ADMIN_USER_IDS environment variable with production admin accounts
- Enable external monitoring service for failed email delivery tracking
- Complete HIPAA compliance assessment and documentation
- Implement data encryption at rest for PHI (if required by compliance needs)
- Set up automated backup strategy for D1 database
- Configure WAF rules and DDoS protection

### Performance Optimization
- **Edge Caching**: Static assets served from Cloudflare CDN
- **Database Indexes**: Composite indexes on high-traffic query patterns
- **LLM Response Caching**: 24-hour encrypted cache reduces API costs by ~80%
- **Queue-Based Processing**: Async document processing prevents request timeouts
- **Circuit Breakers**: Automatic failure handling with exponential backoff
- **Connection Pooling**: Drizzle ORM connection management

### Monitoring & Alerting
- **Metrics**: `doc.gemini_extraction`, `doc.guideline_analysis`, worker execution times
- **Error Tracking**: Structured logging with trace IDs for request correlation
- **Queue Health**: Monitor queue depths and processing lag
- **Cost Tracking**: Gemini token usage, Worker requests, D1 queries, R2 operations
- **SLO Dashboard**: Available in `docs/operations/` for uptime and latency tracking

### Scalability
- **Horizontal Scaling**: Workers auto-scale based on request volume
- **Queue Capacity**: Cloudflare Queues handle burst traffic with retry logic
- **Database**: D1 supports up to 10GB per database with read replicas
  - **Migration limitation**: D1 remote migrations do not support `CREATE TEMP TABLE`, multi-statement transactions, or CTEs with side effects. Keep migration files to simple DDL statements. Pre-checks (e.g., duplicate detection) should be run separately via `wrangler d1 execute`.
- **Storage**: R2 provides unlimited document storage with 11 9's durability
- **Rate Limiting**: Configurable per-user and per-endpoint limits

## Getting Started
1. Install prerequisites (Node ≥ 18.19, pnpm ≥ 9, Wrangler CLI ≥ 4.42).
2. `pnpm install --frozen-lockfile`
3. Generate env artifacts: `pnpm env:generate && cp .dev.vars.example .dev.vars && pnpm env:check`.
4. Ensure Wrangler configs exist (`wrangler.jsonc`, `wrangler.*.jsonc`) and regenerate types: `pnpm typegen`.
5. Apply database migrations: `pnpm db:apply` (includes caregivers and messaging tables).
6. Start local dev with `pnpm dev` (React Router dev server + Workers dev).

## Key Scripts
- `pnpm dev`: React Router dev server with Workers runtime.
- `pnpm build`: Production bundle for Workers deployment.
- `pnpm lint` / `pnpm lint:fix`: Biome + TypeScript checks (fix also formats).
- `pnpm test`, `pnpm test:watch`, `pnpm test:coverage`: Vitest runs with optional coverage.
- `pnpm loadtest`: Stress the ingestion pipeline (see `docs/operations/load-test.md`).
- `pnpm deploy`: Build and deploy the primary worker (bindings must exist).
- `pnpm db:*`: Drizzle migration, apply, and seeding helpers.

## Development Workflow
Follow Biome defaults (2-space indent, double quotes) and kebab-case route files. Always access Cloudflare resources through `@workers/shared/bindings`; add new bindings there and rerun `pnpm typegen`. Install Lefthook with `pnpm prepare` so pre-commit hooks run `pnpm check` and `pnpm typecheck`. Use `~/*` and `@workers/*` aliases for shared imports.

## Testing & Quality

### Test Coverage
- **758 test files** covering business logic, UI components, and worker functions
- **Vitest with jsdom** for component testing and browser simulation
- **Integration tests** for queue workflows (reminders, payments, document processing)
- **Type safety** with 100% TypeScript coverage and strict mode enabled

### Test Categories
- **Unit Tests**: Individual function and component testing
- **Integration Tests**: Worker queue processing and database operations
- **E2E Tests**: Complete user workflows (document upload, messaging, AI assistant)
- **API Tests**: Worker endpoint validation and error handling
- **Security Tests**: Authentication, authorization, and input validation

### Quality Assurance
- **Linting**: Biome for code formatting, static analysis, and security scanning
- **Type Checking**: Strict TypeScript with comprehensive error handling
- **Code Coverage**: Automated coverage reporting with minimum thresholds
- **Pre-commit Hooks**: Lefthook integration ensures code quality before commits

### Running Tests
```bash
# Run all tests
pnpm test

# Run specific test suites
pnpm vitest run tests/reminders.integration.test.ts
pnpm vitest run tests/payments.worker.test.ts

# Generate coverage report
pnpm test:coverage

# Watch mode for development
pnpm test:watch
```

## Deployment & Operations

### Environment Configuration
- **Environment Variables**: Managed via `config/env.manifest.json` and `workers/shared/bindings.ts`
- **Secret Management**: `.dev.vars` for local development, Wrangler secrets for production; run `pnpm env:push -- --env <environment>` to push all secrets (including `GEMINI_API_KEY` for the molecular tumor board worker)
- **Worker Bindings**: Auto-generated TypeScript types via `pnpm typegen`
- **Queue Names**: Consistent naming across `wrangler.*.jsonc` files (e.g., `polaris-notifications`)

### Deployment Pipeline
```bash
# Environment setup
pnpm env:generate && cp .dev.vars.example .dev.vars
pnpm typegen

# Database setup
pnpm db:apply  # Apply migrations (local)

# Development
pnpm dev  # Local development with hot reload

# Production deployment
pnpm build
pnpm deploy
```

### Operational Playbooks
- **Local Development**: Complete setup guide in `docs/operations/local-development.md`
- **Cloudflare Deployment**: Step-by-step deployment with monitoring setup
- **Rollback Procedures**: Rapid rollback strategies for failed deployments
- **SLO Monitoring**: Service Level Objectives and dashboard configuration
- **Troubleshooting**: Common issues and resolution procedures

### Infrastructure Management
- **Multi-environment Support**: Development, staging, and production configurations
- **Secret Rotation**: Automated secret updates via `pnpm env:push -- --env <environment>`
- **Resource Scaling**: Workers auto-scale based on request volume and queue depth
- **Cost Optimization**: Gemini token caching and efficient query patterns
- **Backup Strategy**: Automated database backups and disaster recovery procedures

### Monitoring & Observability
- **Real-time Metrics**: Queue depths, processing times, error rates
- **Performance Dashboards**: Worker latency, database query performance
- **Alert Configuration**: Threshold-based alerts for system health
- **Log Aggregation**: Centralized logging with structured formats
- **Security Monitoring**: Failed authentication attempts and unusual activity patterns

#### Analytics Engine Setup Checklist

Use this checklist when bootstrapping analytics in a new Cloudflare account
or when revalidating staging/production telemetry.

1. **Provision Cloudflare resources**
   - Create or confirm Analytics Engine dataset: `polaris-metrics`.
   - Create an API token for Analytics Engine SQL queries and save it as
     `ANALYTICS_API_TOKEN`.
   - Confirm the Cloudflare account id used by monitor workers in
     `wrangler.analytics-*.jsonc` (`ANALYTICS_ACCOUNT_ID`).

2. **Confirm Polaris worker bindings**
   - Every emitting/monitor worker must bind `METRICS` to
     `polaris-metrics` via `analytics_engine_datasets`.
   - Quick audit:

```bash
rg -n "analytics_engine_datasets|METRICS|polaris-metrics" wrangler*.jsonc
```

3. **Configure and push Polaris secrets**
   - Add required values to `.dev.vars` (`ANALYTICS_API_TOKEN`,
     `RESEND_API_KEY`, and standard platform secrets).
   - Validate and push:

```bash
pnpm env:check
pnpm env:push:staging
# or
pnpm env:push:production
```

4. **Deploy workers**

```bash
pnpm deploy:all:staging
# or
pnpm deploy:all:production
```

5. **Verify end-to-end telemetry**
   - Trigger monitor workers and confirm `ok: true` responses.
   - Confirm recent events exist for:
     - `http.request`
     - `queue.job`
     - `db.query`
     - `r2.operation`
   - Confirm monitor rollups are being written:
     - `analytics.cost_window`
     - `analytics.streaming_window`
     - `analytics.doc_ingestion_window`
     - `analytics.queue_reliability_window`

6. **Run non-production smoke probe**

```bash
pnpm wrangler dev --config wrangler.analytics-smoke.jsonc --env development
curl http://127.0.0.1:8787/
```

For post-deploy acceptance, use
`docs/operations/monitoring.md` (staging checklist) and
`docs/operations/metrics-catalog.md` (event schema contract).

---

## Contributing

### Development Standards
- **Code Style**: Biome configuration with 2-space indentation and double quotes
- **File Naming**: kebab-case for route files, PascalCase for components
- **Import Paths**: Use `~/*` for app modules and `@workers/*` for worker utilities
- **Localization**: Use `useTranslations()` for copy and pass `useI18n().language` into `formatDate(...)` for user-facing dates (see `docs/architecture/localization.md`)
- **Type Safety**: All functions must have proper TypeScript annotations
- **Error Handling**: Use `reportError` utility for production error monitoring

### Security Requirements
- **Input Validation**: All user inputs must be validated with Zod schemas
- **Authentication**: Use explicit header-based auth in all protected routes
- **Data Sanitization**: Never log PII or sensitive information
- **Review Process**: All code changes require security review

### Documentation
- **API Documentation**: Update OpenAPI specs for new endpoints
- **Database Changes**: Document schema modifications in migration files
- **Feature Documentation**: Update README and user guides for new features
- **Commit Messages**: Follow conventional commit format for better changelog generation

---

## License

This project is proprietary and confidential. All rights reserved.

## Support

For technical support and questions:
- Internal documentation: `docs/` directory
- Operational procedures: `docs/operations/`
- Architecture discussions: Technical design documents
- Security concerns: Report via internal security channels
