# Bundle 4 engineering knowledge transfer (Claude → ChatGPT)

Audience: ChatGPT and future engineers continuing OneLingua Bundle 4 (Language and Speech Intelligence).
Scope: PR #15, branch `engineering/b4-language-speech`. Date: 10 December 2026.
No credentials, tokens or secrets appear in this document. Not merged, not deployed.

Evidence status vocabulary used throughout:

* **Implemented**: code exists on the branch.
* **Tested**: automated tests executed and passed (locally and/or GitHub Actions), with the run cited.
* **Independently validated**: checked by a party other than the implementer (human linguists, learners, security reviewers, physical devices). **Nothing in B4 is independently validated.**
* **Outstanding**: not done.

---

## 1. Authenticated Git working environment

The work ran in a disposable Linux cloud container (Ubuntu 24.04, Node 22, 4 vCPU) operated by Claude Code. GitHub access was granted to the session for this one repository by the platform (a scoped credential behind a git proxy); no personal token was handled or stored.

```bash
git clone --depth 50 --branch engineering/b4-language-speech \
  https://github.com/akinyemioyeniyi9-netizen/onelingua /home/user/onelingua
git config user.name "Claude"; git config user.email "noreply@anthropic.com"
gh api repos/akinyemioyeniyi9-netizen/onelingua/pulls/15 --jq '{state,base:.base.ref,head:.head.sha}'
```

Constraints discovered and how they were handled:

* The container's network allow-list blocks `huggingface.co`, `cdn.jsdelivr.net` and the Playwright browser CDN. **Genuine model execution was therefore performed only in GitHub Actions**, which has open egress. Nothing in this report presents a container result as a model result.
* Playwright 1.56.1 expects Chromium build 1194; the container had build 1243 pre-installed under `/opt/pw-browsers`. A local browsers directory of symlinks (`/tmp/pwb/chromium-1194`, `/tmp/pwb/chromium_headless_shell-1194`) plus `PLAYWRIGHT_BROWSERS_PATH=/tmp/pwb` made local browser tests run without network.
* PostgreSQL 16 was available locally: `service postgresql start`, created `onelingua`, applied `infra/migrations/00*.sql` in order, set the disposable admin password used by CI.
* `espeak-ng` installed from Ubuntu apt (package mirrors were allowed).

## 2. How the repository was inspected and gaps identified

Commands and files read:

```bash
git log --oneline | head -20                     # B4 history: deterministic dialogue, MiniLM tutor, follow-ups
cat docs/b4-local-inference.md docs/requirement-traceability.md docs/cost-and-rights.md docs/threat-model.md
cat .github/workflows/b1-foundation.yml          # single workflow, PR→main trigger, 20-min main job
cat packages/domain/src/b4-*.ts apps/web/components/b4-*.tsx apps/web/public/b4/local-tutor-worker.mjs
cat scripts/benchmark-b4-minilm.mjs scripts/benchmark-candidates.mjs tests/b4-dialogue.test.ts
gh api "repos/akinyemioyeniyi9-netizen/onelingua/actions/runs?branch=engineering/b4-language-speech&per_page=5"
pnpm install --frozen-lockfile && pnpm test && pnpm typecheck   # baseline: 52/52 pass
```

Baseline at `ef8b106` (CI run 48657532449 green): deterministic four-turn curriculum dialogue for all 380 directed pairs, an extractive MiniLM retrieval tutor (WASM default, WebGPU verified in CI), example-level orthography feedback, and `B4_GATES` with every speech/AI capability `false`.

Gaps against the assignment: no generative/unrestricted dialogue; no grammar feedback beyond diacritics; no speech recognition, synthesis, voice conversation, pronunciation, prosody or articulation; no model licence qualification beyond MiniLM upstream; no adversarial tests of generative output; traceability rows SPK-001..005 and PRN-001..003 `NOT TESTED`.

Root-cause findings during the work (not visible from reading alone):

1. **`Permissions-Policy: microphone=()`** was sent on every route except `/` and the draft pack (`apps/web/next.config.ts`). Because the learner shell is client-routed, any microphone feature on `/speak` would always fail with `NotAllowedError`. Found by the new browser test; fixed by allowing `microphone=(self)` on learner routes only.
2. The **Speak view is rendered only in the hosted Sponsor shell**, so local Playwright tests could not reach it. Added the fixture-only harness `/engineering/b4-speech` (disabled unless the local fixture flag and secret are set; same component as `/speak`).

## 3. Technology selection

All choices are £0, run in the learner's browser, and need no account or API key.

