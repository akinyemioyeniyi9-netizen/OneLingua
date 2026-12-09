-- Dedicated private Sponsor database only; no fixture credentials.
-- Provision onelingua_app externally as a least-privilege LOGIN role; apply once as owner on an empty dedicated database.
BEGIN;
DO $$ BEGIN IF to_regnamespace('b2') IS NOT NULL THEN RAISE EXCEPTION 'Sponsor schema already exists'; END IF; IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='onelingua_app' AND rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolbypassrls AND NOT rolinherit) THEN RAISE EXCEPTION 'Required least-privilege role missing'; END IF; END $$;
DO $ BEGIN IF EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.member WHERE r.rolname='onelingua_app') THEN RAISE EXCEPTION 'Hosted app role must not inherit other roles'; END IF; END $;
CREATE SCHEMA IF NOT EXISTS b2;
CREATE TABLE IF NOT EXISTS b2.accounts(id uuid PRIMARY KEY,handle text UNIQUE NOT NULL CHECK(handle ~ '^[a-z0-9_]{3,32}$'), password_hash text NOT NULL, preferences jsonb NOT NULL, recovery_hash text UNIQUE, recovery_expires timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS b2.sessions(token_hash text PRIMARY KEY, account_id uuid NOT NULL REFERENCES b2.accounts(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS b2_sessions_account ON b2.sessions(account_id);
REVOKE ALL ON SCHEMA b2 FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA b2 FROM PUBLIC;
GRANT USAGE ON SCHEMA b2 TO onelingua_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA b2 TO onelingua_app;

CREATE TABLE IF NOT EXISTS b2.learning_attempts(
 account_id uuid NOT NULL REFERENCES b2.accounts(id) ON DELETE CASCADE,
 id uuid NOT NULL,
 version text NOT NULL CHECK(version='synthetic-sync-v1'),
 occurred_at bigint NOT NULL CHECK(occurred_at>=0 AND occurred_at<=9007199254740991),
 assisted boolean NOT NULL,
 correct boolean NOT NULL,
 request_digest text NOT NULL CHECK(request_digest ~ '^[a-f0-9]{64}$'),
 PRIMARY KEY(account_id,id)
);
REVOKE ALL ON b2.learning_attempts FROM PUBLIC;
GRANT SELECT,INSERT,DELETE ON b2.learning_attempts TO onelingua_app;

CREATE TABLE IF NOT EXISTS b2.curriculum_roles (
 account_id uuid PRIMARY KEY REFERENCES b2.accounts(id) ON DELETE CASCADE,
 role text NOT NULL CHECK(role IN ('author','reviewer','publisher'))
);
CREATE TABLE IF NOT EXISTS b2.curriculum_drafts (
 id uuid PRIMARY KEY,
 author_id uuid NOT NULL REFERENCES b2.accounts(id) ON DELETE CASCADE,
 reviewer_id uuid REFERENCES b2.accounts(id) ON DELETE SET NULL,
 version integer NOT NULL DEFAULT 1 CHECK(version BETWEEN 1 AND 10000),
 state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','in-review','reviewed')),
 title text NOT NULL CHECK(length(title) BETWEEN 1 AND 100),
 teaching text NOT NULL CHECK(length(teaching) BETWEEN 1 AND 500),
 token text NOT NULL CHECK(token IN ('LUMA-7','LUMA-8','LUMA-9')),
 updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON b2.curriculum_roles,b2.curriculum_drafts FROM PUBLIC,onelingua_app;
GRANT SELECT ON b2.curriculum_roles TO onelingua_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON b2.curriculum_drafts TO onelingua_app;

CREATE TABLE IF NOT EXISTS b2.draft_enrolments(
 account_id uuid NOT NULL REFERENCES b2.accounts(id) ON DELETE CASCADE,
 course_id text NOT NULL CHECK(course_id='draft-en-fr-pre-a1'),
 version text NOT NULL CHECK(version='1'),
 enrolled_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(account_id,course_id,version)
);
CREATE TABLE IF NOT EXISTS b2.draft_course_attempts(
 account_id uuid NOT NULL,
 course_id text NOT NULL,
 version text NOT NULL,
 id uuid NOT NULL,
 item_id text NOT NULL CHECK(item_id IN ('greeting','reading','reply','thanks','grammar','accent','listening','phonetics')),
 occurred_at bigint NOT NULL CHECK(occurred_at>=0 AND occurred_at<=9007199254740991),
 assisted boolean NOT NULL,
 correct boolean NOT NULL,
 request_digest text NOT NULL CHECK(request_digest ~ '^[a-f0-9]{64}$'),
 PRIMARY KEY(account_id,id),
 FOREIGN KEY(account_id,course_id,version) REFERENCES b2.draft_enrolments(account_id,course_id,version) ON DELETE CASCADE
);
REVOKE ALL ON b2.draft_enrolments,b2.draft_course_attempts FROM PUBLIC,onelingua_app;
GRANT SELECT,INSERT ON b2.draft_enrolments,b2.draft_course_attempts TO onelingua_app;

ALTER TABLE b2.draft_enrolments DROP CONSTRAINT IF EXISTS draft_enrolments_course_id_check;
ALTER TABLE b2.draft_enrolments DROP CONSTRAINT IF EXISTS draft_enrolments_version_check;
ALTER TABLE b2.draft_enrolments ADD CONSTRAINT draft_enrolments_track_check CHECK ((course_id='draft-en-fr-pre-a1' AND version='1') OR (course_id='draft-en-fr-foundations' AND version='2'));
ALTER TABLE b2.draft_course_attempts DROP CONSTRAINT IF EXISTS draft_course_attempts_item_id_check;
ALTER TABLE b2.draft_course_attempts ADD CONSTRAINT draft_course_attempts_scope_check CHECK ((version='1' AND item_id IN ('greeting','reading','reply','thanks','grammar','accent','listening','phonetics')) OR (version='2' AND item_id IN ('greeting','reading','reply','thanks','grammar','accent','listening','phonetics','numbers-vocabulary','numbers-reading','numbers-grammar','numbers-writing','numbers-listening','identity-vocabulary','identity-reading','identity-grammar','identity-writing','identity-listening','places-vocabulary','places-reading','places-grammar','places-writing','places-listening','family-vocabulary','family-reading','family-grammar','family-writing','family-listening','days-vocabulary','days-reading','days-grammar','days-writing','days-listening','classroom-vocabulary','classroom-reading','classroom-grammar','classroom-writing','classroom-listening','routine-vocabulary','routine-reading','routine-grammar','routine-writing','routine-listening','home-vocabulary','home-reading','home-grammar','home-writing','home-listening','food-vocabulary','food-reading','food-grammar','food-writing','food-listening','shopping-vocabulary','shopping-reading','shopping-grammar','shopping-writing','shopping-listening','transport-vocabulary','transport-reading','transport-grammar','transport-writing','transport-listening','directions-vocabulary','directions-reading','directions-grammar','directions-writing','directions-listening','hobbies-vocabulary','hobbies-reading','hobbies-grammar','hobbies-writing','hobbies-listening','weather-vocabulary','weather-reading','weather-grammar','weather-writing','weather-listening','health-vocabulary','health-reading','health-grammar','health-writing','health-listening','appointments-vocabulary','appointments-reading','appointments-grammar','appointments-writing','appointments-listening','work-vocabulary','work-reading','work-grammar','work-writing','work-listening','messages-vocabulary','messages-reading','messages-grammar','messages-writing','messages-listening','family-phonetics','classroom-phonetics','food-phonetics','shopping-phonetics','transport-phonetics','home-phonetics')));

ALTER TABLE b2.draft_enrolments DROP CONSTRAINT draft_enrolments_track_check;
ALTER TABLE b2.draft_enrolments ADD CONSTRAINT draft_enrolments_track_check CHECK ((course_id='draft-en-fr-pre-a1' AND version='1') OR (course_id='draft-en-fr-foundations' AND version IN ('2','3')));
ALTER TABLE b2.draft_course_attempts DROP CONSTRAINT draft_course_attempts_scope_check;
ALTER TABLE b2.draft_course_attempts ADD CONSTRAINT draft_course_attempts_scope_check CHECK ((version='1' AND item_id IN ('greeting','reading','reply','thanks','grammar','accent','listening','phonetics')) OR (version IN ('2','3') AND item_id IN ('greeting','reading','reply','thanks','grammar','accent','listening','phonetics','numbers-vocabulary','numbers-reading','numbers-grammar','numbers-writing','numbers-listening','identity-vocabulary','identity-reading','identity-grammar','identity-writing','identity-listening','places-vocabulary','places-reading','places-grammar','places-writing','places-listening','family-vocabulary','family-reading','family-grammar','family-writing','family-listening','days-vocabulary','days-reading','days-grammar','days-writing','days-listening','classroom-vocabulary','classroom-reading','classroom-grammar','classroom-writing','classroom-listening','routine-vocabulary','routine-reading','routine-grammar','routine-writing','routine-listening','home-vocabulary','home-reading','home-grammar','home-writing','home-listening','food-vocabulary','food-reading','food-grammar','food-writing','food-listening','shopping-vocabulary','shopping-reading','shopping-grammar','shopping-writing','shopping-listening','transport-vocabulary','transport-reading','transport-grammar','transport-writing','transport-listening','directions-vocabulary','directions-reading','directions-grammar','directions-writing','directions-listening','hobbies-vocabulary','hobbies-reading','hobbies-grammar','hobbies-writing','hobbies-listening','weather-vocabulary','weather-reading','weather-grammar','weather-writing','weather-listening','health-vocabulary','health-reading','health-grammar','health-writing','health-listening','appointments-vocabulary','appointments-reading','appointments-grammar','appointments-writing','appointments-listening','work-vocabulary','work-reading','work-grammar','work-writing','work-listening','messages-vocabulary','messages-reading','messages-grammar','messages-writing','messages-listening','family-phonetics','classroom-phonetics','food-phonetics','shopping-phonetics','transport-phonetics','home-phonetics')));

ALTER TABLE b2.accounts ADD CONSTRAINT sponsor_single_identity CHECK(handle='sponsor_test');
COMMIT;
