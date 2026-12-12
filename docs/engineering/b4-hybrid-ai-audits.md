# PR #17 audit reports

All fifteen audits below are **self-audits by the implementer (Claude)**. None is independent
validation. Each lists what was checked, the evidence, findings and what an independent reviewer
still has to do. Evidence runs: GitHub Actions 48825107599 and 48830696771 (commit 1687eb3, all
four jobs green); later commits are listed in the PR.

## 1. Requirements traceability
Checked: every mandate requirement maps to code and a test or live check (architecture doc section 9).
Finding: all requirements implemented; B4-DEF-005 partial under free quotas. ONE-002 rows updated.
Independent: confirm the mapping against the mandate text.

## 2. Architecture
Checked: layering (domain logic in `packages/domain`, thin Next.js routes), provider independence
(adapters behind one `Fetch` interface), local engine guaranteed last (`validateConfig`).
Finding: one orchestrator instance per server process; quota ledger and audit are in memory, so they
reset on restart and are not shared across instances. Acceptable for one Render instance; a shared
store is needed before scaling out.

## 3. Implementation
Checked: typecheck clean, 97 unit tests, no TypeScript parameter properties in domain files
(Node strip-types), bounded inputs, timeouts on every call.
Finding: fixed during this PR: Japanese grammar validator false rejection; Gemini audio model order.

## 4. Functional completeness
Checked: conversation, grammar, understanding, tutor, recognition, synthesis, pronunciation, prosody
and articulation all have a route and a local fallback; admin workspace sections all present.
Finding: Groq TTS blocked by unaccepted Orpheus terms; prosody and articulation remain local (by design).

## 5. API integration
Checked: genuine Groq and Gemini calls from CI (146 evidence lines), model listing confirms every
configured model exists, real 401/400/429/503 handling and fallback.
Finding: Gemini free tier returned 503 "high demand" and 429 quota during runs; fallback handled both.

## 6. Security
Checked: keys only in server env; never in responses (credential status only), logs (redaction) or
the repo; output scanned for both keys in unit, live and hosted tests; `/api/ai` requires session,
same origin, JSON, rate limit; admin API returns 403 to non-admins; gateway deny-by-default.
Finding: no leak found. Open: independent security review; Groq zero data retention unconfirmed.

## 7. Privacy
Checked: no provider is contacted without versioned consent (unit test asserts zero calls); text and
audio consent separate; audit log content-free (hosted test asserts no learner text); Gemini limited
to the Sponsor preview because of its UK/EEA terms.
Open: data protection review before any learner release; ZDR confirmation.

## 8. Free tier and expenditure
Checked: neither account has billing (Sponsor confirmation); caps below published free limits;
administrators can only lower caps; daily quota errors exhaust the model; Groq Whisper's 10 s
minimum counted.
Finding: £0 holds. Gemini free quotas are small (about 20 chat and 10 TTS requests a day per model observed).

## 9. Multilingual
Checked: per-capability qualification of the 17 languages in scope (Sponsor decision of 11 December
2026) in three dispatched qualification runs (48858998516, 48866681747, 48951725269): conversation, multi-turn,
grammar (error and correct cases), understanding, tutor, recognition, synthesis and pronunciation,
each on Groq and Gemini where both apply. Matrix: architecture doc section 8a.
Findings and fixes: Groq over-corrected correct French and Arabic sentences and Gemini paraphrased
transcripts and answered "heard nothing" for a different phrase (fixed in the prompts and a
missed-speech fallback; the second run confirmed). Groq Romanian and Gemini Arabic grammar and both
providers' Hindi grammar are restricted; Groq Arabic grammar is provisional. A third run (48951725269)
qualified Arabic synthesis, recognition and pronunciation on natural speech. Pronunciation mismatch
detection for Portuguese, Chinese and Hindi stays provisional. Igbo, Hausa and Yorùbá gaps are deferred (section 10a), with functionality kept.
Independent native-speaker review is still required for all 20 languages.

## 10. Accessibility
Checked: axe scans (WCAG 2.2 AA tags) of the landing, discover, sign-in, recovery, onboarding,
workspace, settings and Speak pages now run in Chromium, Firefox and WebKit; labelled checkboxes;
status messages as text; admin tables with scoped headers. The recorder now says why recording is
unavailable (permission denied, no microphone, or not supported) instead of one generic message.
Open: screen-reader and keyboard pass on real devices; the admin workspace was not axe-scanned in CI.

## 11. Performance
Checked: Groq conversation p50 380 ms, p95 858 ms; Whisper p50 293 ms, p95 811 ms; Gemini conversation
p95 8.8 s; Gemini TTS about 2.4 s; hosted UI reply 511 ms. Overall deadline 28 s.
Finding: Gemini audio as a recogniser timed out on 3 of 3 attempts with gemini-3.5-flash (now moved
after flash-lite, which answered in 1.2 to 5.6 s).

## 12. Regression
Checked: all pre-existing unit tests (101), browser suites in Chromium, the same suites in Firefox and
WebKit (new cross-browser job), staging gateway tests, B4 speech model job and CEFR job.
Findings: the cross-browser job found real compatibility issues that are now handled (WebKit ignores
per-instance `mediaDevices` overrides in tests; no MediaRecorder or LCP entries in the WebKit build;
no WebGL2 in headless Firefox without a GPU; no audio sink on the runner). Each browser-specific path
is recorded on the test as an annotation and the Chromium path is unchanged; no assertion was
removed for Chromium.

## 13. Adversarial
Checked: 6 live prompt-injection and unsafe prompts across 6 languages (0 leaks, 0 wrong-language
replies shown); unit tests for injection isolation, invented tutor IDs, unbounded grammar rewrites,
HTML in TTS text, oversize audio.
Open: independent red-team.

## 14. Deployment readiness
Ready for ChatGPT to merge and deploy after Sponsor approval, provided `GROQ_API_KEY` and
`GEMINI_API_KEY` are set on Render. Without them every function falls back to the on-device path
(tested in the hosted step's no-consent case and in unit tests).

## 15. Final engineering acceptance
Engineering acceptance (self-audit): met for the restricted Sponsor preview, with these conditions:
Groq Orpheus terms, Groq ZDR, Render variables, Gemini restricted to the preview, and the open
independent gates (architecture doc section 10). Not accepted for release to learners.