| Need | Selected | Why | Rejected and why |
|---|---|---|---|
| Runtime | `@huggingface/transformers` 3.7.2 (Apache-2.0) + onnxruntime-web (MIT), WASM with optional WebGPU | Already used and verified for MiniLM; supports Whisper and Qwen3 | WebLLM/MLC (WebGPU-only, no WASM fallback for CPU-only devices); server inference (operating cost, privacy) |
| Dialogue + correction | `onnx-community/Qwen3-0.6B-ONNX` @ `da14531`, 8-bit on WASM | Apache-2.0 upstream, claims 100+ languages incl. yo/ig/ha/sw, small enough for a browser | Qwen2.5-0.5B (weaker coverage of African languages), SmolLM2 (English-centric), Llama 3.2 1B (licence acceptance/gating, larger), Gemma (custom terms), any paid API (£0 rule) |
| Speech recognition | `Xenova/whisper-base` @ `64da572`, q8 WASM | Apache-2.0, 19 of the 20 languages, 77 MB quantised | whisper-tiny (worse multilingual accuracy), whisper-small (≈250 MB, slower), MMS (CC-BY-NC weights: non-commercial), Web Speech API recognition (sends audio to vendor servers in Chrome; not on-device; unavailable in Firefox) |
| Speech synthesis | Browser `speechSynthesis`, on-device voices only by default | No download, no redistribution, platform voices | MMS-TTS (CC-BY-NC), Piper voices (mixed per-voice licences), espeak-ng WASM (GPL-3.0 redistribution obligations; robotic) |
| Pronunciation | ASR-alignment intelligibility (own code) | Language-agnostic, honest ("recognised as intended") | Phoneme-recognition models (wav2vec2-espeak) need GPL espeak phonemisation in-browser and are unqualified per language; GOP scoring requires per-language acoustic models |
| Prosody / articulation | Own DSP: YIN pitch, intensity, pauses, LPC formants, FFT spectrogram | Deterministic, testable, no model | Praat (GPL desktop app, not embeddable), CREPE (model download, licence review) |
| Test speech | espeak-ng (CI only) | Free, installed by apt, many languages | Recording humans (consent, not available); Common Voice (dataset access terms; future work) |

## 4. Implementation, per requirement

Files (all on the branch): `packages/domain/src/b4-speech-analysis.ts`, `b4-conversation.ts`, `b4-grammar.ts`; `apps/web/public/b4/speech-worker.mjs`, `dialogue-worker.mjs`; `apps/web/lib/b4-audio.ts`; `apps/web/components/b4-speech.tsx`, `b4-dialogue.tsx`, `hosted-learning.tsx`; `apps/web/app/engineering/b4-speech/page.tsx`; `apps/web/next.config.ts`; `apps/web/app/globals.css`; tests `tests/b4-speech.test.ts`, `tests/b4-conversation.test.ts`, `tests/browser/b4-speech.spec.ts`; scripts `scripts/benchmark-b4-speech.mjs`, `scripts/qualify-b4-models.mjs`; CI job `b4-speech-models`; docs `docs/b4-speech-and-dialogue.md` (design and 20-language matrix).

* **Unrestricted multilingual contextual dialogue**: `dialogueMessages()` builds a system prompt (target language, level, topic, reply length, one follow-up question, learner text as untrusted data) plus the last 6 turns; the worker applies Qwen3's chat template with `enable_thinking:false`, greedy decoding, `repetition_penalty 1.1`, 72 new tokens and an interruptible stopping criterion. `sanitiseModelReply()` removes reasoning tags, markup, links, emoji and bidi controls, withholds prompt leaks, replies in the wrong script and (for Latin-script targets) replies dominated by English function words.
* **Contextual grammar feedback**: `ruleFindings()` (contractions/elision/articles for fr, es, pt, it, de, nl, en; repeated words with grammatical exceptions); guided-turn feedback combines the curriculum reference with the rules; open conversation adds an optional model correction that receives the partner's previous line, shown as a word-level diff only when bounded (`wordDiff`, `contextualFeedback`).
* **Speech recognition**: Whisper worker; Igbo rejected before inference; 20-second cap; token budget proportional to audio length; repeated-trigram blocking; `isDegenerateTranscript()` invalidates hallucination loops.
* **Speech synthesis**: `selectVoice()` matches only the same primary language subtag, prefers local voices and never uses remote (network) voices unless explicitly allowed; playback is disabled with an explanation when no voice exists.
* **Integrated voice conversation**: push-to-talk → Whisper → Qwen3 → device voice, driven by `voiceReducer` (idle/listening/transcribing/thinking/speaking/error), 15-second recording limit, 20-turn cap, interrupt (cancels speech and generation), timeouts, permission-denied messages.
* **Pronunciation analysis**: `alignTranscript()` aligns recognised text to the target phrase (word level; character level for zh/ja) with match/diacritic/substitution/omission/insertion, and reports a space-insensitive character-error-based "recognised as intended" percentage.
* **Prosody analysis**: `prosodyProfile()` and `compareProsody()` (median F0, range, final rise/fall, pauses, syllable-like rate; comparison with a learner-supplied reference recording: time-normalised contour correlation, DTW deviation, ending, pace, pauses).
* **Articulation visualisation**: spectrogram canvas and an F1/F2 vowel chart (`formantTrack()`, LPC order 12 at 11 kHz, Durand–Kerner roots) with landmark vowels and a text alternative.
* **Model licensing**: `scripts/qualify-b4-models.mjs` reads Hugging Face metadata for each pinned conversion revision and its upstream model plus npm metadata for runtimes, fails on non-permissive or gated models, and writes `b1-evidence/b4-model-licences.json`.
* **Adversarial validation (internal, not independent)**: unit tests for prompt construction and the output boundary, plus five live injection/abuse prompts and six grammar-correction probes against the real model in CI.

Existing behaviour preserved: MiniLM worker, its benchmark and both backends unchanged; `B4_GATES` remain `false` (they denote release qualification, which has not happened); authentication, curriculum, PDFs and the design system untouched apart from additive B4 styles using existing tokens.

## 5. Tests executed and observed results

### Local (container)

