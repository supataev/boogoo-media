#!/usr/bin/env bash
# CI version of run.sh: same steps against an already running Postgres (PGHOST/PGUSER/PGPASSWORD).
# Fails if any check prints FAIL or if fewer checks pass than expected.
set -euo pipefail
H="$(cd "$(dirname "$0")" && pwd)"
q() { psql -X -q -v ON_ERROR_STOP=1 "$@"; }
q -c 'create database boogoo_test'
export PGDATABASE=boogoo_test
q -f "$H/stubs.sql"
for f in "$H"/../migrations/*.sql; do q -f "$f"; done
q -f "$H/../seed.sql"
out=$(psql -X -q -t -A -f "$H/attacks.sql" 2>&1 | grep -E 'PASS|FAIL' | sed 's/^psql:[^ ]* NOTICE:  //;s/^NOTICE:  //')
echo "$out"
pass=$(grep -c PASS <<<"$out" || true)
if grep -q FAIL <<<"$out"; then echo "::error::database rule check failed"; exit 1; fi
if [ "$pass" -lt 57 ]; then echo "::error::only $pass checks passed (expected 57)"; exit 1; fi
echo "all $pass database checks passed"
