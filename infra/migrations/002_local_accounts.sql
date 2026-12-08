-- Local B2 account engineering fixture. Never run on production.
BEGIN;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='b2_app') THEN CREATE ROLE b2_app LOGIN PASSWORD 'b2_local_only' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT; END IF; END $$;
CREATE SCHEMA IF NOT EXISTS b2;
CREATE TABLE IF NOT EXISTS b2.accounts(id uuid PRIMARY KEY,handle text UNIQUE NOT NULL CHECK(handle ~ '^[a-z0-9_]{3,32}$'), password_hash text NOT NULL, preferences jsonb NOT NULL, recovery_hash text UNIQUE, recovery_expires timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS b2.sessions(token_hash text PRIMARY KEY, account_id uuid NOT NULL REFERENCES b2.accounts(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS b2_sessions_account ON b2.sessions(account_id);
REVOKE ALL ON SCHEMA b2 FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA b2 FROM PUBLIC;
GRANT USAGE ON SCHEMA b2 TO b2_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA b2 TO b2_app;
COMMIT;