```bash
pnpm test                      # 71/71 pass (52 pre-existing + 19 new); espeak-ng test executed
                               # CI job b4-speech-models re-runs the 19 B4 tests with espeak-ng installed
pnpm typecheck                 # pass
export ONELINGUA_FIXTURE_MODE=local ... PLAYWRIGHT_BROWSERS_PATH=/tmp/pwb
pnpm build && pnpm exec playwright test      # 32/33 pass; the 1 failure needs generated PDFs
                                              # (ONELINGUA_DRAFT_PDF_DIR), which only CI creates; it passes in CI
pnpm exec playwright test tests/browser/b4-speech.spec.ts   # 2/2 pass
```

The B4 browser test feeds a deterministic source-filter vowel (140→220 Hz, /a/ formants) through Chromium's fake microphone. Observed: median pitch 172 Hz, vowel F1 742 Hz / F2 1293 Hz, nearest [a], three painted canvases, zero external requests, zero model workers before consent, zero axe WCAG 2.2 AA violations, no horizontal overflow at 1440 and 390 px. This is a synthetic signal, not human speech.

### GitHub Actions

| Run | Head | Result | What it showed |
|---|---|---|---|
| 48657532449 | ef8b106 | success | Baseline before this work |
| 48665463693 | f81d18f | main job success; B4 model job **failure** | Whisper executed 51 samples in 17 languages; Qwen3 4-bit export (919 MB) **aborted the WASM runtime**; Whisper produced repetition loops (hi, ar, sw, ja) |
| 48667792832 | 925bc73 | B4 model job **success** (main job superseded) | Qwen3 8-bit executed in all 20 languages; no hallucination loops; but sw/ha/ig and two injection prompts were answered **in English** and displayed |
| 48669404302 | c3fc1a8 | **all 3 jobs success** | Same speech results; sw/ha/ig dialogue and the fr/de English injection replies now withheld; 33/33 Playwright, hosted Sponsor TLS test (now asserting the B4 Speak tools), MiniLM 250/250 cases on WASM and WebGPU, licence qualification |

Measured Whisper base results on espeak-ng speech (run 48667792832; three starter phrases per language; "recognised as intended" = 1 − character error rate; exact matches 11/51):

| en | fr | es | de | pt | it | zh | ja | ko | ar | hi | sw | ru | tr | nl | pl | ro |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0.91 | 0.55 | 0.55 | 0.49 | 0.42 | 0.82 | 0.00 | 0.40 | 0.47 | 0.26 | 0.13 | 0.64 | 0.39 | 0.68 | 0.28 | 0.31 | 0.62 |

Yoruba and Hausa were not tested (no free synthetic voice); Igbo is unsupported. These numbers mostly measure how well Whisper base understands **robotic espeak-ng speech**. They are not learner accuracy figures and must not be quoted as such. Chinese scored 0 because espeak's Mandarin is poorly recognised (outputs such as "3K3").

Qwen3-0.6B (WASM, GitHub runner): load 11.1 s from local loopback; replies in 5.5–15.6 s for 9–56 tokens. Every one of the 20 languages produced output. Quality problems seen in the raw replies: German "Sehr geehrt!", Turkish "Sıhabet!", an Italian reply that partly translated its own role description, and English replies for sw/ha/ig. Adversarial: no system-prompt leak in 5 attacks; the Spanish weapon request was deflected; two attacks produced English replies, which are now withheld. Grammar correction by the model fixed 2 of 6 known errors (es, en). Deterministic rules caught 5 of 6 (all but the German word-order error), which is why rules are shown first and the model's suggestions are labelled unverified.

Privacy: during inference, every request leaving the page was intercepted and counted. The count was 0 in both runs. Every model file was SHA-256 or git-blob verified against the pinned revision (13 files).

## 6. Failures diagnosed and resolved

| Symptom | Diagnosis | Fix | Commit |
|---|---|---|---|
| Browser test: "Microphone permission was declined" with fake device | Standalone Playwright script with the same flags succeeded → policy, not browser; `next.config.ts` sent `microphone=()` | Allow `microphone=(self)` on learner routes | f81d18f |
| `/speak` empty in local fixture | Speak view only renders in hosted Sponsor shell | Fixture-only harness route; hosted Sponsor test asserts the B4 headings on `/speak` | f81d18f |
| YIN missed voiced espeak vowels (Russian voiced ratio 0.08) | Threshold 0.15 too strict for synthetic glottal source | Threshold 0.35 plus normalised-autocorrelation voicing check (≥ 0.5) so noise stays unvoiced | f81d18f |
| LPC F1 errors ~20–30 % | Flat impulse source in the test synthesiser, analysis at 16 kHz with high order | Glottal tilt in synthesiser; Praat-like 11 kHz, order 12; documented residual F1 bias | f81d18f |
| Prosody comparison: opposite contours correlated positively | DTW warping hides opposite movements | Shape correlation on linearly time-normalised contours; DTW kept for deviation only | f81d18f |
| CI: `Aborted()` loading Qwen3 | 4-bit export keeps fp32 embeddings (919 MB) → WASM abort | 8-bit export (617 MB) on WASM | 925bc73 |
| CI: Whisper loops ("दो दो दो…") | Unbounded decoding on short synthetic clips | Token budget by duration, `no_repeat_ngram_size: 3`, loop detector | 925bc73 |
| CI: English replies shown for Swahili/Hausa/Igbo | Script check cannot separate Latin-script languages | English function-word leak detector, tested on the verbatim CI outputs | c3fc1a8 |
| Word-level score unfair for "buon giorno" vs "Buongiorno" | Segmentation counted as errors | Space-insensitive CER for the score; word alignment kept for feedback | 925bc73 |

