#!/bin/bash

# Push all secrets to notifications and payments workers
# These workers were missing from the original push

set -e

WORKERS=("wrangler.notifications.jsonc" "wrangler.payments.jsonc")
SECRETS=(
  "BETTER_AUTH_SECRET"
  "GOOGLE_CLIENT_ID"
  "GOOGLE_CLIENT_SECRET"
  "GEMINI_API_KEY"
  "LLM_CACHE_ENCRYPTION_KEYS"
  "ALERTS_WEBHOOK_URL"
  "ANALYTICS_API_TOKEN"
  "PAYMENT_PROVIDER_KEY"
  "PAYMENT_WEBHOOK_SECRET"
  "API_AUTH_TOKEN"
)

echo "🔐 Pushing secrets to notifications and payments workers..."
echo ""

for WORKER in "${WORKERS[@]}"; do
  echo "📦 Processing $WORKER..."

  for SECRET in "${SECRETS[@]}"; do
    VALUE=$(grep "^${SECRET}=" .dev.vars | cut -d= -f2- | sed 's/^"//' | sed 's/"$//')

    if [ -n "$VALUE" ]; then
      echo "  ➡️  Setting $SECRET..."
      echo "$VALUE" | pnpm wrangler secret put "$SECRET" --config "$WORKER" > /dev/null 2>&1
      echo "  ✅ $SECRET set"
    else
      echo "  ⚠️  Skipping $SECRET (not found in .dev.vars)"
    fi
  done

  echo ""
done

echo "✅ Done!"
