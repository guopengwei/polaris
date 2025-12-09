# Payments Worker

**Entry Point:** `workers/payments/index.ts`

## Overview
Handles inbound payments (Stripe) and reward batch generation.

## Responsibilities
- **Stripe Integration:** Manages checkout sessions and webhook processing.
- **Credit Management:** Deducts credits for premium features (Deep Search, Guidelines).
- **Reward Batches:** Groups user rewards for processing.

## Queues
- **Consumer:** `polaris-payments`
