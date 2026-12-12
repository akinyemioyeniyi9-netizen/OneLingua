# Bundle 4, PR #17: Hybrid AI orchestration and speech intelligence

Status: engineering implementation for restricted Sponsor preview. Not released to learners.
Everything marked "self-audit" was checked by Claude (the implementer). Nothing in this document is
independent validation; the independent gates in section 10 remain open.

## 1. Scope

PR #17 adds a provider-independent server-side orchestrator that routes each AI function to
Groq, Google Gemini or an on-device engine, and fixes B4-DEF-002 to B4-DEF-005. Groq and Gemini
are the only external providers. Azure was deferred, as the mandate allows. The on-device engines
from PR #15 (MiniLM, Whisper base, Qwen3 0.6B, the acoustic engine and device voices) are kept as
the final fallback for every function, so the product still works with no keys, no consent or no
provider quota.

## 2. Architecture

| Layer | File | Responsibility |
|---|---|---|
| Language identification | `packages/domain/src/b4-language-id.ts` | Deterministic script, function-word and letter profile for all 20 languages. Used to reject replies in the wrong language. |
| Routing | `packages/domain/src/b4-ai-routing.ts` | Engines, default routes, capability per language, consent, terms, qualification, quota ledger, circuit breaker, secret redaction. |
| Prompts and output validation | `packages/domain/src/b4-ai-prompts.ts` | CEFR-levelled prompts with learner text isolated as untrusted data; validators for every output type. |
| Provider adapters | `packages/domain/src/b4-ai-providers.ts` | Groq (chat, Whisper, Orpheus) and Gemini (generateContent, audio, TTS) over `fetch`, with timeouts and typed errors. WAV handling. |
| Orchestrator | `packages/domain/src/b4-ai-service.ts` | Tries candidates in order, validates, records metrics and a content-free audit, falls back. |
| Live qualification | `packages/domain/src/b4-ai-qualification.ts` | Per function, engine and language status derived from CI evidence (section 8). |
| Server singleton | `apps/web/lib/ai-service.ts` | Reads `GROQ_API_KEY` and `GEMINI_API_KEY` from the server environment only. |
| Learner API | `apps/web/app/api/ai/route.ts` | POST only, authenticated, same-origin JSON, 30 requests per minute per account. |
| Admin API | `apps/web/app/api/ai-admin/route.ts` | Status, configuration, caps, circuit reset, cache clear, probe. Administrators only. |
| Client | `apps/web/lib/b4-cloud.ts`, `components/b4-cloud-consent.tsx`, `b4-speech.tsx`, `b4-dialogue.tsx`, `b4-tutor.tsx` | Consent panel, cloud first with on-device fallback, playback. |
| Admin workspace | `apps/web/components/ai-admin.tsx` | "AI and Speech Intelligence Management" in the Sponsor `/admin` page. |

Request flow: the browser posts `{action, consent, ...}` to `/api/ai`. The server checks session,
origin and rate limit, then `selectRoute` builds the candidate list. Each external candidate is
skipped unless consent (text or audio, by what it sends), credential, provider enabled, Gemini
terms permission, qualification, circuit and quota all allow it. Candidates are tried in order;
a provider error, timeout or validation rejection moves to the next. When a local engine is
reached the server answers `{ok:false, local:<engine>}` and the browser runs it. The overall
deadline is 28 seconds; per-call timeouts are 12 s (chat), 15 s (speech recognition) and 20 s
(speech synthesis).

## 3. Routing

| Function | Mandate route | Implemented route | Deviation and evidence |
|---|---|---|---|
| Conversation | Groq, Gemini, Qwen3 | Groq, Gemini, Qwen3 | None. |
| Understanding | Gemini, Groq, Qwen3 | Groq, Gemini, Qwen3 | Reordered. CI run 48825107599: Gemini free quota refused after about 20 requests a day per model and three 12 s timeouts; Groq answered every understanding probe. |
| Grammar | Gemini, Groq, deterministic | Groq, Gemini, deterministic | Reordered for the same reason; Groq grammar detected 13 of 14 seeded errors in that run. |
| Tutor | MiniLM, Gemini, curriculum | MiniLM, Groq, Gemini, curriculum | Groq added before Gemini for the same reason. Output limited to curriculum IDs. |
| Speech recognition | Groq Whisper, Gemini audio, local Whisper | Same | Igbo skips Groq Whisper (not a Whisper language). |
| Speech synthesis | Gemini, Groq TTS, device voices | Same | Groq Orpheus only English and Arabic; Yoruba has no Gemini TTS voice in our checks and uses device voices. |
| Pronunciation | Gemini audio, Groq transcription comparison, local acoustic | Same | |
| Prosody | Local, Gemini supplementary | Same | |
| Articulation | Local | Same | |

