#!/usr/bin/env bash
# Run at the root of a clean checkout. No application credentials required.
set -euo pipefail
[[ $(node -p 'process.versions.node.split(".")[0]') = 24 ]] || { echo "Use Node 24" >&2; exit 1; }
[[ ! -e .env && ! -e .dev.vars ]] || { echo "Use a clean checkout without local secrets" >&2; exit 1; }
unset NODE_ENV SESSION_SECRET ADMIN_PASSWORD ADMIN_EMAIL APPWRITE_API_KEY APPWRITE_PROJECT_ID APPWRITE_ENDPOINT APPWRITE_AUTH_ENABLED
npm ci --include=dev --no-fund --no-audit
npm ci --prefix tests/ui --include=dev --ignore-scripts --no-fund --no-audit
npm run typecheck
npm test
npm run build
node --test scripts/test-vps-proxy.mjs
node scripts/test-chat-local.mjs
node scripts/test-content-local.mjs
node scripts/test-staff-profiles.mjs
npm run test:public
npm run test:workspace
