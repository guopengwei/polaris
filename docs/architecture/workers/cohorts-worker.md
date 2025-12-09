# Cohorts Worker

**Entry Point:** `workers/cohorts/index.ts`

## Overview
Manages patient population segmentation and campaign matching.

## Responsibilities
- **Matching:** Evaluates patients against criteria for research campaigns.
- **Enrollment:** Manages the lifecycle of a patient's participation in a cohort.

## Triggers
- Cron schedules (nightly evaluation).
- Event-based triggers (new document upload).
