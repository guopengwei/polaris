# PDF Worker

**Entry Point:** `workers/pdf/index.ts`

## Overview
The PDF Worker is an asynchronous processor responsible for generating professional, medical-grade PDF versions of AI-generated reports. It ensures consistent styling, proper page breaks, and high-quality typography for patient-facing and clinical documents.

## Responsibilities
- **Report Rendering**: Converts structured data and markdown into PDF format using `@react-pdf/pdfkit` (imperative browser-compatible PDF engine).
- **Multilingual Support**: Automatically detects CJK (Chinese, Japanese, Korean) characters and dynamically loads the Noto Sans CJK font from R2 for correct rendering.
- **Markdown Orchestration**: Uses a custom parser to map markdown blocks (headings, lists, tables, code) to PDF primitives with professional medical styling.
- **Specialized Composition**: Composes rich reports for Guidelines and Second Opinion workflows by parsing underlying JSON data into standardized clinical layouts.
- **Styling**: Applies Polaris brand accents, medical-style layouts, and clean typography with support for page numbering and headers/footers.
- **Storage**: Uploads generated PDFs to Cloudflare R2 for persistent storage and authenticated access.
- **Notification Integration**: Provides PDF buffers for the notification worker to send reports via email.

## Workflow
1.  **Trigger**: Receives a message from the `polaris-report-pdf` queue with `reportType` and `reportId`.
2.  **Data Loading**: Fetches the original report data (Guideline, Second Opinion, etc.) from D1.
3.  **Content Composition**: For structured reports (Guidelines, Second Opinion), it reconstructs the markdown from the stored JSON payload to ensure consistent section formatting.
4.  **Font Resolution**: Scans content for CJK characters; if found, it retrieves the required font bytes from R2 (`system/fonts/NotoSansCJKsc-Regular.otf`).
5.  **Rendering**: Parses markdown into blocks and renders the PDF bytes using the `pdfkit` orchestrator.
6.  **Persistence**: Stores the PDF in R2 under `reports/{patientId}/{reportType}/{reportId}.pdf`.
7.  **State Update**: Updates the corresponding record in D1 with the `pdf_key`.

## Queues
- **Consumer**: `polaris-report-pdf`
- **Telemetry**: Records `queue.job` metrics for PDF generation runs.

## Key Bindings
- `DB**: For reading report data and updating PDF status.
- `R2**: For storing generated PDF files.
- `METRICS**: For operational observability.
