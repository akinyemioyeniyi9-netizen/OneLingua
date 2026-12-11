// B4 hybrid AI orchestrator. Runs one learner request through the selected route: each external
// candidate is tried in order with quota reservation, a deadline, circuit breaking and output
// validation; when no external candidate succeeds the caller is told which local engine to use.
// Records operational metrics and an audit trail that never contains learner content or credentials.
import {LANGUAGES, type Language} from "./learning.ts";
import {STARTER_PHRASES} from "./multilingual-starters.ts";
import {tutorSources, tutorPrompt, groundedReply, type TutorSource} from "./b4-tutor.ts";
import type {ChatTurn} from "./b4-conversation.ts";
import {
  AI_FUNCTIONS, DEFAULT_CONFIG, DEFAULT_ROUTES, ENGINES, QuotaLedger, CircuitBreaker, selectRoute, validateConfig, redactSecrets, baseCapability,
  CONSENT_VERSION, type AiFunction, type Candidate, type Capability, type Consent, type EngineId, type RoutingConfig, type SkipReason, type QuotaCap,
} from "./b4-ai-routing.ts";
import {
  conversationMessages, checkConversationReply, grammarMessages, checkGrammarReply, understandingMessages, checkUnderstanding,
  pronunciationInstruction, checkPronunciation, transcriptionInstruction, checkTranscript, checkSynthesisText, validLevel,
  type GrammarResult, type Understanding, type PronunciationFeedback, type Level,
} from "./b4-ai-prompts.ts";
import {decodeWav, diagnoseCapture} from "./b4-speech-analysis.ts";
import {groqChat, groqTranscribe, groqSpeech, geminiChat, geminiGenerate, geminiSpeech, ProviderError, validLearnerWav, wavSeconds, toBase64, type Fetch} from "./b4-ai-providers.ts";

export type Attempt = {engine: EngineId; model: string; outcome: "ok" | "rejected" | ProviderError["kind"] | SkipReason; ms: number; reason?: string};
/** An attempt's output failed validation; `reason` names the check (never the content). */
export type Rejection = {rejected: string; raw?: string};
export type RunResult<T> =
  | {ok: true; value: T; engine: EngineId; model: string; status: Capability["status"]; latencyMs: number; attempts: Attempt[]}
  | {ok: false; local: EngineId | null; attempts: Attempt[]; latencyMs: number};
export type AuditEntry = {at: string; kind: "request" | "admin"; fn?: AiFunction; language?: Language; engine?: string; model?: string; outcome: string; ms?: number; actor?: string; detail?: string};

type Metric = {calls: number; ok: number; failed: number; rejected: number; latencies: number[]; lastError: string | null; lastOkAt: string | null};
const DEFAULT_TIMEOUTS = {chat: 12000, stt: 15000, tts: 20000, deadline: 28000};

export type ServiceOptions = {
  keys: {groq?: string; gemini?: string}; fetch: Fetch; now?: () => number;
  /** True only for the restricted Sponsor evaluation preview (Gemini terms decision, 2026-12-11). */
  sponsorPreview: boolean;
  log?: (line: string) => void;
  capability?: (engine: EngineId, language: Language, fn: AiFunction) => Capability;
  voices?: {gemini?: string; groqEnglish?: string; groqArabic?: string};
  /** Engineering diagnostics for the live validation script only; never wired in the server. */
  onReject?: (fn: AiFunction, language: Language, engine: EngineId, reason: string, raw?: string) => void;
  /** Test hook: shorter per-attempt timeouts and overall deadline. */
  timeouts?: {chat?: number; stt?: number; tts?: number; deadline?: number};
};

