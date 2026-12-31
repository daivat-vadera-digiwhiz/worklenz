#!/usr/bin/env bash
# Builds the API and frontend into one directory and prepares the database.
set -euo pipefail
cd "$(dirname "$0")/../.."
root="$PWD"

echo "==> Building backend"
cd "$root/worklenz-backend"
npm ci --include=dev --no-audit --no-fund
npm run build

echo "==> Building frontend"
cd "$root/worklenz-frontend"
npm ci --include=dev --no-audit --no-fund
npm run dev-build # Same as "build", without the locale lint checks.

# In production the backend serves the frontend from build/build.
rm -rf "$root/worklenz-backend/build/build"
cp -r build "$root/worklenz-backend/build/build"

# The API and frontend share one origin, so derive the URLs in the browser.
cat > "$root/worklenz-backend/build/build/env-config.js" <<'JS'
window.VITE_API_URL = window.location.origin;
window.VITE_SOCKET_URL = window.location.origin.replace(/^http/, 'ws');
JS

echo "==> Preparing database"
cd "$root/worklenz-backend"
node scripts/init-database.js
