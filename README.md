# OneLingua

V1.0 is a responsive web application for free language learning. B2 is a restricted website design and local account preview, not a production learning service.

## Run the development fixture locally

Requires Node.js 22+, pnpm 10.11.0 and Docker with a local PostgreSQL instance. No cloud account, paid service or production data is required.

1. `pnpm install --frozen-lockfile` (the resolved candidate lock is committed).
2. `docker compose up -d db`
3. `docker compose exec -T db psql -U postgres -d onelingua < infra/migrations/001_fixture.sql`
   Also apply infra/migrations/002_local_accounts.sql and infra/migrations/003_local_learning.sql and infra/migrations/004_local_curriculum.sql using the same local psql command.
4. Copy `.env.example` to `apps/web/.env.local` and replace FIXTURE_SECRET with an independently generated random secret (e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
5. `pnpm dev`; open http://127.0.0.1:3000 (loopback only).
6. `pnpm test`, `pnpm typecheck`, `pnpm build`; run `pnpm exec playwright install chromium`, then `pnpm test:e2e` with the local database and fixture environment configured.

The home page is the B2 candidate; the B1 fixture remains at /engineering/fixture. Use fictional local account credentials only. The fixture identities are deliberately synthetic and are not real account registration or production authentication. The development server is bound to loopback. Never enable fixture mode on any public deployment. No first-release language pair, brand, AI, speech scoring, translation, community, or production release is approved here. No actual learner data should be entered.

See [B1 acceptance register](docs/b1-acceptance.md), [architecture decisions](docs/adr/0001-web-foundation.md), [cost and licensing](docs/cost-and-rights.md), [threat model](docs/threat-model.md) and [API contract](docs/openapi.yaml).

Governing documents: ONE-001 rev 1.2, ONE-002 rev 1.2, ONE-003 rev 1.1, ONE-005 rev 1.1, ONE-006 and ONE-007 rev 1.0. Brand direction deferred to B2. All expenditure must remain £0. Source is public; no licence has yet been granted by the Sponsor.

B3 local synthetic learning: /learn includes browser-local practice; a fictional local account can exercise a separate bounded sync queue. No actual language instruction, production identity, public curriculum or real learner data. Offline operation is limited to a loaded page; full offline page reload is not implemented. Sign-out warns before clearing pending local account attempts for shared-device safety; sync before signing out if records must be retained.

Local curriculum roles are provisioned only by the disposable database administrator via b2.curriculum_roles. Ordinary registration cannot assign a role. The synthetic review desk can create, edit, submit, return and review drafts; publication is explicitly blocked. Do not assign real personnel or enter real curriculum in this fixture.

Use /engineering/offline/pack in the local fixture to download, reopen and remove the synthetic pack. It caches only the pack HTML and script, never private API data or account pages. The restricted hosted preview blocks all offline engineering routes.

The B3 curriculum role integration and browser review-desk test require the disposable local PostgreSQL administrator connection in B3_TEST_ADMIN_URL; use only the local fixture database. CI supplies this test-only variable. Do not set it on Render or other hosting environments.
