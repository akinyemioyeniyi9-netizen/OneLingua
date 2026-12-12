// B4 intelligent hybrid AI orchestration: engines, default routes, per-language capability,
// free-tier quota protection, circuit breaking and route selection. Pure and deterministic so
// that every routing decision can be unit tested. Learners never choose providers or models;
// the server selects primary and fallback engines from this policy.
import {LANGUAGES, type Language} from "./learning.ts";
import {GRAMMAR_RULE_LANGUAGES} from "./b4-conversation.ts";

export const AI_FUNCTIONS = ["conversation", "understanding", "grammar", "tutor", "recognition", "synthesis", "voice", "pronunciation", "prosody", "articulation"] as const;
export type AiFunction = typeof AI_FUNCTIONS[number];
export type Provider = "groq" | "gemini" | "local";
export type EngineId =
  | "groq-chat" | "gemini-chat" | "groq-stt" | "gemini-audio" | "gemini-tts" | "groq-tts"
  | "local-qwen3" | "local-rules" | "local-minilm" | "local-curriculum" | "local-whisper" | "local-device-voice" | "local-acoustic";

export type Engine = {
  id: EngineId; provider: Provider; label: string;
  /** What learner data leaves the device or server when this engine runs. */
  sends: "none" | "text" | "audio";
  /** Model identifiers an administrator may select. The first is the default. Only free-tier models are listed. */
  models: readonly string[];
};
// Model identifiers verified against provider documentation on 2026-12-11 (see the provider and
// model qualification register). Live availability is re-checked by the hosted validation job.
export const ENGINES: Readonly<Record<EngineId, Engine>> = Object.freeze({
  "groq-chat": {id: "groq-chat", provider: "groq", label: "Groq chat", sends: "text", models: ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"]},
  "gemini-chat": {id: "gemini-chat", provider: "gemini", label: "Gemini chat", sends: "text", models: ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-3-flash-preview", "gemini-2.5-flash"]},
  "groq-stt": {id: "groq-stt", provider: "groq", label: "Groq Whisper", sends: "audio", models: ["whisper-large-v3", "whisper-large-v3-turbo"]},
  "gemini-audio": {id: "gemini-audio", provider: "gemini", label: "Gemini audio understanding", sends: "audio", models: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.5-flash", "gemini-2.5-flash"]},
  "gemini-tts": {id: "gemini-tts", provider: "gemini", label: "Gemini speech synthesis", sends: "text", models: ["gemini-3.1-flash-tts-preview", "gemini-3.8-flash-tts", "gemini-2.5-flash-preview-tts"]},
  "groq-tts": {id: "groq-tts", provider: "groq", label: "Groq Orpheus speech synthesis", sends: "text", models: ["canopylabs/orpheus-v1-english", "canopylabs/orpheus-arabic-saudi"]},
  "local-qwen3": {id: "local-qwen3", provider: "local", label: "On-device Qwen3 0.6B", sends: "none", models: ["onnx-community/Qwen3-0.6B-ONNX@da14531"]},
  "local-rules": {id: "local-rules", provider: "local", label: "Deterministic grammar engine", sends: "none", models: ["b4-grammar"]},
  "local-minilm": {id: "local-minilm", provider: "local", label: "On-device MiniLM retrieval", sends: "none", models: ["Xenova/paraphrase-multilingual-MiniLM-L12-v2"]},
  "local-curriculum": {id: "local-curriculum", provider: "local", label: "Curriculum retrieval", sends: "none", models: ["curriculum-lexical"]},
  "local-whisper": {id: "local-whisper", provider: "local", label: "On-device Whisper base", sends: "none", models: ["Xenova/whisper-base@64da572"]},
  "local-device-voice": {id: "local-device-voice", provider: "local", label: "Device voices", sends: "none", models: ["speechSynthesis"]},
  "local-acoustic": {id: "local-acoustic", provider: "local", label: "Local acoustic engine", sends: "none", models: ["b4-speech-analysis"]},
});

/** Default routes in priority order. Deviations from the mandate's initial table are justified in
 * docs/engineering/b4-hybrid-ai-orchestration.md §4 with live evidence (CI run 48825107599):
 * Gemini's free tier allowed about 20 requests per model per day and gemini-3.5-flash timed out at
 * 12 s on several languages, while Groq answered every grammar and understanding probe in under
 * a second, so Groq is primary for grammar, understanding and the tutor's provider step. Groq TTS
 * is limited to English and Arabic; voice conversation is composed from the other routes. */
export const DEFAULT_ROUTES: Readonly<Record<AiFunction, readonly EngineId[]>> = Object.freeze({
  conversation: ["groq-chat", "gemini-chat", "local-qwen3"],
  understanding: ["groq-chat", "gemini-chat", "local-qwen3"],
  grammar: ["groq-chat", "gemini-chat", "local-rules"],
  tutor: ["local-minilm", "groq-chat", "gemini-chat", "local-curriculum"],
  recognition: ["groq-stt", "gemini-audio", "local-whisper"],
  synthesis: ["gemini-tts", "groq-tts", "local-device-voice"],
  voice: ["groq-stt", "groq-chat", "gemini-tts", "gemini-audio", "gemini-chat", "local-whisper", "local-qwen3", "local-device-voice"],
  pronunciation: ["gemini-audio", "groq-stt", "local-acoustic"],
  prosody: ["local-acoustic", "gemini-audio"],
  articulation: ["local-acoustic"],
});

// ---------- Per-language capability ----------
export type CapabilityStatus = "qualified" | "provisional" | "restricted" | "unsupported";
export type Capability = {status: CapabilityStatus; note: string};

const WHISPER_LANGS: readonly Language[] = ["en","fr","es","de","pt","it","zh","ja","ko","ar","hi","yo","sw","ha","ru","tr","nl","pl","ro"];
// Gemini 3.8 TTS documentation (2026-11) lists all approved languages except Yoruba.
const GEMINI_TTS_LANGS: readonly Language[] = LANGUAGES.filter(l => l !== "yo");

/** Static capability before live evidence: what each engine can technically attempt. Live
 * qualification (b4-ai-qualification.ts) upgrades "provisional" to "qualified" or "restricted". */
export function baseCapability(engine: EngineId, language: Language): Capability {
  switch (engine) {
    case "groq-stt": case "local-whisper":
      return WHISPER_LANGS.includes(language) ? {status: "provisional", note: "Whisper language"} : {status: "unsupported", note: "Igbo is not a Whisper training language"};
    case "groq-tts":
      return language === "en" || language === "ar" ? {status: "provisional", note: "Orpheus " + (language === "en" ? "English" : "Arabic (Saudi)")} : {status: "unsupported", note: "Groq TTS offers English and Arabic only"};
    case "gemini-tts":
      return GEMINI_TTS_LANGS.includes(language) ? {status: "provisional", note: "Listed by Gemini TTS"} : {status: "unsupported", note: "Yoruba is not listed by Gemini TTS"};
    case "local-rules":
      return GRAMMAR_RULE_LANGUAGES.includes(language) ? {status: "qualified", note: "High-precision rules (B4, CI-tested)"} : {status: "restricted", note: "No deterministic rules; reference orthography only"};
    case "local-device-voice":
      return {status: "restricted", note: "Depends on voices installed on the learner's device"};
    case "local-acoustic": case "local-curriculum":
      return {status: "qualified", note: "Language-independent local processing (B4, CI-tested)"};
    case "local-minilm":
      return {status: "qualified", note: "B4 MiniLM 250/250 benchmark cases"};
    case "local-qwen3":
      return ["sw","ha","ig"].includes(language) ? {status: "restricted", note: "Replies withheld: model answered in English (CI 48667792832)"} : {status: "restricted", note: "Small model; weak quality (B4-DEF-003)"};
    default:
      return {status: "provisional", note: "Awaiting live qualification"};
  }
}

// ---------- Configuration ----------
export type RoutingConfig = {
  /** Providers switched off by an administrator. */
  disabledProviders: Provider[];
  /** Route overrides by function, and optionally by function and language ("conversation:yo"). */
  routes: Partial<Record<string, EngineId[]>>;
  /** Model selection per engine (must be one of ENGINES[id].models). */
  models: Partial<Record<EngineId, string>>;
  /** When true, "provisional" engines may be used (labelled unqualified). Never "unsupported". */
  evaluationMode: boolean;
  /** Gemini Unpaid Services may not be offered to UK/EEA/Swiss users. Gemini is used only when the
   * deployment is the restricted Sponsor evaluation preview, or an administrator confirms that the
   * account is covered by terms that permit it. */
  geminiPermitted: boolean;
};
export const DEFAULT_CONFIG: Readonly<RoutingConfig> = Object.freeze({disabledProviders: [], routes: {}, models: {}, evaluationMode: true, geminiPermitted: false});

export function validateConfig(input: unknown): RoutingConfig | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const c = input as Record<string, unknown>;
  const keys = Object.keys(c).sort().join(",");
  if (keys !== "disabledProviders,evaluationMode,geminiPermitted,models,routes") return null;
  if (!Array.isArray(c.disabledProviders) || !c.disabledProviders.every(p => p === "groq" || p === "gemini")) return null;
  if (typeof c.evaluationMode !== "boolean" || typeof c.geminiPermitted !== "boolean") return null;
  if (!c.models || typeof c.models !== "object" || Array.isArray(c.models)) return null;
  for (const [id, model] of Object.entries(c.models)) if (!(id in ENGINES) || typeof model !== "string" || !ENGINES[id as EngineId].models.includes(model)) return null;
  if (!c.routes || typeof c.routes !== "object" || Array.isArray(c.routes)) return null;
  if (Object.keys(c.routes).length > 300) return null;
  for (const [key, chain] of Object.entries(c.routes)) {
    const [fn, lang, extra] = key.split(":");
    if (extra !== undefined || !AI_FUNCTIONS.includes(fn as AiFunction) || (lang !== undefined && !LANGUAGES.includes(lang as Language))) return null;
    if (!Array.isArray(chain) || chain.length < 1 || chain.length > 8 || new Set(chain).size !== chain.length) return null;
    // A route may reorder or drop engines of its function's default chain, never introduce others,
    // and must keep at least one local engine so a fallback always exists.
    const allowed = DEFAULT_ROUTES[fn as AiFunction];
    if (!chain.every(e => allowed.includes(e as EngineId))) return null;
    if (!chain.some(e => ENGINES[e as EngineId].provider === "local")) return null;
  }
  return {disabledProviders: [...c.disabledProviders] as Provider[], routes: c.routes as RoutingConfig["routes"], models: c.models as RoutingConfig["models"], evaluationMode: c.evaluationMode, geminiPermitted: c.geminiPermitted};
}

export function routeFor(fn: AiFunction, language: Language, config: RoutingConfig): readonly EngineId[] {
  return config.routes[fn + ":" + language] ?? config.routes[fn] ?? DEFAULT_ROUTES[fn];
}
export function modelFor(engine: EngineId, config: RoutingConfig): string {
  return config.models[engine] ?? ENGINES[engine].models[0];
}

// ---------- Selection ----------
/** Version of the external-processing consent wording shown to learners. */
export const CONSENT_VERSION = "b4-external-ai-v1";
export type Consent = {text: boolean; audio: boolean};
export type SkipReason = "no-consent" | "no-credential" | "disabled" | "unsupported-language" | "unqualified" | "quota" | "circuit-open" | "provider-terms";
export type SelectionContext = {
  config: RoutingConfig; consent: Consent;
  credentials: Record<"groq" | "gemini", boolean>;
  capability: (engine: EngineId, language: Language, fn: AiFunction) => Capability;
  quotaAvailable: (engine: EngineId, model: string) => boolean;
  circuitOpen: (engine: EngineId, model: string) => boolean;
};
export type Candidate = {engine: EngineId; model: string; provider: Provider; status: CapabilityStatus};
export type Selection = {candidates: Candidate[]; skipped: {engine: EngineId; reason: SkipReason}[]};

export function selectRoute(fn: AiFunction, language: Language, ctx: SelectionContext): Selection {
  const candidates: Candidate[] = [], skipped: Selection["skipped"] = [];
  for (const id of routeFor(fn, language, ctx.config)) {
    const engine = ENGINES[id];
    let model = modelFor(id, ctx.config);
    const cap = ctx.capability(id, language, fn);
    const skip = (reason: SkipReason) => skipped.push({engine: id, reason});
    if (cap.status === "unsupported") {skip("unsupported-language"); continue;}
    if (engine.provider !== "local") {
      if (engine.sends === "audio" ? !ctx.consent.audio : !ctx.consent.text) {skip("no-consent"); continue;}
      if (ctx.config.disabledProviders.includes(engine.provider)) {skip("disabled"); continue;}
      if (!ctx.credentials[engine.provider]) {skip("no-credential"); continue;}
      if (engine.provider === "gemini" && !ctx.config.geminiPermitted) {skip("provider-terms"); continue;}
      if (cap.status === "provisional" && !ctx.config.evaluationMode) {skip("unqualified"); continue;}
      if (cap.status === "restricted") {skip("unqualified"); continue;}
      // Model-level fallback: free quotas are per model, so when the preferred model is exhausted or
      // its circuit is open the next listed model of the same engine is used (same provider, same terms).
      const models = [model, ...engine.models.filter((m) => m !== model)];
      const usable = models.find((m) => !ctx.circuitOpen(id, m) && ctx.quotaAvailable(id, m));
      if (!usable) {skip(models.every((m) => ctx.circuitOpen(id, m)) ? "circuit-open" : "quota"); continue;}
      model = usable;
    }
    candidates.push({engine: id, model, provider: engine.provider, status: cap.status});
  }
  return {candidates, skipped};
}

// ---------- Free-tier quota protection ----------
/** Caps applied by OneLingua, set below the providers' published free limits (checked 2026-12-11)
 * so that requests stop before a provider limit is reached. Administrators may lower them; the
 * API refuses any value above these ceilings. Providers never bill a key without a billing
 * account, so these caps protect availability as well as the £0 constraint. */
export type QuotaCap = {rpm: number; rpd: number; unitsPerDay: number; unit: "tokens" | "audio-seconds" | "characters"};
export const FREE_TIER_CEILINGS: Readonly<Record<string, QuotaCap>> = Object.freeze({
  // Groq published free/developer base limits: gpt-oss 30 RPM, 1K RPD, 200K TPD; Whisper 20 RPM, 2K RPD, 28.8K audio s/day;
  // Orpheus 10 RPM, 100 RPD, 3.6K TPD.
  "groq-chat": {rpm: 24, rpd: 800, unitsPerDay: 160000, unit: "tokens"},
  "groq-stt": {rpm: 16, rpd: 1600, unitsPerDay: 23000, unit: "audio-seconds"},
  "groq-tts": {rpm: 8, rpd: 80, unitsPerDay: 2800, unit: "characters"},
  // Gemini free limits are shown per project in AI Studio only. These defaults are deliberately low;
  // TTS free quota was reported at 10 requests per day (Aug 2026).
  "gemini-chat": {rpm: 8, rpd: 200, unitsPerDay: 200000, unit: "tokens"},
  "gemini-audio": {rpm: 5, rpd: 100, unitsPerDay: 3000, unit: "audio-seconds"},
  "gemini-tts": {rpm: 2, rpd: 8, unitsPerDay: 2000, unit: "characters"},
});

export class QuotaLedger {
  private minute = new Map<string, number[]>();
  private day = new Map<string, {day: string; requests: number; units: number}>();
  private caps = new Map<string, QuotaCap>();
  private engineOf = new Map<string, EngineId>();
  private now: () => number;
  constructor(now: () => number = Date.now) {
    this.now = now;
    for (const [k, v] of Object.entries(FREE_TIER_CEILINGS)) this.caps.set(k, {...v});
  }
  /** Providers meter free quota per model, so engines that share a model share its counters. */
  static key(_engine: EngineId, model: string) {return model;}
  cap(engine: EngineId): QuotaCap | null {return this.caps.get(engine) ?? null;}
  setCap(engine: EngineId, cap: QuotaCap): boolean {
    const ceiling = FREE_TIER_CEILINGS[engine];
    if (!ceiling || cap.unit !== ceiling.unit || ![cap.rpm, cap.rpd, cap.unitsPerDay].every(v => Number.isInteger(v) && v >= 0)) return false;
    if (cap.rpm > ceiling.rpm || cap.rpd > ceiling.rpd || cap.unitsPerDay > ceiling.unitsPerDay) return false;
    this.caps.set(engine, {...cap}); return true;
  }
  private today() {return new Date(this.now()).toISOString().slice(0, 10);}
  private dayUsage(key: string) {
    const d = this.day.get(key), today = this.today();
    if (!d || d.day !== today) {const fresh = {day: today, requests: 0, units: 0}; this.day.set(key, fresh); return fresh;}
    return d;
  }
  private recent(key: string) {const cut = this.now() - 60000; const list = (this.minute.get(key) ?? []).filter(t => t > cut); this.minute.set(key, list); return list;}
  /** True when one more request with the expected units fits every cap. */
  available(engine: EngineId, model: string, expectedUnits = 0): boolean {
    const cap = this.caps.get(engine); if (!cap) return true;
    const key = QuotaLedger.key(engine, model), d = this.dayUsage(key);
    return this.recent(key).length < cap.rpm && d.requests < cap.rpd && d.units + expectedUnits <= cap.unitsPerDay;
  }
  /** Reserve before calling, so concurrent requests cannot overshoot. */
  reserve(engine: EngineId, model: string, expectedUnits = 0): boolean {
    if (!this.available(engine, model, expectedUnits)) return false;
    this.engineOf.set(model, engine);
    const key = QuotaLedger.key(engine, model);
    this.recent(key).push(this.now()); const d = this.dayUsage(key); d.requests++; d.units += expectedUnits; return true;
  }
  /** Adjust units once the provider reports actual usage. */
  settle(engine: EngineId, model: string, expectedUnits: number, actualUnits: number) {
    const d = this.dayUsage(QuotaLedger.key(engine, model)); d.units = Math.max(0, d.units - expectedUnits + Math.max(0, actualUnits));
  }
  /** Provider said the quota is exhausted: stop using this model for the rest of the day. */
  exhaust(engine: EngineId, model: string) {const cap = this.caps.get(engine); if (cap) this.dayUsage(QuotaLedger.key(engine, model)).requests = cap.rpd;}
  snapshot() {
    const out: {engine: string; model: string; requestsToday: number; unitsToday: number; lastMinute: number}[] = [];
    for (const [model, d] of this.day) if (d.day === this.today()) out.push({engine: this.engineOf.get(model) ?? "", model, requestsToday: d.requests, unitsToday: d.units, lastMinute: this.recent(model).length});
    return {caps: Object.fromEntries(this.caps), usage: out, day: this.today()};
  }
}

// ---------- Circuit breaker ----------
export class CircuitBreaker {
  private state = new Map<string, {failures: number; openUntil: number}>();
  private now: () => number; private threshold: number; private coolMs: number;
  constructor(now: () => number = Date.now, threshold = 3, coolMs = 60000) {this.now = now; this.threshold = threshold; this.coolMs = coolMs;}
  isOpen(key: string) {const s = this.state.get(key); return !!s && s.openUntil > this.now();}
  success(key: string) {this.state.delete(key);}
  failure(key: string, hard = false) {
    const s = this.state.get(key) ?? {failures: 0, openUntil: 0}; s.failures++;
    if (hard || s.failures >= this.threshold) {s.openUntil = this.now() + (hard ? this.coolMs * 10 : this.coolMs); s.failures = 0;}
    this.state.set(key, s);
  }
  snapshot() {return [...this.state].map(([key, s]) => ({key, failures: s.failures, open: s.openUntil > this.now(), openUntil: s.openUntil ? new Date(s.openUntil).toISOString() : null}));}
}

/** Removes anything that looks like a provider credential before text is logged or returned. */
export function redactSecrets(text: string): string {
  return text.replace(/gsk_[A-Za-z0-9]{8,}/g, "[redacted]").replace(/AIza[0-9A-Za-z_-]{20,}/g, "[redacted]")
    .replace(/(Bearer\s+)[A-Za-z0-9._-]{8,}/gi, "$1[redacted]").replace(/([?&]key=)[^&\s]+/gi, "$1[redacted]");
}
