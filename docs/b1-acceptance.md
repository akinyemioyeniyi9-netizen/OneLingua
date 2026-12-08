# B1 acceptance register

State: DRAFT / not accepted. ONE-006 B1 and ONE-007 PR 01. Website-only local synthetic fixture. No production deployment, paid provisioning, real learner data or final brand.

## Evidence collected

* Initial commit 2aa468ca69e3f5408d2982da5103201554b0051a: seven local unit/security tests passed on Node 22.16.0, and all four test/source Git blob hashes matched that exact commit. Initial PR CI run 48131644865 passed dependency installation, unit/security tests (7), PostgreSQL integration (1), TypeScript and production build; browser install failed because Playwright 1.56.1 does not support the Ubuntu 26.04 default runner.
* Corrected exact head 5225de25f9c3e326e3fefa5b972218f6c8231733, workflow 48132099033: Ubuntu 24.04; all 7 unit tests, 1 database integration test, typecheck, Next build and 2 Chromium browser tests PASS; dependency audit reported no known vulnerabilities. IndexedDB round-trip, cross-origin refusal, persistence, locale override, automated axe and mobile viewport checks passed. The deliberately mandatory committed-lock check failed because initial resolution was not tracked. The 390px screenshot was downloaded and inspected: neutral synthetic fixture, no visible overlap or horizontal clipping. It is NOT a B2 design reference or physical-device test.
* Artifact 16201225059 contained the screenshot and lockfile. The lockfile SHA-256 independently matched the initial artifact and CI output: 07444bf4c79439ada076bbea4a67c4037b55d73e7a6dcf0fa82d174a56e8284c; 29,450 bytes, 93 package entries, all with integrity hashes, no non-registry resolutions. The resolved lock is now included in this correction candidate. The new workflow must rerun a frozen install and all tests against its exact latest head; historical results are not final-head acceptance.
* Reference CI: https://github.com/akinyemioyeniyi9-netizen/OneLingua/actions/runs/48132099033

## Gate disposition

| Gate | Candidate evidence | Status |
|---|---|---|
| ARCH-01 | 69-ID traceability register; web-only fixture and explicit restrictions | PARTIAL EVIDENCE / NOT TESTED for full acceptance |
| ARCH-02 | responsive fixture, pure domain, database persistence and locale override | PRIOR HEAD PASS for tested fixture; full gate NOT TESTED (production auth, reviewed language fixture, benchmark evidence) |
| ARCH-03 | local real PostgreSQL migration, transaction/RLS, duplicate and cross-owner tests | PRIOR HEAD PASS for tested cases; full restore/production access NOT TESTED |
| ARCH-04 | IndexedDB round-trip only; offline download, sync, revocation not implemented | NOT TESTED |
| ARCH-05 | WebGL 2 context and WebGPU API presence observed in Chromium; no Babylon.js renderer/performance study | NOT TESTED |
| ARCH-06/07 | AI, speech and translation disabled; no model evidence | NOT TESTED |
| ARCH-08 / COST-01 | no configured paid services; provider terms, lock review and CI evidence | NOT TESTED: account billing settings, transitive licence review, quota behaviour and capacity remain open |
| ARCH-09 / CUR gates | synthetic tokens only; no reviewed production course | NOT TESTED |
| ARCH-10 | no production deployment or release authority | NOT TESTED |

Before merge: verify the latest head frozen install and all tests; complete scoped mandatory gates or obtain documented restricted disposition for conditional capabilities; retain full traceability, real-browser/device and manual accessibility limitations; no release, production auth, live AI, translation, community or offline sync. No paid commitment. No B2 scope.

See `docs/requirement-traceability.md`, `docs/cost-and-rights.md`, `docs/threat-model.md`. CI is not evidence of educational effectiveness or live deployment.

## Follow-up evidence and final review candidate

Head ea49efdb9a93706ef6064c796dbd15250989b1ab: workflow 48132736981 completed SUCCESS; frozen install, 7 unit/security tests, 1 database test, 2 Chromium tests, typecheck/build, vulnerability audit and immutable lock all passed. Inventory generation passed but downloadable artifact 16201395282 lacked the inventory file. This correction adds auditable package-level manifest review, evidence-file checks, local backup/restore, request interruption/retry and numeric/audio/graphics primitive research. Results of this correction must be observed on its own exact head. COST-01 remains open (account billing visibility and quota verification); actual model/renderer benchmarks, real-device testing and production capability validation remain outstanding. No scope expansion or merge authorisation beyond governing conditions. See docs/b1-research.md.

Head 7805b7ec8e57e0448176fa213953cd5f66957ea6 (run 48158915670): frozen install, package-manifest licence inventory, 7 unit/security tests, 1 PostgreSQL test, local backup/restore with identical rows and forced RLS, TypeScript, build, 4 Chromium tests (including retry and synthetic WASM/audio/WebGL2 probes), and vulnerability audit passed. Evidence file check failed because Playwright cleans test-results at startup, deleting earlier licence outputs. This correction places them in b1-evidence and records checksums and screenshot data in workflow logs instead of uploading new metered artifacts. Historical artifact storage/billing remains unverified. No test removed. See exact-head run for correction results.

Exact head 559267d8272118e818b854eb706b2ea876dba089, run 48159345377 SUCCESS: frozen lock, 7 unit/security tests, 1 PostgreSQL test, backup/restore with forced RLS, 4 Chromium tests, licence metadata review (53 installed packages, zero unexpected), build/typecheck, vulnerability audit, evidence files and unchanged lock. New isolated candidate benchmark added in this correction; status and timings must be taken from its own exact-head logs. No production activation or mandatory-gate waiver.

Head bbaf326a3db4b3f00c62e736115e158183cde4ae: exact-head run 48160910583 SUCCESS. Seven unit/security, one database integration and four Chromium tests, restore, build/typecheck, audit, evidence and immutable lock passed. Candidate experiment identified a false-positive foreground pixel check and a missing explicit model-card licence at the chosen multilingual revision; this correction tightens render readback and attempts an explicitly licensed English-only model for narrow feasibility. Multilingual speech remains NOT VALIDATED. No production activation or acceptance waiver.
