# Professional Report PDF Generation — Design Doc

**Date**: 2026-02-27
**Status**: Implemented

## Problem

Polaris currently uses `window.print()` with CSS `@media print` rules for report output. This produces inconsistent results: broken page breaks, browser-dependent styling, ugly print dialogs, and no direct PDF download or email delivery capability.

## Decision Summary

| Decision | Choice |
|----------|--------|
| Output format | PDF download + email delivery |
| Generation method | `@react-pdf/pdfkit` (imperative imperative browser-compatible PDF engine) |
| Visual style | Medical-professional (Polaris logo, brand accents, clean typography) |
| Generation timing | Pre-generated on server when AI report completes, stored in R2 |
| Multilingual | Dynamic CJK (Chinese, Japanese, Korean) font loading from R2 |
| Email delivery | Manual "Send to Email" button via Resend with PDF attachment |

## Report Types

| Report | DB Table | Content Field | Sections |
|--------|----------|---------------|----------|
| Guideline Analysis | `guideline_analysis_runs` | `result` (JSON) | Overview, Diagnosis, Treatment, Toxicity, Holistic Care, Questions |
| Second Opinion | `second_opinion_reports` | `report` (markdown) | Executive Summary, Diagnostic Review, Treatment Options, Critical Issues, Action Plan |
| Deep Search | `deep_search_reports` | `full_report` (markdown) | Research query, Report body, Citations |
| Molecular Tumor Board | `molecular_tumor_board_reports` | `report_markdown` | Executive Summary, Case Facts, Takeaways, Variants, Next Steps, References |
| Trial Search | `clinical_trial_matches` (multiple rows) | Per-match fields | Per-trial: Title, Status, Location, Decision, Rationale, Matched Criteria |

## Architecture

```
AI Worker / Guideline Worker / etc.
      │  report completes
      ▼
PDF_QUEUE message ──► PDF Worker (new)
                        │
                        ├─ Reads report data from D1
                        ├─ Reads patient profile from D1
                        ├─ Selects PDF template by report type
                        ├─ Renders with @react-pdf/renderer
                        ├─ Stores PDF in R2
                        └─ Updates DB row with R2 key (pdf_key column)

User clicks "Download PDF" ──► App Worker fetches from R2 ──► streams to browser
User clicks "Email Report" ──► NOTIFICATION_QUEUE ──► Notification Worker sends via Resend
```

### New Worker: `pdf-worker`

- Config: `wrangler.pdf.jsonc`
- Bindings: `DB` (D1), `R2`, `PDF_QUEUE` (consumer)
- Flag: `nodejs_compat` (required for @react-pdf/renderer)
- Fallback: If `@react-pdf/renderer` has compatibility issues with Workers runtime, fall back to `pdf-lib` (lower-level but fully Worker-compatible)

### Queue Message Schema

```typescript
// workers/shared/queues.ts
const pdfQueueMessageSchema = z.object({
  version: z.literal(1),
  traceId: z.string(),
  queuedAt: z.number(),
  reportType: z.enum(["guideline", "second-opinion", "deep-search", "mtb", "trial-search"]),
  reportId: z.string(),
  patientId: z.string(),
  language: z.string(),
});
```

## Database Changes

### Migrations

Add `pdf_key` column to existing report tables:

```sql
ALTER TABLE guideline_jobs ADD COLUMN pdf_key TEXT;
ALTER TABLE second_opinion_reports ADD COLUMN pdf_key TEXT;
ALTER TABLE deep_search_reports ADD COLUMN pdf_key TEXT;
ALTER TABLE molecular_tumor_board_reports ADD COLUMN pdf_key TEXT;
```

New table for trial search aggregate PDFs:

```sql
CREATE TABLE trial_search_pdfs (
  job_id TEXT PRIMARY KEY REFERENCES trial_matching_jobs(id) ON DELETE CASCADE,
  patient_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  context_hash TEXT NOT NULL,
  assessment_limit INTEGER NOT NULL,
  pdf_key TEXT NOT NULL,
  match_count INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
```

### R2 Storage Convention

```
reports/{patientId}/{reportType}/{reportId}.pdf
```

Example: `reports/usr_abc123/guideline/job_xyz789.pdf`

