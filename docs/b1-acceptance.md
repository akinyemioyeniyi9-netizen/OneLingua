# B1 acceptance register

State: DRAFT / not accepted. Governing plan ONE-006 B1 and ONE-007 PR 01. Scope is web-only, synthetic engineering fixture, £0 incremental project expenditure. B2 brand and production capabilities are excluded.

| Gate | Candidate evidence | Status |
|---|---|---|
| ARCH-01 | web-only layout, scope controls and disabled capabilities | NOT TESTED |
| ARCH-02 | Next/React/TS, fixture journey, locale override, server persistence, UI and tests | NOT TESTED |
| ARCH-03 | local PostgreSQL migration, transaction/RLS, duplicate and cross-owner tests | NOT TESTED |
| ARCH-04 | IndexedDB round-trip probe only; offline download/sync/revocation not implemented | NOT TESTED |
| ARCH-05 | browser graphics capability probe only; actual Babylon/device performance not validated | NOT TESTED |
| ARCH-06/07 | AI, speech and translation disabled; model evidence absent | NOT TESTED |
| ARCH-08 / COST-01 | plan references and no configured cloud services; billing, licence lock, capacity and quota tests open | NOT TESTED |
| ARCH-09 / CUR gates | synthetic token fixture only; no reviewed production course | NOT TESTED |
| ARCH-10 | no production deployment or release authority | NOT TESTED |

Tests authored: domain and security unit tests, real PostgreSQL integration, browser fixture/locale/persistence/access isolation, responsive layout, automated accessibility scan and IndexedDB probe. No test result is recorded until actually executed. Full dependency lock and independent licence review required. CI evidence must correspond to exact head SHA; physical-device and manual accessibility evidence must be distinguished. A passing build alone does not close any unvalidated capability.

Before merge: reconcile applicable ONE-002 IDs and evidence; review generated lockfile, rerun frozen install, fix all CI failures, complete scoped mandatory cost/security/architecture acceptance, record unresolved gates and verified disablement. No public service or real account auth. Do not enter B2 while B1 remains open.
