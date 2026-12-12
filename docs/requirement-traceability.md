# ONE-002 requirement traceability — B1 baseline

Source ONE-002 revision 1.2. Exactly 69 requirement IDs. Primary bundle allocation is a working interpretation of ONE-006; no release requirement is marked passed by the synthetic fixture. B = baseline candidate, C = conditional. B8 reconciles every release disposition.

| ID | Requirement | Class | Primary bundle | B1 evidence / restriction | Release status |
|---|---|---|---|---|---|
| PLT-001 | Responsive website | B | B2 | Responsive Chromium fixture and width check; not complete website. | NOT TESTED |
| PLT-002 | Account lifecycle | B | B2 | Synthetic fixture identity only; no real account lifecycle. | NOT TESTED |
| PLT-003 | Role separation | B | B1/B2 | Fixture ownership boundary and RLS integration test; no production roles. | NOT TESTED |
| PLT-004 | Free learning access | B | B1–B8 | No paid dependencies or payment UX configured; operating acceptance open. | NOT TESTED |
| PLT-005 | Session recovery | B | B2 | Signed fixture cookie and persistence across reload; production sessions unvalidated. | NOT TESTED |
| PLT-006 | Guest experience | C | B2 | Outside B1 fixture; no release evidence. | NOT TESTED |
| LOC-001 | Detect preferred device language | B | B2 | Pure locale matching test and browser override. | NOT TESTED |
| LOC-002 | Independent language settings | B | B2 | Interface override only; independent course settings deferred. | NOT TESTED |
| LOC-003 | Language-pair catalogue | B | B2 | Outside B1 fixture; no release evidence. | NOT TESTED |
| LOC-004 | Localisation quality | B | B2 | English/French fixture subset only; no full localisation review. | NOT TESTED |
| ONB-001 | Learning goals and pace | B | B2 | Outside B1 fixture; no release evidence. | NOT TESTED |
| ONB-002 | Starting level and placement | B | B2 | Outside B1 fixture; no release evidence. | NOT TESTED |
| ONB-003 | Multiple languages | B | B2 | Outside B1 fixture; no release evidence. | NOT TESTED |
| ONB-004 | Welcome and onboarding completion | B | B2 | Outside B1 fixture; no release evidence. | NOT TESTED |
| LRN-001 | Structured course | B | B3 | Outside B1 fixture; no release evidence. | NOT TESTED |
| LRN-002 | Lesson teaching sequence | B | B3 | Outside B1 fixture; no release evidence. | NOT TESTED |
| LRN-003 | Vocabulary and grammar | B | B3 | Outside B1 fixture; no release evidence. | NOT TESTED |
| LRN-004 | Reading | B | B3 | Outside B1 fixture; no release evidence. | NOT TESTED |
| LRN-005 | Listening | B | B3 | Outside B1 fixture; no release evidence. | NOT TESTED |
| LRN-006 | Writing | B | B3 | Outside B1 fixture; no release evidence. | NOT TESTED |
| LRN-007 | Speaking practice | B | B3 | Outside B1 fixture; no release evidence. | NOT TESTED |
| LRN-008 | Script and handwriting | C | B3 | Outside B1 fixture; no release evidence. | NOT TESTED |
| LRN-009 | Feedback and retries | B | B3 | Deterministic synthetic token scoring only. | NOT TESTED |
| LRN-010 | Revision and vocabulary collection | B | B3 | Outside B1 fixture; no release evidence. | NOT TESTED |
| LRN-011 | Specialist and cultural pathways | C | B3 | Outside B1 fixture; no release evidence. | NOT TESTED |
| LRN-012 | Lesson completion and resume | B | B3 | Outside B1 fixture; no release evidence. | NOT TESTED |
| SPK-001 | Conversation setup | C | B4 | Open conversation topic/level setup and guided curriculum dialogue; restricted research. See docs/b4-speech-and-dialogue.md. PR #17: consent-gated Groq/Gemini routes with on-device fallback, see docs/engineering/b4-hybrid-ai-orchestration.md. | IMPLEMENTED, NOT RELEASE-VALIDATED |
| SPK-002 | Natural voice and text interaction | C | B4 | Text and push-to-talk voice turns (Whisper → Qwen3 → device voice); restricted research. See docs/b4-speech-and-dialogue.md. PR #17: consent-gated Groq/Gemini routes with on-device fallback, see docs/engineering/b4-hybrid-ai-orchestration.md. | IMPLEMENTED, NOT RELEASE-VALIDATED |
| SPK-003 | Correction and explanations | C | B4 | Rule, reference and bounded model corrections with explanations; restricted research. See docs/b4-speech-and-dialogue.md. PR #17: consent-gated Groq/Gemini routes with on-device fallback, see docs/engineering/b4-hybrid-ai-orchestration.md. | IMPLEMENTED, NOT RELEASE-VALIDATED |
| SPK-004 | Conversation transcript and history | C | B4 | Session transcript with per-turn feedback and deletion; not persisted. See docs/b4-speech-and-dialogue.md. | IMPLEMENTED, NOT RELEASE-VALIDATED |
| PRN-001 | Pronunciation model and comparison | B | B4 | ASR intelligibility alignment against curriculum phrase; not a pronunciation grade. See docs/b4-speech-and-dialogue.md. PR #17: consent-gated Groq/Gemini routes with on-device fallback, see docs/engineering/b4-hybrid-ai-orchestration.md. | IMPLEMENTED, NOT RELEASE-VALIDATED |
| PRN-002 | Sound-level feedback | C | B4 | Word/character-level match, diacritic, substitution, omission feedback; phoneme-level feedback open. See docs/b4-speech-and-dialogue.md. PR #17: consent-gated Groq/Gemini routes with on-device fallback, see docs/engineering/b4-hybrid-ai-orchestration.md. | IMPLEMENTED, NOT RELEASE-VALIDATED |
| PRN-003 | Articulation and prosody | C | B4 | Prosody profile/comparison and spectrogram/vowel chart. See docs/b4-speech-and-dialogue.md. PR #17: consent-gated Groq/Gemini routes with on-device fallback, see docs/engineering/b4-hybrid-ai-orchestration.md. | IMPLEMENTED, NOT RELEASE-VALIDATED |
| SPK-005 | AI boundaries and resource limits | C | B4 | Input/token/turn/recording caps, timeouts, consent, output boundary, adversarial CI cases. See docs/b4-speech-and-dialogue.md. | IMPLEMENTED, NOT RELEASE-VALIDATED |
| IMM-001 | Scenario catalogue | B | B5 | Outside B1 fixture; no release evidence. | NOT TESTED |
| IMM-002 | Interactive 3D environments | C | B5 | Outside B1 fixture; no release evidence. | NOT TESTED |
| IMM-003 | Dynamic characters | C | B5 | Outside B1 fixture; no release evidence. | NOT TESTED |
| IMM-004 | Scenario variation and transfer | C | B5 | Outside B1 fixture; no release evidence. | NOT TESTED |
| EXP-001 | Multimedia discovery | C | B5 | Outside B1 fixture; no release evidence. | NOT TESTED |
| EXP-002 | Interactive transcripts and vocabulary | C | B5 | Outside B1 fixture; no release evidence. | NOT TESTED |
| TRN-001 | Text translation | C | B6 | Outside B1 fixture; no release evidence. | NOT TESTED |
| TRN-002 | Speech and conversation translation | C | B6 | Outside B1 fixture; no release evidence. | NOT TESTED |
| TRN-003 | Camera translation | C | B6 | Outside B1 fixture; no release evidence. | NOT TESTED |
| TRN-004 | Document translation | C | B6 | Outside B1 fixture; no release evidence. | NOT TESTED |
| TRN-005 | Learn from translation | C | B6 | Outside B1 fixture; no release evidence. | NOT TESTED |
| CON-001 | Eligibility and discoverability | C | B6 | Outside B1 fixture; no release evidence. | NOT TESTED |
| CON-002 | Language exchange | C | B6 | Outside B1 fixture; no release evidence. | NOT TESTED |
| CON-003 | Groups and conversation rooms | C | B6 | Outside B1 fixture; no release evidence. | NOT TESTED |
| CON-004 | Reporting and abuse response | C | B6 | Outside B1 fixture; no release evidence. | NOT TESTED |
| CON-005 | Community disablement | B | B6 | No community endpoints or UI; production feature gate pending. | NOT TESTED |
| ASM-001 | Formative assessment | B | B7 | Synthetic token scoring only; no educational assessment validation. | NOT TESTED |
| ASM-002 | Proficiency assessment | C | B7 | Outside B1 fixture; no release evidence. | NOT TESTED |
| ASM-003 | Skill dashboard | B | B7 | Outside B1 fixture; no release evidence. | NOT TESTED |
| ASM-004 | Adaptive recommendations | C | B7 | Outside B1 fixture; no release evidence. | NOT TESTED |
| CHL-001 | Optional achievements | B | B7 | Outside B1 fixture; no release evidence. | NOT TESTED |
| CHL-002 | Competitions and leaderboards | C | B7 | Outside B1 fixture; no release evidence. | NOT TESTED |
| SYN-001 | Cross-device progress | B | B3 | Same fixture session reload persists; no cross-device evidence. | NOT TESTED |
| SYN-002 | Offline course access | B | B3 | IndexedDB round-trip only; course download and offline access not validated. | NOT TESTED |
| SYN-003 | Conflict resolution | B | B3 | Duplicate/conflicting ID and database isolation tests; not full sync. | NOT TESTED |
| SYN-004 | Content updates | B | B3 | Outside B1 fixture; no release evidence. | NOT TESTED |
| SYN-005 | Supplementary standalone downloadable PDF educational resources | B | B3/B8 | Restricted starter guides/workbooks/keys, French foundations categories and A2 contextual reading/keys; public distribution disabled. Prior restricted sample CI and visual checks PASS; expanded exact-head tests pending. Full resource catalogue, qualified review, actual visual/script accessibility and print evidence, rights and release integration pending. | NOT TESTED |
| SET-001 | User-controlled settings | B | B2 | Local fixture locale override only. | NOT TESTED |
| SET-002 | Reminders | B | B7 | Outside B1 fixture; no release evidence. | NOT TESTED |
| ADM-001 | Content authoring and lifecycle | B | B1–B8 | Outside B1 fixture; no release evidence. | NOT TESTED |
| ADM-002 | Content metadata and licensing | B | B1–B8 | Outside B1 fixture; no release evidence. | NOT TESTED |
| ADM-003 | Quality reporting | B | B1–B8 | Outside B1 fixture; no release evidence. | NOT TESTED |
| ADM-004 | Feature gates | B | B1–B8 | Default closed fixture mode and no advanced endpoints; production admin gates pending. | NOT TESTED |
| ADM-005 | Operational telemetry | B | B1–B8 | Outside B1 fixture; no release evidence. | NOT TESTED |
| ADM-006 | Data rights and support | B | B1–B8 | Outside B1 fixture; no release evidence. | NOT TESTED |
| ADM-007 | Abuse, security and incident controls | B | B1–B8 | Fixture input/session/RLS security tests; full controls pending. | NOT TESTED |
