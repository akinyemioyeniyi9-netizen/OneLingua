#!/usr/bin/env bash
set -euo pipefail
id="$1"
# All data synthetic. Backup stays inside disposable runner container.
docker exec "$id" pg_dump -U postgres -d onelingua -Fc -f /tmp/onelingua-fixture.dump
docker exec "$id" createdb -U postgres onelingua_restore
docker exec "$id" pg_restore --exit-on-error -U postgres -d onelingua_restore /tmp/onelingua-fixture.dump
query="SELECT count(*) || ':' || md5(coalesce(string_agg(row_to_json(a)::text, ',' ORDER BY learner,id),'')) FROM fixture.attempts a"
src=$(docker exec "$id" psql -v ON_ERROR_STOP=1 -U postgres -d onelingua -Atc "$query")
dst=$(docker exec "$id" psql -v ON_ERROR_STOP=1 -U postgres -d onelingua_restore -Atc "$query")
test "$src" = "$dst"
test "${src%%:*}" -gt 0
# Ensure restored table retains RLS enforcement and application grants.
flags=$(docker exec "$id" psql -v ON_ERROR_STOP=1 -U postgres -d onelingua_restore -Atc "SELECT relrowsecurity AND relforcerowsecurity FROM pg_class WHERE oid='fixture.attempts'::regclass")
test "$flags" = t
isolated=$(docker exec "$id" psql -v ON_ERROR_STOP=1 -U postgres -d onelingua_restore -Atq -c "BEGIN; SET LOCAL ROLE fixture_app; SELECT count(*) FROM fixture.attempts; ROLLBACK;")
test "$isolated" = 0
echo "B1_RESTORE_PASS: matching synthetic rows and forced RLS; unscoped application role sees no rows."
docker exec "$id" dropdb -U postgres onelingua_restore
docker exec "$id" rm -f /tmp/onelingua-fixture.dump