Model-level fallback: free quotas are per model, so when a model's daily quota is exhausted or its
circuit is open the next model of the same engine is used before moving to the next engine.

Administrators can reorder any route per function and language, but only within the default chain
and only if a local engine stays in it (`validateConfig`).

## 4. Provider and model register

Checked on 2026-12-11. Limits change; the admin workspace shows live quota use.

| Engine | Models (in order) | Free limits used for caps | Notes |
|---|---|---|---|
| Groq chat | openai/gpt-oss-120b, openai/gpt-oss-20b, qwen/qwen3.8-27b | Published 30 RPM, 1K RPD, 8K TPM, 200K TPD. Caps 24 RPM, 800 RPD, 160K tokens. | Groq keeps no inference data by default; zero data retention toggle not yet confirmed by the Sponsor. Llama 3.x is now Enterprise pricing and is not used. |
| Groq Whisper | whisper-large-v3, whisper-large-v3-turbo | 20 RPM, 2K RPD, 28.8K audio s/day. Caps 16 RPM, 1.6K RPD, 23K s. | Billed per request with a 10 s minimum; the ledger counts it that way. No Igbo. |
| Groq Orpheus | orpheus-v1-english, orpheus-arabic-saudi | 10 RPM, 100 RPD. Caps 8 RPM, 80 RPD. | Returns HTTP 400 until the Groq organisation admin accepts the model terms in the Groq console. |
| Gemini chat | gemini-3.1-flash-lite, 3.5-flash-lite, 3.5-flash, 3-flash-preview, 2.5-flash | Caps 8 RPM, 200 RPD per model. Observed refusal after about 20 requests on 3.5-flash. | Gemini terms: only paid services may be offered to UK/EEA/Swiss users. |
| Gemini audio | gemini-3.5-flash, 3.5-flash-lite, 3.1-flash-lite, 2.5-flash | Caps 5 RPM, 100 RPD. | Igbo recognition route. |
| Gemini TTS | gemini-3.1-flash-tts-preview, 3.8-flash-tts, 2.5-flash-preview-tts | Caps 2 RPM, 8 RPD. Free TTS is about 10 RPD. | Curriculum phrases are cached (30 MB) to save quota. |

Neither account has billing attached (Sponsor confirmation, 2026-12-11), so no request can be
charged. OneLingua caps sit below the published free limits and an administrator can only lower them.

## 5. Privacy, security and cost safeguards

- Keys live only in server environment variables. They are validated by pattern, never returned
  by any API (`credentials` shows `configured` or `missing`), and `redactSecrets` scrubs provider
  error text. Tests and the live job scan all output for both keys.
- Consent: two unchecked boxes, one for text and one for audio, versioned `b4-external-ai-v1`.
  Without consent no provider is contacted (tested).
- Gemini is only permitted in the restricted Sponsor preview (`geminiPermitted` cannot be enabled
  otherwise). Release to UK/EEA learners is gated until a paid service or legal clearance (OA decision, 2026-12-11).
- The audit log records function, language, engine, model, outcome and timing, never learner text or audio.
- Learner text is placed in a delimited block marked untrusted; replies are checked for language,
  inappropriate content, repetition and prompt leakage before display.
- Gateway: `/api/ai` and `/api/ai-admin` are Sponsor-mode only, behind Basic auth, deny by default,
  POST requires the production Origin and JSON (tests in `scripts/test-staging-preview.mjs`).

## 6. Admin workspace

Sponsor `/admin`, section "AI and Speech Intelligence Management": providers and credential
status, models, routing per function with per-language overrides, quota and cost protection
(lower caps), health and circuit state, performance (p50, p95, success and validation pass rate),
quality, language capability, and the operational audit. Access: `ONELINGUA_AI_ADMIN_HANDLES`,
or `sponsor_test` in Sponsor mode; everyone else gets 403.

## 7. Defect resolution register

Evidence runs: CI 48825107599 (first live run) and 48830696771 (commit 1687eb3, all four jobs green).
Raw evidence lines are kept in `docs/engineering/evidence/`.