## PDF Template Components

### Directory Structure

```
workers/pdf/
├── index.ts                          # Worker entry (queue consumer)
├── generator.ts                      # Orchestrator: load data → select template → render → store
├── templates/
│   ├── shared/
│   │   ├── report-shell.tsx          # Page setup (A4), margins, font registration
│   │   ├── page-header.tsx           # Logo + report title + patient info (every page)
│   │   ├── page-footer.tsx           # Page number + disclaimer tagline (every page)
│   │   ├── medical-disclaimer.tsx    # Full disclaimer block (last page)
│   │   ├── section-heading.tsx       # Consistent heading with left accent
│   │   ├── rich-text.tsx             # Markdown → @react-pdf primitives
│   │   ├── metadata-block.tsx        # Key-value pairs (patient, date, guideline)
│   │   └── data-table.tsx            # Table renderer with alternating rows
│   ├── guideline-report.tsx
│   ├── second-opinion-report.tsx
│   ├── deep-search-report.tsx
│   ├── mtb-report.tsx
│   └── trial-search-report.tsx
└── utils/
    ├── markdown-parser.ts            # Markdown AST → react-pdf components
    └── fonts.ts                      # Font registration (Helvetica built-in)
```

### Shared Layout: `ReportShell`

- A4 page (595.28 × 841.89 pt)
- Margins: 50pt top, 40pt sides, 60pt bottom
- Fixed header and footer on every page via `@react-pdf/renderer`'s fixed position elements

### RichText Component

The most complex shared component. Parses markdown (used by Second Opinion, Deep Search, MTB reports) into `@react-pdf/renderer` primitives:

- `**bold**` → `<Text style={{ fontWeight: "bold" }}>`
- `*italic*` → `<Text style={{ fontStyle: "italic" }}>`
- `# Heading` → `<Text>` with larger font size
- `- list item` → `<View>` with bullet + text
- `| table |` → `<View>` grid layout with borders
- `[link](url)` → `<Link>`
- Code blocks → monospace `<Text>` with gray background

Uses a lightweight markdown parser (e.g., `marked` tokens or a simple regex-based parser) since full HTML rendering isn't needed.

## Visual Design Specification

### Typography

| Element | Font | Size | Weight | Color |
|---------|------|------|--------|-------|
| Page header title | Helvetica | 16pt | Bold | #020617 |
| Page header metadata | Helvetica | 9pt | Normal | #6b7280 |
| Section heading | Helvetica | 14pt | Bold | #020617 |
| Body text | Helvetica | 10pt | Normal | #1f2937 |
| Table header | Helvetica | 9pt | Bold | #020617 |
| Table cell | Helvetica | 9pt | Normal | #374151 |
| Footer text | Helvetica | 8pt | Normal | #9ca3af |
| Disclaimer | Helvetica | 8pt | Italic | #6b7280 |

### Colors

| Usage | Color |
|-------|-------|
| Brand accent (rules, heading borders) | #2563eb (blue-600) |
| Links | #1d4ed8 (blue-700) |
| Headings | #020617 (slate-950) |
| Body text | #1f2937 (gray-800) |
| Table borders | #d1d5db (gray-300) |
| Table header background | #f3f4f6 (gray-100) |
| Table alternating row | #f9fafb (gray-50) |
| Footer text | #9ca3af (gray-400) |
| Disclaimer background | #f8fafc (slate-50) |

### Page Header (every page)

```
┌────────────────────────────────────────────────────────┐
│  [Polaris Logo]       GUIDELINE ANALYSIS REPORT        │
│                       Patient: John D.  |  Feb 27, 2026│
├─── thin colored rule (#2563eb) ────────────────────────┤
```

### Page Footer (every page)

```
├─── thin gray rule (#d1d5db) ───────────────────────────┤
│  Confidential · AI-generated · Not medical advice      │
│  polaris.dpath.ai                        Page 3 of 12  │
└────────────────────────────────────────────────────────┘
```

### Section Headings

Left border accent (3pt, brand blue) with 8pt left padding:

```
│ ▌ TREATMENT RECOMMENDATIONS
```

### Medical Disclaimer (last page)

