-- Local B3 synthetic sync fixture only. Never apply to production.
BEGIN;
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
GRANT SELECT,INSERT,DELETE ON b2.learning_attempts TO b2_app;
COMMIT;