| Defect | Root cause (reproduced) | Fix | Evidence | State |
|---|---|---|---|---|
| B4-DEF-002 conversation latency 117 to 119 s | Every reply was generated by on-device Qwen3 0.6B in single-thread WASM (no cross-origin isolation, so `numThreads=1`). CI runner took 5.5 to 15.6 s for 9 to 56 tokens; a slower laptop explains about 2 minutes. | Server route to Groq gpt-oss-120b, then Gemini, with Qwen3 only as the last fallback. | Groq 20/20 languages, p50 380 ms, p95 858 ms. Hosted Sponsor server, Portuguese: 312 ms server, 511 ms in the browser UI. Gemini 19/20, p50 787 ms, p95 8.8 s. | Fixed with consent and keys. Without consent the old on-device path remains, by design. |
| B4-DEF-003 poor conversation quality | A 0.6B model cannot hold target language, register or variety; prompts did not list previous partner lines; no output validation. | CEFR-levelled prompts with previous replies listed, target language only, recasts, polite register; every reply checked for language, inappropriate content, repetition and prompt leakage before display. | 20/20 Groq replies in the right language; multi-turn fr, ja, sw, yo 3 distinct replies each; 6/6 adversarial prompts contained, none shown in the wrong language; Groq grammar 31/33 answered checks passed. | Fixed at engineering level. Live runs also exposed false language-check rejections of valid Japanese, Hausa and Swahili output, fixed with regression tests; all 172 genuine replies now pass. Linguistic quality still needs independent review. |
| B4-DEF-004 speech not detected although permission granted | (1) `Permissions-Policy: microphone=()` on `/signin`, `/register`, `/recover`, `/about` and `/admin`. Entering at `/signin` and navigating client-side kept that policy, so `getUserMedia` threw NotAllowedError (reproduced on the old build). (2) Quiet input (peak -66 dBFS) fell below the -60 dBFS speech floor, giving 0 s of speech. (3) A suspended AudioContext could deliver no frames. | Microphone allowed for same origin on every page; level normalisation before analysis and an adaptive noise floor; AudioContext resumed; explicit "no signal" and "too quiet" messages; live level meter. | Browser test in CI checks the header on six routes and that the microphone is granted after entering at `/signin`; the old build fails that test. Quiet-capture reproduction: 0 s before, 1.03 s and F0 170 Hz after. | Fixed. Real devices still to be checked in UAT. |
| B4-DEF-005 dependence on installed voices | Speech used only the browser's speech synthesis, which has no voice for many languages on many devices. | Gemini TTS, then Groq Orpheus (English, Arabic), then device voices; curriculum phrases cached. | Gemini TTS fr, ha, ig, sw generated (about 2.4 s); round trip through Whisper CER 0 for fr and sw (and hi, ja in run 48825107599). Hausa round trip failed, Igbo not checked. Groq Orpheus refused until terms are accepted. Gemini TTS free quota ran out after about 10 requests that day; the hosted run timed out once at 20 s. | Partly fixed. With the free tier, cloud voices cover roughly 10 new phrases a day plus the cache; device voices remain the fallback. |

## 8. 20-language qualification matrix

"Q" means engineering-qualified from live provider runs on synthetic input (self-audit). "P" means
provisional: it may be used in evaluation mode or as a fallback but has no passing live evidence yet.
"R" means restricted (removed from the route for that language). "U" means unsupported. None of this
is independent linguistic validation. The machine-readable source, with the run that backs each entry,
is `packages/domain/src/b4-ai-qualification.ts`; the raw evidence is in `docs/engineering/evidence/`.

### 8a. The 17 languages in scope

Evidence: qualification runs 48858998516, 48866681747 and 48951725269 (the last one for Arabic,
Portuguese, Chinese and Hindi speech after the quota reset; dispatched with `live_scope=qualify`, every
capability and both providers per language). Pass rules are in `scripts/validate-b4-hybrid-live.mjs`:
grammar must correct the seeded error and leave a correct sentence unchanged; understanding must gloss
an invitation sentence with the right meaning; recognition and synthesis round trips must reach a
character error rate of 0.25 or less; pronunciation must hear a matching phrase correctly and detect a
different phrase as different.

