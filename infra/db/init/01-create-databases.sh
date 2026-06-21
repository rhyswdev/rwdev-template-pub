#!/bin/bash
# Runs once on first Postgres init. POSTGRES_DB (appdb) is created by the image;
# here we add the SEPARATE database Hasura uses for its own metadata. Apps never
# create their own Postgres — this is the one shared server for everything.
set -euo pipefail

META_DB="${HASURA_METADATA_DB:-hasura_metadata}"
PSQL=(psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB")

if ! "${PSQL[@]}" -tAc "SELECT 1 FROM pg_database WHERE datname = '${META_DB}'" | grep -q 1; then
  echo "Creating database ${META_DB} ..."
  "${PSQL[@]}" -c "CREATE DATABASE ${META_DB};"
else
  echo "Database ${META_DB} already exists."
fi
