-- Synthetic curriculum administration only. Role provisioning is external to the app.
BEGIN;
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
REVOKE ALL ON b2.curriculum_roles,b2.curriculum_drafts FROM PUBLIC,b2_app;
GRANT SELECT ON b2.curriculum_roles TO b2_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON b2.curriculum_drafts TO b2_app;
COMMIT;