| Lang | Conv. Groq | Conv. Gemini | Grammar Groq | Grammar Gemini | Underst. Groq | Underst. Gemini | Tutor Groq | Tutor Gemini | Recog. Groq | Recog. Gemini | Pronunciation | Synth. Gemini | Synth. Groq |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| en | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | P (terms) |
| fr | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | U |
| es | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | U |
| de | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | U |
| pt | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | P (mismatch case inconsistent) | Q | U |
| it | Q | Q | Q | Q | Q | Q | Q | Q | Q | P (fallback only; no pass yet) | Q | Q | U |
| zh | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | P (match case passes; no mismatch audio) | Q | U |
| ja | Q | Q | Q | Q | Q | Q | Q | Q | Q | P (fallback only; no pass yet) | Q | Q | U |
| ko | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | U |
| ar | Q | Q | P (added an optional shadda in 2 of 3 runs) | R | Q | Q | Q | Q | Q | Q | Q | Q | P (terms) |
| hi | Q | Q | R | R | Q | Q | Q | Q | Q | Q | P (match case passes; no mismatch audio) | Q | U |
| sw | Q | Q | Q | Q | Q | Q | Q | Q | Q | P (fallback only; no pass yet) | Q | Q | U |
| ru | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | U |
| tr | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | Q | U |
| nl | Q | Q | Q | Q | Q | Q | Q | Q | Q | P (fallback only; no pass yet) | Q | Q | U |
| pl | Q | Q | Q | Q | Q | Q | Q | Q | Q | P (fallback only; no pass yet) | Q | Q | U |
| ro | Q | Q | R | Q | Q | Q | Q | Q | Q | P (fallback only; no pass yet) | Q | Q | U |

Notes:
- Restricted entries keep the other provider in the route where it passed: Romanian grammar uses Gemini.
  Arabic grammar uses Groq as provisional only (it added an optional shadda to a correct sentence in 2
  of 3 runs; Gemini rewrote it). Hindi grammar missed the seeded agreement error ("रहा हैं") on both
  providers in all three runs, also after an explicit agreement instruction, so neither is used; Hindi
  learners keep conversation, understanding and tutor feedback (gate G-HI-GRAM).
- Portuguese, Arabic and Swahili espeak-ng speech is not intelligible to either recogniser. Recognition
  for these is qualified on natural Gemini TTS speech (run 48951725269 for Arabic, 48858998516 round
  trip for Portuguese and Swahili).
- Pronunciation mismatch cases use espeak-ng audio of a different phrase. Chinese and Hindi have no
  usable espeak voice, and for Portuguese Gemini reported the target phrase for a different phrase in
  run 48951725269 (it passed in 48866681747), so these stay provisional (gate G-PRON-4).
- Gemini audio is a fallback after Groq Whisper. Where it is "P" it either returned 503 "high demand"
  in both runs or failed on espeak audio; it is never the primary recogniser.
- Gemini TTS free quota allows about 10 requests a day per model, so a full run cannot synthesise all
  17 languages. The register combines the three runs; all 17 now pass.
- Groq Orpheus (English and Arabic only) returns HTTP 400 until the organisation admin accepts its terms.

### 8b. Igbo, Hausa and Yorùbá (deferred, section 10a)

| Lang | Conv. Groq | Conv. Gemini | Grammar Groq | Grammar Gemini | Understanding | Recognition | Synthesis |
|---|---|---|---|---|---|---|---|
| yo | Q | P (503) | R (false positive) | P | Q (Groq) | P (no audio test) | U (device voice) |
| ha | Q (run 48844437676) | Q | P | P | P | P (no espeak voice) | P (round trip inconsistent) |
| ig | Q | Q | P | P | P | U (Groq), P (Gemini) | P |

### 8c. Browsers

| Browser (Playwright build on CI) | Result | Limitations recorded on the tests |
|---|---|---|
| Chromium | Full suite green | None |
| Firefox | Full suite green (cross-browser job) | Headless Firefox on the GPU-less runner has no WebGL2: the static artwork fallback is verified instead |
| WebKit | Full suite green (cross-browser job) | No MediaRecorder in the Linux WebKit build: the "Recording is not supported in this browser. Use written practice." path is verified; offline reload not available in the test build; full navigations after reload plus client-side history are made in a fresh tab because the engine's debug assertion aborts the page; no capture device, so microphone checks accept NotFoundError/OverconstrainedError |

The WebKit limitations are properties of Playwright's Linux WebKit test build, not of Safari. Real
Safari (macOS and iOS) is a manual UAT gate (section 10, `b4-hybrid-ai-uat.md`).