Boxed section with `#f8fafc` background, 1pt `#d1d5db` border, italic text.

## User-Facing UI

### Report Action Button

Replace existing "Print" button with a split dropdown:

```
┌──────────────────────┬───┐
│  ↓ Download PDF      │ ▾ │
└──────────────────────┴───┘
                         │
                         ├─ Download PDF
                         ├─ Email Report...
                         └─ Print (browser)
```

- **Download PDF** (primary): `GET /api/reports/:type/:id/pdf` → streams from R2
- **Email Report**: Opens dialog with email field → `POST /api/reports/:type/:id/email`
- **Print**: Falls back to existing `window.print()` behavior

### PDF Status

- If `pdf_key` exists in DB → show download button as active
- If `pdf_key` is null → show spinner with "Generating PDF..." and poll every 3s
- Edge case: If PDF generation fails, show "PDF unavailable" with fallback to print

### API Routes

```
GET  /api/reports/:type/:id/pdf     → Stream PDF from R2 (Content-Disposition: attachment)
POST /api/reports/:type/:id/email   → { to: string } → enqueue notification
```

Both routes require authentication and verify patient ownership.

## Email Delivery

### Flow

1. User clicks "Email Report" → dialog with email input (pre-filled if patient email known)
2. Submit → `POST /api/reports/:type/:id/email`
3. Action validates email, enqueues `NOTIFICATION_QUEUE` message:
   ```typescript
   {
     type: "report_email",
     to: "doctor@example.com",
     reportType: "guideline",
     reportId: "job_xyz789",
     patientId: "usr_abc123",
     pdfR2Key: "reports/usr_abc123/guideline/job_xyz789.pdf",
   }
   ```
4. Notification Worker:
   - Fetches PDF from R2
   - Sends via Resend with attachment:
     ```typescript
     resend.emails.send({
       from: "Polaris Health <support@dpath.ai>",
       to: "doctor@example.com",
       subject: "Polaris Health - Guideline Analysis Report",
       html: emailTemplate,
       attachments: [{ filename: "guideline-report.pdf", content: pdfBuffer }],
     });
     ```

### Security

- Authentication required (logged-in user)
- Patient ownership verification (user owns patient or is admin/caregiver)
- Rate limiting: max 5 emails per report per hour

### PHI Compliance

- **Patient consent**: The email action should require explicit user confirmation before sending PHI outside the platform. Consider a consent checkbox in the email dialog.
- **BAA requirement**: A Business Associate Agreement (BAA) with Resend (or the chosen email provider) is required before transmitting PHI via email in production.
- **Alternative delivery**: Consider signed-URL-based delivery (time-limited R2 presigned URL in the email body) instead of raw PDF attachment. This keeps PHI within the platform's access controls and avoids unencrypted PHI at rest in recipient mailboxes.

## Integration Points

### Existing Workers to Modify

Each worker that produces a completed report needs to send a `PDF_QUEUE` message:

1. **Guideline Worker** (`workers/guideline/`) — after `status: "completed"`
2. **Second Opinion Worker** (`workers/second-opinion/`) — after `status: "completed"`
3. **Deep Search Worker** (`workers/deep-search/`) — after `status: "completed"`
4. **MTB Worker** (`workers/molecular-tumor-board/`) — after `status: "completed"`
5. **Trial Matcher Worker** (`workers/trials/`) — after finalize phase completes

### Notification Worker Modifications

- Add `report_email` message type handler
- Fetch PDF from R2 and attach to Resend email
- New email HTML template for report delivery

## Error Handling

- **PDF generation failure**: Log error, set `pdf_key` to `"failed"`, UI shows "PDF unavailable" with print fallback
- **R2 upload failure**: Retry up to 3 times with backoff
- **Missing report data**: Skip PDF generation, log warning
- **Email delivery failure**: Standard notification retry logic (max 3 retries)
- **@react-pdf/renderer Worker compatibility**: If incompatible, fall back to `pdf-lib` with manual layout

## Testing Strategy

- Unit tests for markdown-to-PDF-primitives parsing
- Unit tests for each template (render with mock data, verify no errors)
- Integration test: queue message → PDF in R2 → verify PDF is valid
- UI tests: download button behavior, email dialog
