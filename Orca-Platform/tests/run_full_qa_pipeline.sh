#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
node Orca-Platform/tests/unit/run_all_unit_tests.mjs
node Orca-Extend/01_Full_System_Test_Suite_100Pct/run_orca_100pct_system_audit.mjs
(cd Orca-Platform/backend && mvn test -B)
(cd Orca-Platform/frontend && npm ci && npx tsc --noEmit && npm run lint && npm run test:unit)
if [[ -n "${ORCA_WRITE_URL:-}" && -n "${ORCA_WEB_URL:-}" && -n "${ORCA_ENV_FILE:-}" ]]; then
  (cd Orca-Platform/tests/automation && npm ci && npx playwright install chromium && node --env-file="$ORCA_ENV_FILE" node_modules/@playwright/test/cli.js test)
else
  echo 'Browser tests not run. See Orca-Platform/docs/03_QA_TEST_REPORT_AND_SCREENSHOTS.md.'
  exit 2
fi