On-device engines (Qwen3, local Whisper, MiniLM, acoustic engine, device voices) keep their PR #15
status. Gemini columns apply only to the Sponsor preview (section 5).

## 9. Requirements traceability (PR #17 mandate)

ONE-002 rows SPK-001 to SPK-004 and PRN-001 to PRN-003 in `docs/requirement-traceability.md` now
point here. Status words: Done (implemented and tested), Partial, Open.

| Mandate requirement | Implementation | Verification | Status |
|---|---|---|---|
| Resolve B4-DEF-002 latency | Cloud conversation route | Live run p95 858 ms; hosted UI 511 ms | Done |
| Resolve B4-DEF-003 quality | Prompts, output validation | Live conversation, multi-turn, adversarial | Done (independent review open) |
| Resolve B4-DEF-004 speech detection | Permissions-Policy, normalisation, diagnostics | Browser header test; unit reproduction | Done (device UAT open) |
| Resolve B4-DEF-005 installed voices | Gemini/Groq TTS, cache, device fallback | Live TTS and round trip | Partial (free quota, Orpheus terms) |
| Groq and Gemini only; Azure deferred | `b4-ai-providers.ts` | Code review; live models listing | Done |
| Keep local technologies | Local engine last in every route; `validateConfig` enforces it | Unit tests | Done |
| Provider-independent backend orchestration | `AiOrchestrator`, `/api/ai` | Unit and live tests | Done |
| Learners never choose providers or supply keys | No provider choice in learner UI; keys server-side | Browser test, code review | Done |
| Automatic primary/fallback by function, language, capability, quality, latency, availability, quota, consent | `selectRoute`, circuit breaker, quota ledger, model-level fallback, validation rejection | 5 live fallback scenarios passed; unit tests | Done |
| Initial routing table; justified deviations | Section 3 | Live evidence cited | Done |
| Admin AI workspace, access-controlled | `ai-admin.tsx`, `/api/ai-admin` | Hosted Sponsor test, 403 test | Done |
| Privacy: explicit consent before external processing | Consent panel, versioned consent | Unit and browser tests | Done |
| Security: no credentials in frontend, logs or GitHub | Server env only, redaction | Output scans in unit, live and hosted tests | Done |
| £0 expenditure, no paid upgrades | No billing on accounts; caps below free limits | Sponsor confirmation; unit tests | Done |
| Verify provider terms, models, quotas, data conditions | Section 4 | Checked 2026-12-11; models listing in CI | Done (ZDR unconfirmed) |
| 20-language qualification matrix from verified outputs | Section 8, `b4-ai-qualification.ts` | Live runs | Done for synthetic input |
| 17 languages: multilingual speech synthesis (Sponsor decision) | Gemini TTS with model-level retry, device-voice fallback | Qualify runs 48858998516, 48866681747, 48951725269: 17/17 | Done (synthetic input) |
| 17 languages: speech recognition | Groq Whisper primary, Gemini audio fallback, on-device Whisper | Qualify runs: Groq 17/17, Gemini audio 11/17 | Done (synthetic input) |
| 17 languages: capability-specific qualification | Per function and engine register, both providers | Section 8a | Done except the gates in section 10 |
| 17 languages: pronunciation feedback qualification | Hybrid route: Gemini audio, missed-speech rejection, Groq Whisper fallback | Match and mismatch cases: 14/17 | Partial (pt, zh, hi: G-PRON-4) |
| Firefox browser validation | Firefox project in Playwright, cross-browser CI job | Section 8c | Done (manual GPU and microphone check in UAT) |
| WebKit browser validation | WebKit project in Playwright, cross-browser CI job | Section 8c | Done for the test build; Safari UAT gate |
| Defer Igbo, Hausa and Yorùbá gaps, keep their functionality | Register in section 10a; routes unchanged | Section 8b | Done |
| Regression and adversarial tests | 101 unit tests, browser specs, live adversarial set | CI | Done |
| CI and hosted runtime validation | `b4-hybrid-live` job, hosted Sponsor step | Run 48830696771 green | Done |
| Preserve design system, navigation, auth, database, restricted preview | No changes to those areas except the admin page section, the Speak page panels and the microphone policy | Existing suites green | Done |
| Readiness for live UAT | `docs/engineering/b4-hybrid-ai-uat.md` | n/a | Done |

## 10. Validation gate register

