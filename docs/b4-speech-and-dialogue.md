# B4 speech, dialogue and pronunciation research

Status: implemented as restricted, consent-gated research in the Speak workspace (`/speak`, all 380 directed pairs) and the local fixture harness `/engineering/b4-speech?instruction=en&target=fr`. Not released, not independently validated, no proficiency credit. All processing runs in the learner's browser; there is no server inference, no paid API and no account with any model provider (COST-01: £0).

> PR #17 update: with the learner's consent, conversation, grammar, understanding, tutoring, speech
> recognition, speech synthesis and pronunciation feedback now go first to Groq or Google Gemini through
> the server, and the on-device components below become the fallback. See
> `docs/engineering/b4-hybrid-ai-orchestration.md`. Without consent everything below works as before.

## Components

| Capability | Implementation | Files |
|---|---|---|
| Open multilingual dialogue | Qwen3-0.6B (ONNX 8-bit, WASM; 4-bit-weights-with-fp16 WebGPU path untested in CI) in a module worker; bounded prompt, role separation, 6-turn history, 72 new tokens, thinking disabled; output boundary strips reasoning/markup/links/bidi controls, withholds leaks and replies not in the target script | `apps/web/public/b4/dialogue-worker.mjs`, `packages/domain/src/b4-conversation.ts`, `apps/web/components/b4-speech.tsx` |
| Contextual grammar feedback | (1) deterministic high-precision rules for en, fr, es, pt, it, de, nl plus repeated-word check; (2) curriculum reference comparison per guided turn (diacritics); (3) optional model correction that sees the partner's previous line, shown only as a bounded word-level edit, labelled unverified | `packages/domain/src/b4-grammar.ts`, `apps/web/components/b4-dialogue.tsx` |
| Speech recognition | Whisper base multilingual (q8, WASM) in a module worker; 19 of 20 languages (no Igbo); 20 s cap; decoding bounded by audio length with repeated-trigram blocking, and repetitive (hallucinated) transcripts are flagged invalid | `apps/web/public/b4/speech-worker.mjs` |
| Speech synthesis | Browser `speechSynthesis` with voices installed on the device. Only same-language voices; local (on-device) voices only by default because remote voices send text off-device; disabled with an explanation when none exists | `selectVoice` in `b4-conversation.ts` |
| Integrated voice conversation | Push-to-talk → Whisper → Qwen3 → device voice; state machine with 15 s recording limit, 20-turn cap, interruption (cancels speech and generation), timeouts and permission-denied handling | `voiceReducer`, `VoiceConversation` |
| Pronunciation analysis | ASR intelligibility: Levenshtein alignment of the recognised text to the target phrase (word level; character level for zh/ja), distinguishing match, diacritic-only, substitution, omission and insertion | `alignTranscript` in `b4-speech-analysis.ts` |
| Prosody analysis | YIN F0 with autocorrelation voicing check, speech activity, pitch range, final rise/fall, pauses ≥ 200 ms, syllable-like nucleus rate; comparison with a learner-supplied reference recording (shape correlation, DTW deviation, ending, pace, pauses) | `prosodyProfile`, `compareProsody` |
| Articulation visualisation | Spectrogram (FFT) and F1/F2 vowel chart from LPC (11 kHz, order 12, Durand–Kerner roots) with landmark vowels and a text alternative | `formantTrack`, `spectrogram`, `SpeechStudio` |

Reference recordings for prosody come from the learner (a teacher or native speaker recorded or loaded locally). Device voices cannot be captured, and no synthetic reference is presented as a native model.

## Privacy and security

* Models and runtime download only after explicit, separate consent; workers terminate on deletion, unmount, failure and timeout.
* Audio, transcripts and conversation exist only in page memory; "Delete" clears them and stops microphone tracks. Nothing is uploaded or persisted.
* `Permissions-Policy` now allows `microphone=(self)` on learner routes (the learner shell is client-routed, so the entry document must allow it). Third-party frames remain blocked; camera and geolocation remain denied.
* Learner text is treated as untrusted data in prompts; model output is never executed or rendered as HTML.

## Per-language matrix (generated from `SPEECH_MATRIX`)

