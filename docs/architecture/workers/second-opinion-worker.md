# Second Opinion Worker

**Entry Point:** `workers/second-opinion/index.ts`

## Overview
Provides an AI-generated "second opinion" by synthesizing the entire patient record and looking for overlooked diagnoses or alternative treatment options.

## Features
- **Hero UI:** Generates status updates for the frontend.
- **Focus Questions:** Allows users to ask specific questions (e.g., "Is this eligible for immunotherapy?").
- **Latest Context:** Always runs on the freshest patient data snapshot.

## Queues
- **Consumer:** `polaris-second-opinion`
