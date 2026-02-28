# PDF Worker

**Entry Point:** `workers/pdf/index.ts`

## Overview
The PDF Worker is an asynchronous processor responsible for generating professional, medical-grade PDF versions of AI-generated reports. It ensures consistent styling, proper page breaks, and high-quality typography for patient-facing and clinical documents.

## Responsibilities
- **Report Rendering**: Converts structured data and markdown into PDF format using `@react-pdf/renderer`.
- **Styling**: Applies Polaris brand accents, medical-style layouts, and clean typography.
- **Storage**: Uploads generated PDFs to Cloudflare R2 for persistent storage and authenticated access.
- **Notification Integration**: Provides PDF buffers for the notification worker to send reports via email.

## Workflow
1.  **Trigger**: Receives a message from the `polaris-report-pdf` queue with `reportType` and `reportId`.
2.  **Data Loading**: Fetches the original report data (Guideline, Second Opinion, etc.) from D1.
3.  **Rendering**: Selects the appropriate template and renders the PDF using `@react-pdf/renderer` and `marked`.
4.  **Persistence**: Stores the PDF in R2 under `reports/{patientId}/{reportType}/{reportId}.pdf`.
5.  **State Update**: Updates the corresponding record in D1 with the `pdf_key`.

## Queues
- **Consumer**: `polaris-report-pdf`
- **Telemetry**: Records `queue.job` metrics for PDF generation runs.

## Key Bindings
- `DB**: For reading report data and updating PDF status.
- `R2**: For storing generated PDF files.
- `METRICS**: For operational observability.
