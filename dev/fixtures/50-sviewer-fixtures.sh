#!/bin/bash
# Runs once, when the PostGIS volume is first created (docker-entrypoint-initdb.d).
# Creates the `fixtures` database and loads the edge-case tables.
# To reload later: see dev/README.md ("Reload fixtures").
set -euo pipefail

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
  -c "CREATE DATABASE fixtures OWNER \"$POSTGRES_USER\""
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname fixtures \
  -f /sviewer-fixtures/fixtures.sql
