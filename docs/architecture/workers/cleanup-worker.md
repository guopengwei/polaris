# Cleanup Worker

**Entry Point:** `workers/cleanup/index.ts`

## Overview
Maintenance worker responsible for system hygiene.

## Tasks
- **Orphaned Files:** Deletes R2 files that have no corresponding database record.
- **Expired Sessions:** Purges old sessions from KV/D1.
- **Log Rotation:** Archives or deletes old logs (if stored in D1).

## Triggers
- **Cron:** Runs on a scheduled interval (e.g., nightly).
