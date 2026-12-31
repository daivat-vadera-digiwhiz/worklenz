#!/usr/bin/env bash
# Starts the API using the public URL that Render assigns to this service.
set -euo pipefail
cd "$(dirname "$0")/../../worklenz-backend"

export NODE_ENV=production
export FRONTEND_URL="${FRONTEND_URL:-$RENDER_EXTERNAL_URL}"
export APP_URL="${APP_URL:-$FRONTEND_URL}"
export SERVER_CORS="${SERVER_CORS:-$FRONTEND_URL}"
export SOCKET_IO_CORS="${SOCKET_IO_CORS:-$FRONTEND_URL}"
export HOSTNAME="${RENDER_EXTERNAL_HOSTNAME:-${HOSTNAME:-localhost}}"

# Leave room for non-heap memory within the free plan's 512 MB.
exec node --max-old-space-size=384 build/bin/www.js
