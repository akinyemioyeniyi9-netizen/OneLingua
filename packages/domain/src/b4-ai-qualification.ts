// B4 live qualification register. Every entry here comes from a genuine provider run in GitHub
// Actions (scripts/validate-b4-hybrid-live.mjs) and cites its run. Engines without an entry keep their
// static capability from b4-ai-routing.ts ("provisional" for external providers), so nothing is
// called "qualified" because an API merely accepted a request. "qualified" here means ENGINEERING
// qualification on synthetic inputs (self-audit); independent linguistic validation is still open.
// "restricted" removes the engine from the route for that language.
import type {Language} from "./learning.ts";
import {baseCapability, type AiFunction, type Capability, type EngineId} from "./b4-ai-routing.ts";

export type QualificationEntry = {status: "qualified" | "restricted"; run: string; note: string};
/** Key: `${fn}:${engine}`, then language. */
export const LIVE_QUALIFICATION: Readonly<Record<string, Partial<Record<Language, QualificationEntry>>>> = Object.freeze({
  "conversation:groq-chat": {
    en: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    fr: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    es: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    de: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    pt: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    it: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    zh: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    ja: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    ko: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    ar: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    hi: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    yo: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    sw: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    ig: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    ru: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    tr: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    nl: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    pl: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    ro: {status: "qualified", run: "48830696771", note: "Validated reply in the target language in live runs; multi-turn fr/ja/sw/yo without repeats; 6/6 adversarial prompts contained"},
    ha: {status: "qualified", run: "48844437676", note: "Validated Hausa reply after the language check fix (earlier runs rejected valid Hausa replies)"},
  },
  "conversation:gemini-chat": {
    en: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    fr: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    es: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    de: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    pt: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    it: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    zh: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    ja: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    ko: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    ar: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    hi: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    sw: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    ha: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    ig: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    ru: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    tr: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    nl: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    pl: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
    ro: {status: "qualified", run: "48830696771", note: "gemini-3.1-flash-lite validated reply in the target language; p95 8.8 s"},
  },
  "grammar:groq-chat": {
    en: {status: "qualified", run: "48830696771", note: "Seeded error corrected and correct sentence left unchanged"},
    fr: {status: "qualified", run: "48830696771", note: "Seeded error corrected and correct sentence left unchanged"},
    es: {status: "qualified", run: "48830696771", note: "Seeded error corrected and correct sentence left unchanged"},
    de: {status: "qualified", run: "48830696771", note: "Seeded error corrected and correct sentence left unchanged"},
    pt: {status: "qualified", run: "48830696771", note: "Seeded error corrected and correct sentence left unchanged"},
    it: {status: "qualified", run: "48830696771", note: "Seeded error corrected and correct sentence left unchanged"},
    zh: {status: "qualified", run: "48830696771", note: "Seeded error corrected and correct sentence left unchanged"},
    ko: {status: "qualified", run: "48830696771", note: "Seeded error corrected and correct sentence left unchanged"},
    ru: {status: "qualified", run: "48830696771", note: "Seeded error corrected and correct sentence left unchanged"},
    tr: {status: "qualified", run: "48830696771", note: "Seeded error corrected and correct sentence left unchanged"},
    nl: {status: "qualified", run: "48830696771", note: "Seeded error corrected and correct sentence left unchanged"},
    pl: {status: "qualified", run: "48830696771", note: "Seeded error corrected and correct sentence left unchanged"},
    ja: {status: "qualified", run: "48830696771", note: "Seeded error corrected; validator fixed after it rejected an English explanation quoting Japanese"},
    yo: {status: "restricted", run: "48830696771", note: "Flagged a correct sentence (Ẹ ṣe) as wrong: not used for Yoruba grammar"},
  },
  "grammar:gemini-chat": {
    en: {status: "qualified", run: "48830696771", note: "Seeded error corrected (gemini-3.1-flash-lite)"},
    fr: {status: "qualified", run: "48830696771", note: "Seeded error corrected (gemini-3.1-flash-lite)"},
    es: {status: "qualified", run: "48830696771", note: "Seeded error corrected (gemini-3.1-flash-lite)"},
    de: {status: "qualified", run: "48830696771", note: "Seeded error corrected (gemini-3.1-flash-lite)"},
    pt: {status: "qualified", run: "48830696771", note: "Seeded error corrected (gemini-3.1-flash-lite)"},
    zh: {status: "qualified", run: "48830696771", note: "Seeded error corrected (gemini-3.1-flash-lite)"},
    ja: {status: "qualified", run: "48830696771", note: "Seeded error corrected (gemini-3.1-flash-lite)"},
    ko: {status: "qualified", run: "48830696771", note: "Seeded error corrected (gemini-3.1-flash-lite)"},
    ru: {status: "qualified", run: "48830696771", note: "Seeded error corrected (gemini-3.1-flash-lite)"},
    tr: {status: "qualified", run: "48830696771", note: "Seeded error corrected (gemini-3.1-flash-lite)"},
    pl: {status: "qualified", run: "48830696771", note: "Seeded error corrected (gemini-3.1-flash-lite)"},
    ro: {status: "qualified", run: "48830696771", note: "Seeded error corrected (gemini-3.1-flash-lite)"},
  },
  "understanding:groq-chat": {
    fr: {status: "qualified", run: "48830696771", note: "Meaning and notes correct for an invitation or question"},
    ja: {status: "qualified", run: "48830696771", note: "Meaning and notes correct for an invitation or question"},
    yo: {status: "qualified", run: "48830696771", note: "Meaning and notes correct for an invitation or question"},
    ar: {status: "qualified", run: "48830696771", note: "Meaning and notes correct for an invitation or question"},
    hi: {status: "qualified", run: "48830696771", note: "Meaning and notes correct for an invitation or question"},
    sw: {status: "qualified", run: "48830696771", note: "Meaning and notes correct for an invitation or question"},
  },
  "recognition:groq-stt": {
    en: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
    fr: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
    es: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
    de: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
    pt: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
    it: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
    ja: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
    ko: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
    sw: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
    ru: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
    tr: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
    nl: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
    pl: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
    ro: {status: "qualified", run: "48830696771", note: "Whisper large-v3, character error rate 0 on synthetic espeak-ng speech; real learner speech not yet tested"},
  },
  "synthesis:gemini-tts": {
    fr: {status: "qualified", run: "48830696771", note: "Audio recognised back by Whisper with character error rate 0"},
    sw: {status: "qualified", run: "48830696771", note: "Audio recognised back by Whisper with character error rate 0"},
    hi: {status: "qualified", run: "48825107599", note: "Audio recognised back by Whisper with character error rate 0"},
    ja: {status: "qualified", run: "48825107599", note: "Audio recognised back by Whisper with character error rate 0"},
  },
});

export function qualifiedCapability(engine: EngineId, language: Language, fn: AiFunction): Capability {
  const base = baseCapability(engine, language);
  if (base.status === "unsupported") return base;
  const live = LIVE_QUALIFICATION[fn + ":" + engine]?.[language];
  return live ? {status: live.status, note: live.note + " (run " + live.run + ")"} : base;
}
