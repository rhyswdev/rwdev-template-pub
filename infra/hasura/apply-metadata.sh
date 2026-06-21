#!/bin/sh
# One-shot: wait for Hasura, then apply declarative metadata (track tables +
# tenant-scoped permissions). replace_metadata is idempotent — safe to re-run.
set -eu

HASURA_URL="${HASURA_INTERNAL_URL:-http://hasura:8080}"

echo "Waiting for Hasura at ${HASURA_URL} ..."
i=0
until curl -fsS "${HASURA_URL}/healthz" >/dev/null 2>&1; do
  i=$((i + 1))
  if [ "$i" -gt 60 ]; then
    echo "Hasura did not become healthy in time." >&2
    exit 1
  fi
  sleep 2
done

echo "Hasura is healthy. Applying metadata ..."
curl -fsS -X POST "${HASURA_URL}/v1/metadata" \
  -H "Content-Type: application/json" \
  -H "X-Hasura-Admin-Secret: ${HASURA_GRAPHQL_ADMIN_SECRET}" \
  --data-binary @/hasura/replace_metadata.json

echo ""
echo "✓ Hasura metadata applied."
