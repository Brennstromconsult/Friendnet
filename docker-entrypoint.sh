#!/bin/sh
# Fail fast on missing secrets, apply committed migrations, then start.
set -e

for v in DATABASE_URL SESSION_SECRET; do
  eval "val=\${$v:-}"
  if [ -z "$val" ]; then
    echo "FATAL: $v is not set (check your .env file)" >&2
    exit 1
  fi
done

echo "Applying database migrations..."
npx prisma migrate deploy

echo "Starting friendnet..."
exec node dist/src/server.js
