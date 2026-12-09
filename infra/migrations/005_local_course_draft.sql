-- Local engineering draft only; not production enrolment.
BEGIN;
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
REVOKE ALL ON b2.draft_enrolments,b2.draft_course_attempts FROM PUBLIC,b2_app;
GRANT SELECT,INSERT ON b2.draft_enrolments,b2.draft_course_attempts TO b2_app;
COMMIT;