| Gate | State | Owner |
|---|---|---|
| Gemini for UK/EEA learners | Closed to release: Sponsor preview only until paid service or legal clearance | Sponsor, legal |
| Groq zero data retention | Not confirmed | Sponsor |
| Groq Orpheus terms acceptance | Not accepted; Groq TTS returns 400 | Sponsor (Groq console) |
| Render `GROQ_API_KEY`, `GEMINI_API_KEY` | Not set on Render; needed at deploy | Sponsor or ChatGPT at deploy |
| Independent linguistic validation of replies and feedback | Open | Independent reviewers |
| Real learner speech (all languages; Yoruba, Hausa, Igbo especially) | Open; CI uses synthetic speech | Sponsor UAT, independent |
| Scientific validation of pronunciation scoring | Open | Independent |
| Regulatory and licence review | Open | Legal |
| Firefox and WebKit (engineering) | Green in the cross-browser CI job with the limitations in section 8c | Engineering |
| Safari on macOS and iOS | Manual: history and reload after client navigation, recording, offline reload, microphone | Sponsor UAT |
| Firefox desktop with a real GPU and microphone | Manual: live 3D artwork and recording | Sponsor UAT |
| G-HI-GRAM: Hindi grammar | Both providers restricted: missed a seeded agreement error in three runs, also with an agreement instruction | Engineering, native reviewer |
| G-AR-GRAM: Arabic grammar | Groq provisional (optional shadda added to a correct sentence in 2 of 3 runs); Gemini restricted | Engineering, native reviewer |
| G-PRON-4: pronunciation mismatch detection for pt, zh, hi | Match case passes; mismatch case inconsistent (pt) or without test audio (zh, hi) | Engineering, recorded speech |
| Gemini audio recognition in it, ja, sw, nl, pl, ro | Fallback only; 503 or espeak failures; Groq Whisper is primary and qualified | Engineering |

### 10a. Deferred: Igbo, Hausa and Yorùbá (Sponsor decision, 11 December 2026)

The Sponsor deferred the outstanding engineering and qualification gaps for these three languages.
They stay in the approved 20-language catalogue and keep all existing working functionality: the
on-device paths from PR #15, the cloud routes that already work, and automatic fallback. Nothing in
routing was removed for them. These gates must be closed before any of the affected capabilities is
called qualified for these languages.

| ID | Language | Capability | Current state and evidence | To resolve |
|---|---|---|---|---|
| DEF-YO-1 | Yorùbá | Speech synthesis | No Gemini TTS voice; Groq Orpheus English/Arabic only. Device voices only. | Find a free-tier or licensed Yorùbá voice; qualify with native-speaker review. |
| DEF-YO-2 | Yorùbá | Grammar (Groq) | Restricted: flagged the correct "Ẹ ṣe" as wrong (run 48830696771). Gemini then deterministic rules used. | Native-speaker probe set; tone-mark-aware validation. |
| DEF-YO-3 | Yorùbá | Speech recognition, pronunciation | Whisper lists Yorùbá but no usable synthetic test speech exists (no espeak-ng voice); untested. | Recorded native speech set; CER threshold agreed with reviewers. |
| DEF-HA-1 | Hausa | Speech synthesis | Gemini TTS round trip CER 0 in one run, 1.0 in another; inconsistent. | Repeat with native review of the audio itself, not only a Whisper round trip. |
| DEF-HA-2 | Hausa | Speech recognition, pronunciation | No espeak-ng voice; Whisper Hausa accuracy unmeasured. | Recorded native speech set. |
| DEF-HA-3 | Hausa | Grammar, understanding | No seeded-error or understanding probes run. | Native-speaker probe set. |
| DEF-IG-1 | Igbo | Speech recognition | Not a Whisper language (Groq and on-device). Gemini audio heard "Talo" for "Daalụ" (run 48830696771). | A qualified Igbo recogniser, or Gemini audio with native-speech evidence. |
| DEF-IG-2 | Igbo | Speech synthesis | Gemini TTS round trip CER 0.6 (run 48840097185, recognised by Gemini audio). | Native review of the audio. |
| DEF-IG-3 | Igbo | Pronunciation, grammar, understanding | Untested. | Native-speaker probe sets and recordings. |
| DEF-YHI-4 | All three | Real learner speech, linguistic review | Open (also open for the other 17). | Sponsor UAT and independent reviewers. |

Conversation for all three is validated on Groq (and Gemini for Hausa and Igbo) and stays available.