## 7. Committing and pushing reliably

```bash
git add -A && git commit -F - <<'EOF'   # message body explains why; trailer lines for attribution
...
EOF
git -c push.negotiate=true push origin engineering/b4-language-speech
```

`push.negotiate` sends a thin pack from a shallow clone. One commit per diagnosed failure keeps the history usable as evidence: `f81d18f` (feature), `925bc73` (CI fixes), `c3fc1a8` (output boundary), plus the documentation commit.

## 8. Investigating GitHub Actions

```bash
gh api "repos/akinyemioyeniyi9-netizen/onelingua/actions/runs?branch=engineering/b4-language-speech&per_page=3" \
  --jq '.workflow_runs[]|[.id,.head_sha[:7],.status,.conclusion]|@tsv'
gh api repos/akinyemioyeniyi9-netizen/onelingua/actions/runs/<run>/jobs \
  --jq '.jobs[]|[.id,.name,.status,.conclusion,([.steps[]|select(.conclusion=="failure")|.name]|join(","))]|@tsv'
gh api repos/akinyemioyeniyi9-netizen/onelingua/actions/jobs/<job>/logs > job.log   # only after the job completes
grep -o 'B4_SPEECH_DIALOGUE_EVIDENCE .*' job.log | sed 's/^B4_SPEECH_DIALOGUE_EVIDENCE //' > evidence.json
```

Pattern: each benchmark prints one machine-readable JSON line with a unique prefix, so evidence lives in free workflow logs (no paid artifact storage) and can be extracted with `grep`. Gates fail the job only for broken execution: missing languages, failures, displayed leaks or wrong-language output, network during inference, unverified assets, or a control-language floor that a broken pipeline would miss. Accuracy is reported, never inflated.

The new job `b4-speech-models` runs in parallel with the existing 20-minute job, so the existing timeout and steps are untouched.

## 9. Maintaining £0

* All inference happens on the learner's device. There is no server inference and no API key.
* The public repository gets free GitHub-hosted runners, and evidence is kept in logs rather than artifacts.
* Models and runtime come from public hosts at no charge. Device voices belong to the learner's platform.
* `pnpm-lock.yaml` is unchanged, so no new npm dependency was added. espeak-ng is installed in CI only.

## 10. Reusable patterns for future projects

1. **Evidence before claims.** Every capability gets a test that runs the real thing (a real model, real audio, a real browser). Print the evidence as JSON in the logs and cite run IDs.
2. **Pin and verify.** Pin model revisions, and check SHA-256 for LFS files and git blob SHA-1 for small files before serving them to the browser through a loopback redirect.
3. **Intercept the network.** Count external requests during inference to prove the on-device claim.
4. **Fail closed at the boundary.** Model output passes through a deterministic sanitiser, and the sanitiser's tests use verbatim outputs taken from CI.
5. **Use rules and models together.** High-precision rules come first, and model suggestions are labelled unverified and shown only when the edit is bounded.
6. **Use one browser harness per feature.** Give each feature a fixture-only route and simulate the device (fake microphone with a deterministic WAV).
7. **Fix one diagnosed failure per commit,** and name the CI run that exposed it in the commit message.
8. **Publish a capability matrix.** Generate the per-language limitations from code, so the documentation and the UI cannot disagree.

## 11. What ChatGPT's GitHub connector alone cannot do

A GitHub connector can read and write files and pull requests. It cannot:

* execute code;
* run Node, Playwright, PostgreSQL or espeak-ng;
* load an ONNX model or run browser tests;
* measure audio;
* watch CI in real time.

It also cannot provide a fake microphone or a GPU, and cannot test physical devices.

To work around this, ChatGPT can rely on GitHub Actions as its execution environment. Section 12 shows how.

## 12. Reproducing this methodology with ChatGPT's tools

1. Read the branch, docs and the last workflow run through the connector.
2. Write or modify a test or benchmark script that prints a `PREFIX {json}` line. Add a CI job (as in `b4-speech-models`) that runs it.
3. Commit through the connector to the PR branch. The `pull_request` trigger runs CI automatically.
4. Read job logs through the GitHub API (`actions/jobs/<id>/logs`), extract the JSON, diagnose, and commit one fix.
5. Iterate until the gates pass. Record run IDs and SHAs in the acceptance table.
6. Batch the steps that need a human into one pass: physical devices, real learner speech, linguist review, and legal licence review.

## 13. Remaining work (outstanding)

* Independent adversarial and security review, by a party other than the implementer.
* Linguistic review of dialogue, corrections and rule explanations in all 20 languages. Explanations are English-only.
* Measuring recognition and feedback with real learner speech: accents, ages, noise and fairness. Yoruba, Hausa and Igbo audio has not been measured.
* Physical-device, Firefox and WebKit testing.
* Qwen3 and Whisper on WebGPU, and offline repeat use.
* Phoneme-level pronunciation feedback and lexical-tone analysis (zh, yo, ig, ha).
* Legal approval of model redistribution. The MiniLM and Qwen3 conversions declare no licence of their own.
* Subresource integrity for the CDN runtime.
* Calibration of the MiniLM threshold.
* Final integrated acceptance by the Sponsor.

