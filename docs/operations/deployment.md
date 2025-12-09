# Deployment Guide

## Prerequisites

*   Node.js >= 18.19
*   pnpm >= 9
*   Wrangler CLI

## Environments

*   **Preview**: Created automatically on Pull Requests.
*   **Staging**: Deployed via `pnpm deploy:all:staging`.
*   **Production**: Deployed via `pnpm deploy:all:production`.

## Commands

```bash
# Deploy all workers to production
pnpm deploy:all:production

# Deploy specific worker
cd workers/app
pnpm deploy
```
