#!/usr/bin/env bash
set -euo pipefail
id="$1"
# Populate synthetic rows before backup: no actual learner data or credentials.
sql(){ docker exec "$id" psql -v ON_ERROR_STOP=1 -U postgres -d "$1" -Atq -c "$2"; }
trap 'docker exec "$id" dropdb -U postgres --if-exists onelingua_b2_restore >/dev/null; docker exec "$id" rm -f /tmp/onelingua-b2.dump' EXIT
sql onelingua "INSERT INTO b2.accounts(id,handle,password_hash,preferences,recovery_hash,recovery_expires) VALUES ('00000000-0000-4000-8000-000000000002','restore_fixture_b2','synthetic-only','{}','synthetic-recovery',now()+interval '1 day'); INSERT INTO b2.sessions(token_hash,account_id,expires_at) VALUES ('synthetic-session','00000000-0000-4000-8000-000000000002',now()+interval '1 day'); INSERT INTO b2.learning_attempts(account_id,id,version,occurred_at,assisted,correct,request_digest) VALUES ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','synthetic-sync-v1',1000,false,true,repeat('a',64)); INSERT INTO b2.curriculum_roles(account_id,role) VALUES ('00000000-0000-4000-8000-000000000002','author'); INSERT INTO b2.curriculum_drafts(id,author_id,title,teaching,token) VALUES ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002','Synthetic restore test','Remember LUMA-7','LUMA-7');"
sql onelingua "INSERT INTO b2.draft_enrolments(account_id,course_id,version) VALUES ('00000000-0000-4000-8000-000000000002','draft-en-fr-foundations','2'); INSERT INTO b2.draft_course_attempts(account_id,course_id,version,id,item_id,occurred_at,assisted,correct,request_digest) VALUES ('00000000-0000-4000-8000-000000000002','draft-en-fr-foundations','2','00000000-0000-4000-8000-000000000005','greeting',1000,false,true,repeat('b',64));"
docker exec "$id" pg_dump -U postgres -d onelingua -n b2 -Fc -f /tmp/onelingua-b2.dump
docker exec "$id" createdb -U postgres onelingua_b2_restore
docker exec "$id" pg_restore --exit-on-error -U postgres -d onelingua_b2_restore /tmp/onelingua-b2.dump
for table in accounts sessions learning_attempts curriculum_roles curriculum_drafts draft_enrolments draft_course_attempts; do
 query="SELECT count(*) || ':' || md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text),'')) FROM b2.$table t"
 src=$(sql onelingua "$query"); dst=$(sql onelingua_b2_restore "$query")
test "$src" = "$dst"; test "${src%%:*}" -gt 0
done
test "$(sql onelingua_b2_restore "SELECT has_table_privilege('b2_app','b2.accounts','SELECT') AND NOT has_table_privilege('fixture_app','b2.accounts','SELECT')")" = t
sql onelingua_b2_restore "DELETE FROM b2.accounts WHERE handle='restore_fixture_b2'"
test "$(sql onelingua_b2_restore "SELECT count(*) FROM b2.sessions WHERE token_hash='synthetic-session'")" = 0
test "$(sql onelingua_b2_restore "SELECT count(*) FROM b2.learning_attempts WHERE account_id='00000000-0000-4000-8000-000000000002'")" = 0
test "$(sql onelingua_b2_restore "SELECT count(*) FROM b2.curriculum_roles WHERE account_id='00000000-0000-4000-8000-000000000002'")" = 0
test "$(sql onelingua_b2_restore "SELECT count(*) FROM b2.curriculum_drafts WHERE author_id='00000000-0000-4000-8000-000000000002'")" = 0
test "$(sql onelingua_b2_restore "SELECT has_table_privilege('b2_app','b2.curriculum_roles','SELECT') AND NOT has_table_privilege('b2_app','b2.curriculum_roles','INSERT') AND NOT has_table_privilege('b2_app','b2.curriculum_roles','UPDATE')")" = t
test "$(sql onelingua_b2_restore "SELECT count(*) FROM b2.draft_enrolments WHERE account_id='00000000-0000-4000-8000-000000000002'")" = 0
test "$(sql onelingua_b2_restore "SELECT count(*) FROM b2.draft_course_attempts WHERE account_id='00000000-0000-4000-8000-000000000002'")" = 0
sql onelingua "DELETE FROM b2.accounts WHERE handle='restore_fixture_b2'"
echo B2_RESTORE_PASS