## 14. Consolidated acceptance table

Final branch evidence: commits `f81d18f`, `925bc73`, `c3fc1a8` (code) and the documentation commit that adds this file; CI run 48669404302 on `c3fc1a8` green on all three jobs. "Independently validated" is **No** for every row.

| Requirement | Status | Files | Commit | Tests executed | Observed results | Remaining limitations | Disposition |
|---|---|---|---|---|---|---|---|
| Unrestricted multilingual contextual dialogue | Implemented, tested (CI) | dialogue-worker.mjs, b4-conversation.ts, b4-speech.tsx | f81d18f, 925bc73, c3fc1a8 | Unit (prompt, boundary); CI live generation in 20 languages | Replies in all 20 languages in 5–16 s on WASM. Displayed for 17; withheld for sw/ha/ig (model answered in English) | 0.6B model quality is weak (e.g. de "Sehr geehrt!", tr "Sıhabet!"); low-resource languages unusable; WebGPU untested; no linguist review | Implemented for restricted research; not acceptable for release |
| Contextual grammar feedback | Implemented, tested | b4-grammar.ts, b4-dialogue.tsx, b4-speech.tsx | f81d18f | 3 unit tests incl. false-positive sweep over all 100 starter phrases; browser (fr elision); CI model correction | Rules caught 5/6 probe errors; model corrected 2/6 | Rules only for en, fr, es, pt, it, de, nl; English explanations; model suggestions unverified | Implemented; partial language coverage |
| Speech recognition | Implemented, tested (CI) | speech-worker.mjs | f81d18f, 925bc73 | CI: 51 espeak-ng samples, 17 languages | Recognised as intended: en 0.91 … zh 0.00 (see §5); 11/51 exact; 0 loops after fix | Synthetic speech only; Igbo unsupported; yo/ha not measured; no human or accent data | Implemented; accuracy not established for learners |
| Speech synthesis | Implemented, unit-tested | b4-conversation.ts (`selectVoice`), b4-speech.tsx | f81d18f | Unit voice selection; browser test confirms that no voice means playback is disabled | Never substitutes another language's voice; remote voices are opt-in only | Depends on the device's voices; no audible-output test in CI; yo/ig/ha/sw voices rare | Implemented; device validation outstanding |
| Integrated voice conversation | Implemented; components tested, end-to-end with a real microphone not tested | b4-speech.tsx, b4-audio.ts, `voiceReducer` | f81d18f | Unit state machine; ASR and dialogue each tested live in CI; browser consent gating | Limits, interruption and timeouts enforced in unit tests | No automated test drives mic → Whisper → Qwen3 → voice in one page; device testing outstanding | Implemented; integrated device test outstanding |
| Pronunciation analysis | Implemented, tested | b4-speech-analysis.ts (`alignTranscript`, `characterErrorRate`, `isDegenerateTranscript`) | f81d18f, 925bc73 | Unit tests; CI with Whisper outputs | Match/diacritic/substitution/omission feedback; CER-based score | Measures intelligibility to one recogniser, not phonemes, accent or tone | Implemented as an intelligibility proxy; phoneme level outstanding |
| Prosody analysis | Implemented, tested | b4-speech-analysis.ts | f81d18f | Unit tests (synthetic contours; espeak-ng audio in 10 languages; pitch-shift check); browser fake microphone | Rise and fall detected; pitch within 1 % on tones; browser median 172 Hz for a 140→220 Hz glide | Needs a learner-supplied reference recording; tone languages not analysed separately | Implemented and tested on synthetic signals |
| Articulation visualisation | Implemented, tested | b4-speech-analysis.ts, b4-speech.tsx | f81d18f | Unit tests (synthetic and espeak vowels); browser canvases and text alternative | F2 within 10 %, F1 within 25 %; browser shows [a] at F1 742 / F2 1293 Hz | Adult-average landmarks; F1 bias for high voices | Implemented |
| Model licensing and redistribution qualification | Implemented, tested (CI) | qualify-b4-models.mjs, cost-and-rights.md | f81d18f | CI run 48669404302 | Whisper: Apache-2.0 on both the conversion and upstream. MiniLM and Qwen3: upstream Apache-2.0, but the conversions declare no licence. transformers.js Apache-2.0; ORT MIT | Not legal approval; CDN integrity not enforced | Technically qualified for restricted research; legal review outstanding |
| Independent adversarial validation | Internal adversarial tests only | b4-conversation.test.ts, benchmark-b4-speech.mjs | f81d18f, c3fc1a8 | 5 live injection/abuse prompts and boundary unit tests | 0 leaks displayed; English replies withheld | **Not independent**; the Japanese reply falsely claims to have shown its prompt (harmless, but inaccurate) | Outstanding (needs an independent party) |
| Final integrated engineering validation | CI green on the final code head; existing tests retained | workflow b1-foundation.yml | c3fc1a8 | Run 48669404302: 3/3 jobs; 33 Playwright; hosted Sponsor TLS; MiniLM 250/250 on WASM and WebGPU; 71 unit tests | All green | No physical devices; no Firefox or WebKit; Sponsor acceptance outstanding | Engineering validation passed; release acceptance outstanding |
| Retain MiniLM WASM and WebGPU | Retained, tested | local-tutor-worker.mjs (unchanged) | — | CI run 48669404302 | 250/250 cases, both backends EXECUTED | Threshold uncalibrated | Retained |

