# ADR 0001 — Restricted web foundation candidate

Status: proposed / implementation candidate, not final technology lock.

Use Next.js App Router, React, TypeScript, pnpm workspace, plain semantic HTML/CSS for the neutral B1 test fixture, and PostgreSQL for isolated local persistence. Next 16.5.1 and React 19.3.1 are candidate versions observed on their npm version pages on 8 December 2026. Resolve and review the full transitive lock and licences in CI before closure. Tailwind and visual system are reserved for B2. Production managed auth (Supabase candidate), full curriculum and real account registration are not implemented. Fixture session signing is development-only and shall be replaced, not promoted to production.

Domain scoring and locale matching are pure testable functions. Server derives learner from signed cookie and calculates scores, not from client ownership or correctness. PostgreSQL per-transaction learner setting plus row-level security isolates fixture rows using a non-superuser application role. Do not extend the trusted session-setting model to untrusted direct SQL clients.

Browser probe measures local IndexedDB round-trip and WebGL2 context availability, not a validated offline sync or Babylon benchmark. No AI models, speech runtime, external API or 3D asset is downloaded or enabled. Candidate evaluations require separate evidence. Use stable domain and API contracts for future clients; no native code.

Open: dependency lock, CI results, production auth, database migrations/restore beyond local fixture, actual browser benchmarks, 3D/AI/speech licences and performance, free-tier deployment eligibility, reviewed first-release curriculum, accessibility beyond automated fixture checks.
