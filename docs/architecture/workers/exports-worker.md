# Exports Worker

**Entry Point:** `workers/exports/index.ts`

## Overview
Handles bulk data exports for research campaigns or patient data portability.

## Process
1.  **Job Creation:** User requests an export.
2.  **Data Gathering:** Aggregates data from D1 and R2.
3.  **Encryption:** Encrypts the archive (optional but recommended).
4.  **Storage:** Uploads the resulting ZIP/JSON to R2.
5.  **Notification:** Emails the user with a download link.

## Queues
- **Consumer:** `polaris-campaign-exports`