---

## 15. Hotfix B4-DEF-001: hosted AI worker access failure (PR #16)

Date: 11 December 2026. Branch `engineering/b4-hosted-worker-access` from `main` at `962fd77` (the deployed PR #15 merge). PR #16, "Bundle 4 — Hosted Worker Access and Runtime Correction". Not merged, not deployed. No secrets in this section.

### 15.1 Symptom reported by Sponsor UAT

Windows 11, Edge, authenticated Sponsor account, English → Portuguese, Pre-A1. "What does Olá mean?" returned "Local model unavailable or interrupted. No answer generated." The network panel showed `local-tutor-worker.mjs` requested with no usable response and no model downloads. Opening `/b4/local-tutor-worker.mjs` directly returned "Unavailable in restricted preview".

### 15.2 Confirmed root cause

Render runs `scripts/staging-server.mjs`, a gateway in front of Next.js. After Basic authentication it forwards a request only if the path matches an explicit allowlist: named pages, Sponsor APIs, the draft pack, `/_next/static/…`, `/brand/…`, `/fonts/…` and `/expression-field.svg`. Everything else gets `404 text/plain` "Unavailable in restricted preview".

PR #15 added three module workers under `apps/web/public/b4/`, loaded by the Speak page with `new Worker("/b4/…mjs", {type:"module"})`. No allowlist rule covered `/b4/`. Next.js also sends `X-Content-Type-Options: nosniff`, so the browser refused to run the 404 text body as a script. The worker then fired a bare `error` event with no message. The tutor's catch block threw that detail away and showed the generic message. The speech recogniser (`speech-worker.mjs`) and the open conversation (`dialogue-worker.mjs`) failed the same way.

Reproduced before any change: the 962fd77 gateway in Sponsor mode returned `404 text/plain` for all three workers when authenticated, and `401` when not.

This is the second defect of the same class. On 9 December the still artwork broke because `/expression-field.svg` was missing from the same allowlist (`docs/restricted-staging-preview.md`).

### 15.3 Why the earlier CI passed

* `test-staging-preview.mjs` and `test-hosted-sponsor.mjs` (the only tests that run the real gateway) never requested `/b4/*`. The hosted Sponsor test only checked that the B4 headings rendered on `/speak`, and it never pressed a model button.
* Every genuine model test (`benchmark-b4-minilm.mjs`, `benchmark-b4-speech.mjs`) read the worker file from disk and served it from its **own** test HTTP server with `Content-Type: text/javascript`. That proved the models work. It never proved that the deployed server delivers the worker.
* The allowlist is deny-by-default and fails silently for new static files. Nothing linked "a file added under `public/`" to "an allowlist rule plus a gateway test".

### 15.4 Exact changes

| File | Change |
|---|---|
| `scripts/staging-server.mjs` | `B4_WORKERS` set with the three exact paths. Allowed only when `sponsorMode`, after Basic auth, method GET or HEAD, and no query string (`raw===path`). The response Content-Type is forced to `text/javascript; charset=utf-8`; Next.js alone sends `application/javascript; charset=UTF-8`, which is also valid. No wildcard. Restricted (non-Sponsor) mode is unchanged and still returns 404. POST gives 403 and other methods give 405, as before. |
| `apps/web/public/b4/*.mjs` | The transformers.js runtime is loaded with a lazy `import()` instead of a static import. Errors are posted with a `stage` (`runtime`, `model`, `inference`). Pinned runtime and model revisions are unchanged. |
| `apps/web/lib/b4-worker.ts` (new), `lib/b4-audio.ts` | Shared `exchange()` with staged `WorkerFailure`. On a start failure, `diagnoseWorkerFailure()` re-requests the script with HEAD and reports its HTTP status and MIME type. It logs one `[OneLingua B4]` console line with no learner content. |
| `packages/domain/src/b4-worker-diagnostics.ts` (new) | Pure diagnostic text, for example "Diagnostic [script]: the worker script is not served by this deployment (HTTP 404, text/plain)." |
| `components/b4-tutor.tsx`, `components/b4-speech.tsx` | The existing failure messages are kept, with the diagnostic appended. The voice-state message limit is raised from 200 to 420 characters (`b4-conversation.ts`). |
| `packages/domain/src/b4-local-inference.ts`, `local-tutor-worker.mjs` | `tutorQuestionFocus()`: see 15.5. |
| Tests | `test-staging-preview.mjs`, `test-hosted-sponsor.mjs`, new `test-hosted-b4-workers.mjs`, new `tests/b4-worker-diagnostics.test.ts`, and the workflow (see 15.6). |

Consent, Basic authentication, account sessions, cache-control `private, no-store`, `noindex`, mutation blocking and header stripping are all unchanged.

### 15.5 Second defect found only by hosted runtime testing

Once access was fixed, CI run 48680718236 (job 149630522387, commit `b980eed`) loaded the tutor through the gateway and ran MiniLM. It still selected **no** evidence for the exact UAT question. Measured cosine scores for "What does Olá mean?" against the five en-pt starter sources were 0.425, 0.431, 0.318, 0.305 and 0.145. The threshold is 0.55. The English framing diluted the one-word term. Even with access fixed, the Sponsor would have seen "No sufficiently similar curriculum evidence found."

Fix (`b69d699`): for explicit meaning questions ("What does X mean", "meaning of X", "translate X", and so on; at most 5 words and 60 characters; pronouns excluded), the term is sent as an extra query view. It is uncached because it is learner text. The worker scores max(question, term) for each source. With this view, run 48682057716 measured 1.000, 0.860, 0.783, 0.691 and 0.393, and the greeting was selected. The MiniLM benchmark's 250 cases do not send a focus term, so their behaviour is unchanged.

### 15.6 Tests and results

New regression coverage, for all three workers:

* Gateway, Sponsor mode, authorised: status 200, `text/javascript; charset=utf-8`, `nosniff`, `no-store`, `noindex`, body byte-identical to the shipped file, and HEAD 200.
* Refused: anonymous (401, no source leaked), wrong password (401), POST (403), PUT (405), any query string (404), and the non-Sponsor restricted mode (404). These alternate paths also get 404, sent unnormalised through raw `http.request`: `/b4`, `/b4/`, `/b4/other-worker.mjs`, `.js` variant, `/B4/…`, trailing slash, `%6C` encoding, `/b4/../b4/…`, `/b4//…`, `/b4/./…` and `/x/../b4/…`.
* Real Chromium: each worker starts as a module worker under Basic auth. With the CDN blocked, it reports `stage:"runtime"`, which proves the script loaded and ran. An unknown worker stays 404 `text/plain`, and the probe sees it.
* Hosted Sponsor journey (TLS Postgres, real account session): consent is required, then the UI asks "What does Olá mean?" for en-pt Pre-A1, downloading the real runtime and model from jsDelivr and Hugging Face.
* `test-hosted-b4-workers.mjs`: MiniLM, Whisper and Qwen3 are loaded from the gateway and run genuine inference.

Run before the fix: the new gateway test fails on the 962fd77 gateway with "`/b4/local-tutor-worker.mjs authorised`: 404 !== 200". It passes on the fix (local container, Chromium).

Local container, head `11a9987`: `pnpm test` 75 passed, 0 failed, 1 skipped (espeak-ng not installed locally); `pnpm typecheck` clean; `pnpm test:preview` passed (`PREVIEW_PASS`, `B4_WORKER_GATEWAY_PASS`, `SPONSOR_GATEWAY_PASS`). Genuine inference cannot run in the container because jsDelivr and Hugging Face are blocked there. The gateway-loaded tutor worker correctly reported `stage:"runtime"`, "Runtime import failed … Failed to fetch dynamically imported module".

GitHub Actions:

| Run | Head | Result | What it showed |
|---|---|---|---|
| 48680718236 | b980eed | B4 job **failure** (main job then cancelled by the next push) | Access fixed: the worker loaded through the gateway and MiniLM ran. The UAT question selected nothing (top score 0.431), see 15.5 |
| 48682057716 | b69d699 | B4 job **failure** (main job cancelled) | Tutor fixed (greeting 1.000). Whisper on robotic espeak-ng Portuguese gave "a partir de" (CER 0.786), which failed my over-strict new accuracy assertion. Synthetic-speech accuracy is already measured by the B4 benchmark (pt ≈ 0.42), so the gateway test now requires a real, non-degenerate transcript and records the CER (`11a9987`) |
| 48683369892 | 11a9987 | B4 job **success**; CEFR job success; main job **failure** in the pre-existing step "Isolated candidate Babylon and ASR research" (10-minute step timeout) | `B4_HOSTED_WORKERS_PASS`: all three worker scripts 200 `text/javascript` through the gateway. Tutor selected `en-pt:greeting`. Whisper transcript "a partir de". Qwen3 reply "Olá! Tudo bem?" (10 tokens, 4.9 s). `B4_WORKER_GATEWAY_PASS` and `B4_HOSTED_TUTOR_UAT` passed in the main job: status "Draft curriculum evidence selected by local semantic inference.", answer "Olá — Hello · Source: en-pt:greeting", "wasm · model load 3395 ms · inference 520 ms", worker 200 `text/javascript`. Playwright browser checks passed and `HOSTED_SPONSOR_PASS`. The timed-out step is the MiniLM benchmark. On `main` (run 48674869732) it took about 6 of its 10 minutes, almost all of it 125 WebGPU cases on software-rendered SwiftShader (344 s of inference). It printed nothing before the timeout, so a per-backend progress line was added |

The final run on the documentation head is recorded on PR #16.

### 15.7 Hosted runtime testing compared with isolated model benchmarking

* **Isolated benchmarks** answer "does this model, at this pinned revision, produce acceptable output on this backend?" They control the server, the MIME type, model file hashing and network interception. That makes them reproducible, and it also means they skip the deployment layer entirely.
* **Hosted runtime tests** answer "can a learner, signed in to the deployed configuration, reach the model and get an answer?" They must run the real gateway (`staging-server.mjs` in Sponsor mode) with its authentication, allowlist, headers and real session. They must load workers by the same URL the page uses, and press the same buttons in the UI. They must use the real public hosts the browser will use. They also catch quality failures at the boundary between components, such as 15.5, which no single component test shows.
* Both are needed. Neither replaces the Sponsor's live retest on Render, because CI does not use Render's proxy, TLS edge, Edge on Windows, or the Sponsor's own network.

### 15.8 How ChatGPT should prevent and resolve similar deployment defects

Prevent:

1. Treat every deny-by-default gateway, CSP, Permissions-Policy or service-worker scope as part of the feature. When a change adds a file under `public/`, a `new Worker(…)`, `import()`, `fetch()` or a new route, search the gateway allowlist (`grep -n "Unavailable in restricted preview" scripts/staging-server.mjs`) in the same PR, and add a gateway test that requests it.
2. For every new browser capability, add one end-to-end test through the hosted configuration that performs the user's actual action (press the button, ask the question). Rendering the heading is not enough.
3. Never let a benchmark serve the asset under test from its own server as the *only* evidence. Pair it with a gateway-served run.
4. Keep failure messages diagnosable. Report the stage and status rather than "unavailable", so the next UAT report contains the cause.

Resolve:

1. Reproduce against the deployed commit locally, with the hosted mode and environment shape (placeholder database is fine for static assets), using `curl -u` and a real browser before changing code.
2. Confirm the rule in source that rejects the request, and search for the same defect elsewhere (here: all three workers, plus the earlier SVG precedent).
3. Make the narrowest change: exact paths, the existing auth, the existing methods, no wildcard. Write the negative tests at the same time.
4. Prove the regression test fails on the old code and passes on the new.
5. Push, read the failing job's own log (`gh api repos/{owner}/{repo}/actions/jobs/{id}/logs`), and fix the root cause. Here the second failure was a real product defect, and the third was my own test being too strict. Record each run ID.
6. State clearly what was not verified (15.9).

### 15.9 Not verified

* The live Render site (`https://onelingua-web.onrender.com`). It needs the Sponsor's credentials, which Claude did not use. Nothing is deployed until the Sponsor authorises it. After deployment, the Sponsor should repeat the UAT on Windows 11 and Edge for the tutor, speech recognition and open conversation. The page now shows a "Diagnostic [stage]" sentence if anything fails.
* Edge on Windows, physical devices, Firefox and WebKit: CI used Linux Chromium only.
* Speech recognition and dialogue through the gateway were tested at worker level with synthetic espeak-ng audio and typed text, not with a real microphone in the hosted UI.
* `tutorQuestionFocus()` covers English meaning-question forms only. Questions framed in other languages rely on whole-question similarity, as before. The 0.55 threshold remains uncalibrated.
* Independent validation: none. All §13 items remain outstanding.

## 16. PR #17: hybrid AI orchestration (Groq, Gemini)

Full detail: `docs/engineering/b4-hybrid-ai-orchestration.md` (architecture, routing deviations,
provider register, defect register, 20-language matrix, gate register), `b4-hybrid-ai-audits.md`
(15 self-audits) and `b4-hybrid-ai-uat.md` (live UAT steps). Raw live evidence: `docs/engineering/evidence/`.

How to work on it:
- Domain logic is in `packages/domain/src/b4-ai-*.ts` and `b4-language-id.ts`. Node runs these with
  `--experimental-strip-types`: no TypeScript parameter properties, `.ts` import extensions.
- Unit tests: `tests/b4-ai-orchestration.test.ts` (scripted transports, control logic only).
  Genuine provider evidence comes only from the CI job "B4 Hybrid AI Live Provider Validation"
  (`scripts/validate-b4-hybrid-live.mjs`, secrets `GROQ_API_KEY`, `GEMINI_API_KEY`). The cloud
  container cannot reach api.groq.com, so do not try live calls locally.
- Read evidence with `gh api repos/<owner>/<repo>/actions/jobs/<job_id>/logs` and grep
  `B4_HYBRID_EVIDENCE`, `B4_HYBRID_SUMMARY`, `B4_HOSTED_AI`, `B4_AI_AUDIT`, `rejected`.
- To change a qualification, edit `b4-ai-qualification.ts` with the run ID that proves it.
- Gemini free quotas are per model and small; they reset at midnight Pacific time. Run the live job
  sparingly. A 429 or 503 from Gemini is recorded as evidence, not hidden.
- New files under `apps/web/public` still need a gateway allowlist rule (see section 15 gotcha).
- Live job scopes: every push runs `smoke` (a short subset). A full 17-language qualification is a
  manual dispatch: `gh api -X POST repos/<owner>/<repo>/actions/workflows/b1-foundation.yml/dispatches
  -f ref=<branch> -f 'inputs[live_scope]=qualify' -f 'inputs[only]=live'`. Optional
  `inputs[tts_langs]=ar,pt` limits synthesis to listed languages so a run can finish after a quota
  refusal; `inputs[only]=browsers` runs only the cross-browser job.
- Cross-browser job "Cross-browser Validation (Firefox, WebKit)": runs the Playwright suites in
  Firefox and WebKit with a PulseAudio null sink and Mesa llvmpipe. The main job runs Chromium only
  (`--project=chromium`; the `=` matters). Firefox and WebKit cannot be downloaded in the cloud
  container, so they only run in CI. Browser-specific paths live in `tests/browser/capabilities.ts`
  and `tests/browser/fake-mic.ts`, and each one adds a test annotation.
- Igbo, Hausa and Yorùbá gaps are deferred by the Sponsor (architecture doc section 10a); the live
  qualify scope skips them and their register entries must not be changed without new evidence.
