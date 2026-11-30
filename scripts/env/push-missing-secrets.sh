#!/usr/bin/env bash
set -euo pipefail

# Compatibility entry point for the two original recovery targets.
exec node "$(dirname "$0")/push-secrets.mjs" \
  --target wrangler.notifications.jsonc --target wrangler.payments.jsonc "$@"
