-- Disposable local B1 database only. Not a production auth migration.
BEGIN;
DO $$ BEGIN
  IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='fixture_app') THEN
    CREATE ROLE fixture_app LOGIN PASSWORD 'fixture_local_only' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;
END $$;
CREATE SCHEMA IF NOT EXISTS fixture;
CREATE TABLE IF NOT EXISTS fixture.attempts (
  learner text NOT NULL CHECK (learner IN ('alpha','beta')),
  id uuid NOT NULL,
  version text NOT NULL CHECK (version='synthetic-v1'),
  answer text NOT NULL CHECK (answer IN ('TOKEN-A','TOKEN-B','TOKEN-C')),
  correct boolean NOT NULL CHECK (correct=(answer='TOKEN-B')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (learner,id)
);
ALTER TABLE fixture.attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE fixture.attempts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS own_attempts ON fixture.attempts;
CREATE POLICY own_attempts ON fixture.attempts FOR ALL TO fixture_app
  USING (learner=current_setting('onelingua.learner_id',true))
  WITH CHECK (learner=current_setting('onelingua.learner_id',true));
REVOKE ALL ON SCHEMA fixture FROM PUBLIC;
REVOKE ALL ON fixture.attempts FROM PUBLIC;
GRANT USAGE ON SCHEMA fixture TO fixture_app;
GRANT SELECT,INSERT ON fixture.attempts TO fixture_app;
COMMIT;