| Code | Language | Recognition | CI test speech | Grammar rules | Resource | Limitations |
|---|---|---|---|---|---|---|
| en | English | Whisper base | espeak-ng | Yes | high | General limits only. |
| fr | French | Whisper base | espeak-ng | Yes | high | General limits only. |
| es | Spanish | Whisper base | espeak-ng | Yes | high | General limits only. |
| de | German | Whisper base | espeak-ng | Yes | high | General limits only. |
| pt | Portuguese | Whisper base | espeak-ng | Yes | high | General limits only. |
| it | Italian | Whisper base | espeak-ng | Yes | high | General limits only. |
| zh | Chinese (Mandarin) | Whisper base | espeak-ng | No | high | No deterministic grammar rules yet; only reference-orthography and unverified model suggestions are available. Recognition may return traditional or simplified characters inconsistently; tone accuracy is not assessed. Lexical tone is not analysed separately from overall pitch contour. |
| ja | Japanese | Whisper base | espeak-ng | No | high | No deterministic grammar rules yet; only reference-orthography and unverified model suggestions are available. |
| ko | Korean | Whisper base | espeak-ng | No | medium | No deterministic grammar rules yet; only reference-orthography and unverified model suggestions are available. |
| ar | Arabic | Whisper base | espeak-ng | No | medium | No deterministic grammar rules yet; only reference-orthography and unverified model suggestions are available. Recognition output is usually unvocalised; short-vowel diacritics are not compared. |
| hi | Hindi | Whisper base | espeak-ng | No | medium | No deterministic grammar rules yet; only reference-orthography and unverified model suggestions are available. |
| yo | Yoruba | Whisper base | none | No | low | Low-resource language: recognition and model replies are expected to be markedly less accurate; tone and diacritic marks are frequently omitted by recognition. No licence-compatible synthetic test voice is installed in CI (espeak-ng lacks this language), so recognition has not been measured here. Device speech voices for this language are rare; reference playback is disabled when no matching voice exists. No deterministic grammar rules yet; only reference-orthography and unverified model suggestions are available. Lexical tone is not analysed separately from overall pitch contour. |
| sw | Swahili | Whisper base | espeak-ng | No | low | Low-resource language: recognition and model replies are expected to be markedly less accurate; tone and diacritic marks are frequently omitted by recognition. Device speech voices for this language are rare; reference playback is disabled when no matching voice exists. No deterministic grammar rules yet; only reference-orthography and unverified model suggestions are available. |
| ha | Hausa | Whisper base | none | No | low | Low-resource language: recognition and model replies are expected to be markedly less accurate; tone and diacritic marks are frequently omitted by recognition. No licence-compatible synthetic test voice is installed in CI (espeak-ng lacks this language), so recognition has not been measured here. Device speech voices for this language are rare; reference playback is disabled when no matching voice exists. No deterministic grammar rules yet; only reference-orthography and unverified model suggestions are available. Lexical tone is not analysed separately from overall pitch contour. |
| ig | Igbo | Unavailable | none | No | low | Speech recognition unavailable: Igbo is not among Whisper's trained languages, so no transcript, pronunciation comparison or voice turn is offered. Low-resource language: recognition and model replies are expected to be markedly less accurate; tone and diacritic marks are frequently omitted by recognition. No licence-compatible synthetic test voice is installed in CI (espeak-ng lacks this language), so recognition has not been measured here. Device speech voices for this language are rare; reference playback is disabled when no matching voice exists. No deterministic grammar rules yet; only reference-orthography and unverified model suggestions are available. Lexical tone is not analysed separately from overall pitch contour. |
| ru | Russian | Whisper base | espeak-ng | No | high | No deterministic grammar rules yet; only reference-orthography and unverified model suggestions are available. |
| tr | Turkish | Whisper base | espeak-ng | No | medium | No deterministic grammar rules yet; only reference-orthography and unverified model suggestions are available. |
| nl | Dutch | Whisper base | espeak-ng | Yes | high | General limits only. |
| pl | Polish | Whisper base | espeak-ng | No | high | No deterministic grammar rules yet; only reference-orthography and unverified model suggestions are available. |
| ro | Romanian | Whisper base | espeak-ng | No | medium | No deterministic grammar rules yet; only reference-orthography and unverified model suggestions are available. |

General limits for every language: small models; ASR accuracy depends on microphone, noise and accent; accent fairness not measured; prosody and formant measurements are acoustic and speaker-dependent (formant landmarks are adult averages); LPC F1 estimates are biased towards nearby harmonics for high-pitched voices; device voice availability varies by operating system and browser.

## Evidence

Measured results, commands, run IDs and SHAs are in `docs/engineering/claude-knowledge-transfer-b4.md`. Model licences: `scripts/qualify-b4-models.mjs` (CI output `b1-evidence/b4-model-licences.json`).
