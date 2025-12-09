# Payouts Worker

**Entry Point:** `workers/payouts/index.ts`

## Overview
Manages the distribution of rewards (e.g., Amazon Gift Cards) to users.

## Workflow
1.  **Ledger Processing:** Reads pending entries from the reward ledger.
2.  **Provider API:** Calls external gift card provider APIs.
3.  **Status Tracking:** Updates the ledger with success/failure states.

## Queues
- **Consumer:** Typically triggered via Cron or internal events (check specific implementation).