export class AiOrchestrator {
  config: RoutingConfig;
  readonly ledger: QuotaLedger; readonly breaker: CircuitBreaker;
  private audit: AuditEntry[] = []; private metrics = new Map<string, Metric>();
  private ttsCache = new Map<string, Uint8Array>(); private ttsCacheBytes = 0;
  private readonly now: () => number; private readonly t: typeof DEFAULT_TIMEOUTS;
  private opts: ServiceOptions;
  constructor(opts: ServiceOptions) {
    this.opts = opts;
    this.now = opts.now ?? Date.now; this.t = {...DEFAULT_TIMEOUTS, ...opts.timeouts};
    this.ledger = new QuotaLedger(this.now); this.breaker = new CircuitBreaker(this.now);
    this.config = {...DEFAULT_CONFIG, geminiPermitted: opts.sponsorPreview};
  }
  credentials() {return {groq: !!this.opts.keys.groq, gemini: !!this.opts.keys.gemini};}
  capability(engine: EngineId, language: Language, fn: AiFunction): Capability {return this.opts.capability ? this.opts.capability(engine, language, fn) : baseCapability(engine, language);}

  // ---------- core chain ----------
  async run<T>(fn: AiFunction, language: Language, consent: Consent, attempt: (c: Candidate, signal: AbortSignal, timeoutMs: number) => Promise<{value: T; units: number} | Rejection | null>,
    expectedUnits: (c: Candidate) => number, tried: readonly EngineId[] = []): Promise<RunResult<T>> {
    const start = this.now(), attempts: Attempt[] = [];
    const sel = selectRoute(fn, language, {
      config: this.config, consent, credentials: this.credentials(), capability: (e, l, f) => this.capability(e, l, f),
      quotaAvailable: (e, m) => this.ledger.available(e, m), circuitOpen: (e, m) => this.breaker.isOpen(e + "|" + m),
    });
    for (const s of sel.skipped) attempts.push({engine: s.engine, model: "", outcome: s.reason, ms: 0});
    const deadline = AbortSignal.timeout(this.t.deadline);
    const queue = [...sel.candidates];
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i];
      if (tried.includes(c.engine)) continue;
      if (c.provider === "local") {const r = {ok: false as const, local: c.engine, attempts, latencyMs: this.now() - start}; this.record(fn, language, c.engine, c.model, "local-fallback", r.latencyMs); return r;}
      const remaining = this.t.deadline - (this.now() - start);
      if (remaining < Math.min(1500, this.t.deadline / 10)) {attempts.push({engine: c.engine, model: c.model, outcome: "timeout", ms: 0}); continue;}
      const units = expectedUnits(c);
      if (!this.ledger.reserve(c.engine, c.model, units)) {attempts.push({engine: c.engine, model: c.model, outcome: "quota", ms: 0}); continue;}
      const t0 = this.now(), key = c.engine + "|" + c.model, m = this.metric(key); m.calls++;
      try {
        const out = await attempt(c, deadline, remaining);
        const ms = this.now() - t0; m.latencies.push(ms); if (m.latencies.length > 200) m.latencies.shift();
        this.breaker.success(key);
        if (!out || "rejected" in out) {
          const reason = out ? out.rejected : "invalid-output";
          m.rejected++; attempts.push({engine: c.engine, model: c.model, outcome: "rejected", ms, reason}); this.record(fn, language, c.engine, c.model, "rejected", ms, reason);
          // Engineering diagnostics hook (live validation only): sees provider output for synthetic test prompts.
          this.opts.onReject?.(fn, language, c.engine, reason, out && "raw" in out ? out.raw : undefined);
          continue;
        }
        this.ledger.settle(c.engine, c.model, units, out.units || units);
        m.ok++; m.lastOkAt = new Date(this.now()).toISOString();
        attempts.push({engine: c.engine, model: c.model, outcome: "ok", ms});
        this.record(fn, language, c.engine, c.model, "ok", ms);
        return {ok: true, value: out.value, engine: c.engine, model: c.model, status: c.status, latencyMs: this.now() - start, attempts};
      } catch (e) {
        const ms = this.now() - t0;
        const kind = e instanceof ProviderError ? e.kind : "unavailable";
        m.failed++; m.lastError = kind + (e instanceof ProviderError && e.status ? " " + e.status : "");
        if (kind === "quota") this.ledger.exhaust(c.engine, c.model);
        else if (kind === "auth" || kind === "invalid-request") this.breaker.failure(key, true);
        else if (kind !== "bad-output" && kind !== "blocked") this.breaker.failure(key);
        attempts.push({engine: c.engine, model: c.model, outcome: kind, ms});
        this.record(fn, language, c.engine, c.model, kind, ms, e instanceof Error ? e.message : undefined);
        // Free quotas, rate limits and "high demand" refusals are per model: try the engine's next
        // usable model before moving to the next engine (live runs showed the second Gemini TTS
        // model was never used after the first returned 429). Groq TTS models are per language.
        // An outage ("unavailable") may be provider-wide, so it gets one alternate model at most.
        const outages = attempts.filter((a) => a.engine === c.engine && a.outcome === "unavailable").length;
        if ((kind === "quota" || kind === "rate-limit" || (kind === "unavailable" && outages < 2)) && c.engine !== "groq-tts") {
          const used = new Set(attempts.filter((a) => a.engine === c.engine).map((a) => a.model));
          const alt = ENGINES[c.engine].models.find((mm) => !used.has(mm) && this.ledger.available(c.engine, mm) && !this.breaker.isOpen(c.engine + "|" + mm));
          if (alt) queue.splice(i + 1, 0, {...c, model: alt});
        }
      }
    }
    const result = {ok: false as const, local: null, attempts, latencyMs: this.now() - start};
    this.record(fn, language, undefined, undefined, "no-engine", result.latencyMs);
    return result;
  }

  private key(provider: "groq" | "gemini") {const k = this.opts.keys[provider]; if (!k) throw new ProviderError("auth", null, "credential missing"); return k;}
  private chat(c: Candidate, messages: Parameters<typeof groqChat>[3], maxTokens: number, signal: AbortSignal, timeoutMs: number, json = false) {
    const t = Math.min(this.t.chat, timeoutMs);
    return c.provider === "groq" ? groqChat(this.opts.fetch, this.key("groq"), c.model, messages, {maxTokens, json, timeoutMs: t, signal})
      : geminiChat(this.opts.fetch, this.key("gemini"), c.model, messages, {maxTokens, json, timeoutMs: t, signal});
  }

  // ---------- operations ----------
  conversation(req: {target: Language; instruction: Language; level: Level; topic: string; history: ChatTurn[]; text: string}, consent: Consent) {
    const messages = conversationMessages(req.target, req.instruction, req.level, req.topic, req.history, req.text);
    if (!messages) return null;
    const size = Math.ceil(JSON.stringify(messages).length / 3);
    return this.run<string>("conversation", req.target, consent, async (c, signal, ms) => {
      const r = await this.chat(c, messages, 160, signal, ms);
      const checked = checkConversationReply(r.text, req.target, req.history);
      return checked.ok ? {value: checked.text, units: r.units} : {rejected: checked.reason, raw: r.text};
    }, () => size + 420);
  }

  grammar(req: {target: Language; instruction: Language; level: Level; text: string; context: string}, consent: Consent) {
    const messages = grammarMessages(req.target, req.instruction, req.level, req.text, req.context);
    if (!messages) return null;
    const size = Math.ceil(JSON.stringify(messages).length / 3);
    return this.run<GrammarResult>("grammar", req.target, consent, async (c, signal, ms) => {
      const r = await this.chat(c, messages, 400, signal, ms, true);
      const checked = checkGrammarReply(r.text, req.target, req.instruction, req.text);
      return checked ? {value: checked, units: r.units} : {rejected: "grammar-validation", raw: r.text};
    }, () => size + 660);
  }

  understanding(req: {target: Language; instruction: Language; level: Level; line: string; context: string[]}, consent: Consent) {
    const messages = understandingMessages(req.target, req.instruction, req.level, req.line, req.context);
    if (!messages) return null;
    const size = Math.ceil(JSON.stringify(messages).length / 3);
    return this.run<Understanding>("understanding", req.target, consent, async (c, signal, ms) => {
      const r = await this.chat(c, messages, 300, signal, ms, true);
      const checked = checkUnderstanding(r.text, req.instruction);
      return checked ? {value: checked, units: r.units} : {rejected: "understanding-validation", raw: r.text};
    }, () => size + 560);
  }

  /** Grounded tutor secondary route: the provider may only choose among curriculum sources. */
  tutor(req: {pair: string; level: string; lesson: string; question: string; history: string[]}, consent: Consent) {
    const sources = tutorSources(req.pair, req.level, req.lesson), prompt = tutorPrompt(req.question, sources, req.history);
    const target = req.pair.split("-")[1] as Language;
    if (!prompt || !LANGUAGES.includes(target)) return null;
    return this.run<TutorSource[]>("tutor", target, consent, async (c, signal, ms) => {
      const r = await this.chat(c, [{role: "system", content: "You select curriculum evidence. Output only a JSON array of source IDs."}, {role: "user", content: prompt}], 120, signal, ms);
      const ids = r.text.match(/\[[\s\S]*?\]/)?.[0] ?? "";
      const selected = groundedReply(ids, sources);
      // An empty array is a valid "unsupported" answer; anything malformed is rejected.
      return selected.length || ids.replace(/\s/g, "") === "[]" ? {value: selected, units: r.units} : null;
    }, () => Math.ceil(prompt.length / 3) + 380, ["local-minilm"]);
  }

  transcribe(req: {wav: Uint8Array; language: Language}, consent: Consent) {
    if (!validLearnerWav(req.wav) || !LANGUAGES.includes(req.language)) return null;
    const seconds = Math.ceil(wavSeconds(req.wav));
    // Groq meters audio with a 10-second minimum per request; reserve accordingly.
    const audioUnits = (c: Candidate) => c.engine === "groq-stt" ? Math.max(10, seconds) : seconds;
    return this.run<{text: string; noSpeech: number | null}>("recognition", req.language, consent, async (c, signal, ms) => {
      const t = Math.min(this.t.stt, ms);
      if (c.engine === "groq-stt") {
        const r = await groqTranscribe(this.opts.fetch, this.key("groq"), c.model, req.wav, req.language, {timeoutMs: t, signal});
        const checked = checkTranscript(r.text, req.language);
        if (!checked.ok) return checked.reason === "empty" ? {value: {text: "", noSpeech: r.noSpeech}, units: r.units} : {rejected: "transcript-" + checked.reason, raw: r.text};
        return {value: {text: checked.text, noSpeech: r.noSpeech}, units: Math.max(10, r.units)};
      }
      const r = await geminiGenerate(this.opts.fetch, this.key("gemini"), c.model, transcriptionInstruction(req.language), [{inlineData: {mimeType: "audio/wav", data: toBase64(req.wav)}}], {maxTokens: 200, temperature: 0, timeoutMs: t, signal});
      const checked = checkTranscript(r.text, req.language);
      if (!checked.ok) return checked.reason === "empty" ? {value: {text: "", noSpeech: null}, units: seconds} : {rejected: "transcript-" + checked.reason, raw: r.text};
      return {value: {text: checked.text, noSpeech: null}, units: seconds};
    }, audioUnits);
  }

  async synthesize(req: {text: string; language: Language; curriculum: boolean}, consent: Consent) {
    const text = checkSynthesisText(req.text, req.language);
    if (!text) return null;
    // Only reviewed curriculum phrases are cached (never learner-derived text); this preserves the small TTS quota.
    const cacheable = req.curriculum && STARTER_PHRASES[req.language]?.includes(text);
    return this.run<{wav: Uint8Array; cached: boolean}>("synthesis", req.language, consent, async (c, signal, ms) => {
      const t = Math.min(this.t.tts, ms);
      const voice = c.engine === "gemini-tts" ? this.opts.voices?.gemini ?? "Kore" : req.language === "ar" ? this.opts.voices?.groqArabic ?? "fahad" : this.opts.voices?.groqEnglish ?? "hannah";
      const model = c.engine === "groq-tts" ? (req.language === "ar" ? "canopylabs/orpheus-arabic-saudi" : "canopylabs/orpheus-v1-english") : c.model;
      const cacheKey = model + "|" + voice + "|" + req.language + "|" + text;
      const hit = cacheable ? this.ttsCache.get(cacheKey) : undefined;
      if (hit) return {value: {wav: hit, cached: true}, units: 0};
      const r = c.engine === "gemini-tts" ? await geminiSpeech(this.opts.fetch, this.key("gemini"), model, voice, text, {timeoutMs: t, signal})
        : await groqSpeech(this.opts.fetch, this.key("groq"), model, voice, text, {timeoutMs: t, signal});
      if (cacheable && this.ttsCacheBytes + r.wav.length < 30_000_000) {this.ttsCache.set(cacheKey, r.wav); this.ttsCacheBytes += r.wav.length;}
      return {value: {wav: r.wav, cached: false}, units: r.units};
    }, () => text.length);
  }

  pronunciation(req: {wav: Uint8Array; target: Language; instruction: Language; phrase: string}, consent: Consent) {
    const instruction = pronunciationInstruction(req.target, req.instruction, req.phrase);
    if (!instruction || !validLearnerWav(req.wav)) return null;
    const seconds = Math.ceil(wavSeconds(req.wav));
    // Live run 48858998516: Gemini answered heard "" ("no speech") whenever the learner said a
    // different phrase. When the recording clearly contains speech, such feedback is rejected and
    // the next engine (Groq transcription, compared on the device) is used instead.
    const hasSpeech = (() => {try {const w = decodeWav(req.wav); return diagnoseCapture(w.samples, w.sampleRate).state === "ok";} catch {return false;}})();
    return this.run<{kind: "feedback"; feedback: PronunciationFeedback} | {kind: "transcript"; text: string}>("pronunciation", req.target, consent, async (c, signal, ms) => {
      const t = Math.min(this.t.stt, ms);
      if (c.engine === "groq-stt") {
        const r = await groqTranscribe(this.opts.fetch, this.key("groq"), c.model, req.wav, req.target, {timeoutMs: t, signal});
        const checked = checkTranscript(r.text, req.target);
        return checked.ok || checked.reason === "empty" ? {value: {kind: "transcript", text: checked.ok ? checked.text : ""}, units: r.units} : null;
      }
      const r = await geminiGenerate(this.opts.fetch, this.key("gemini"), c.model, instruction, [{inlineData: {mimeType: "audio/wav", data: toBase64(req.wav)}}], {maxTokens: 500, json: true, temperature: 0.2, timeoutMs: t, signal});
      const checked = checkPronunciation(r.text, req.target, req.instruction, req.phrase);
      if (checked && hasSpeech && !checked.heard) return {rejected: "pronunciation-missed-speech", raw: r.text};
      return checked ? {value: {kind: "feedback", feedback: checked}, units: seconds} : {rejected: "pronunciation-validation", raw: r.text};
    }, () => seconds);
  }

  // ---------- administration ----------
  updateConfig(input: unknown, actor: string): boolean {
    const next = validateConfig(input);
    // Gemini may be permitted only in the restricted Sponsor preview; it cannot be enabled elsewhere from the UI.
    if (!next || (next.geminiPermitted && !this.opts.sponsorPreview)) {this.adminAudit(actor, "config-rejected"); return false;}
    this.config = next; this.adminAudit(actor, "config-updated", JSON.stringify({disabledProviders: next.disabledProviders, evaluationMode: next.evaluationMode, geminiPermitted: next.geminiPermitted, routes: Object.keys(next.routes).length, models: next.models}));
    return true;
  }
  updateCap(engine: EngineId, cap: QuotaCap, actor: string): boolean {const ok = this.ledger.setCap(engine, cap); this.adminAudit(actor, ok ? "cap-updated" : "cap-rejected", engine + " " + JSON.stringify(cap)); return ok;}
  resetCircuits(actor: string) {for (const s of this.breaker.snapshot()) this.breaker.success(s.key); this.adminAudit(actor, "circuits-reset");}
  clearCache(actor: string) {this.ttsCache.clear(); this.ttsCacheBytes = 0; this.adminAudit(actor, "tts-cache-cleared");}
  private adminAudit(actor: string, outcome: string, detail?: string) {this.push({at: new Date(this.now()).toISOString(), kind: "admin", actor, outcome, detail: detail ? redactSecrets(detail).slice(0, 300) : undefined});}

  status() {
    const metrics = [...this.metrics].map(([key, m]) => {
      const sorted = [...m.latencies].sort((a, b) => a - b), q = (p: number) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] : null;
      const [engine, model] = key.split("|");
      return {engine, model, calls: m.calls, ok: m.ok, failed: m.failed, rejected: m.rejected, p50Ms: q(0.5), p95Ms: q(0.95), lastError: m.lastError, lastOkAt: m.lastOkAt,
        successRate: m.calls ? m.ok / m.calls : null, validationPassRate: m.ok + m.rejected ? m.ok / (m.ok + m.rejected) : null};
    });
    const capability = Object.fromEntries(AI_FUNCTIONS.map(fn => [fn, Object.fromEntries([...new Set(this.config.routes[fn] ?? DEFAULT_ROUTES[fn])].map(e => [e, Object.fromEntries(LANGUAGES.map(l => [l, this.capability(e, l, fn).status]))]))]));
    return {
      credentials: {groq: this.credentials().groq ? "configured" : "missing", gemini: this.credentials().gemini ? "configured" : "missing"},
      sponsorPreview: this.opts.sponsorPreview, config: this.config, functions: AI_FUNCTIONS, engines: ENGINES,
      quota: this.ledger.snapshot(), circuits: this.breaker.snapshot(), metrics, capability,
      ttsCache: {entries: this.ttsCache.size, bytes: this.ttsCacheBytes}, audit: this.audit.slice(-100).reverse(),
    };
  }

  private metric(key: string): Metric {let m = this.metrics.get(key); if (!m) {m = {calls: 0, ok: 0, failed: 0, rejected: 0, latencies: [], lastError: null, lastOkAt: null}; this.metrics.set(key, m);} return m;}
  private record(fn: AiFunction, language: Language, engine: string | undefined, model: string | undefined, outcome: string, ms: number, detail?: string) {
    this.push({at: new Date(this.now()).toISOString(), kind: "request", fn, language, engine, model, outcome, ms, detail: detail ? redactSecrets(detail).slice(0, 200) : undefined});
  }
  private push(entry: AuditEntry) {
    this.audit.push(entry); if (this.audit.length > 500) this.audit.shift();
    // Operational log line: function, language, engine, outcome and timing only. No learner content.
    this.opts.log?.("B4_AI_AUDIT " + JSON.stringify(entry));
  }
}

/** Validates the consent object sent with a learner request. */
export function parseConsent(input: unknown): Consent {
  if (!input || typeof input !== "object") return {text: false, audio: false};
  const c = input as Record<string, unknown>;
  if (c.version !== CONSENT_VERSION) return {text: false, audio: false};
  return {text: c.text === true, audio: c.audio === true};
}
export {validLevel, CONSENT_VERSION};
