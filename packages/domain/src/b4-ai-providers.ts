// Server-side Groq and Google Gemini clients for B4 orchestration. Credentials are passed in by the
// server process and are only ever placed in request headers; they never appear in results, errors
// or logs. `fetch` is injected so routing and fallback can be unit tested without the network.
import {redactSecrets} from "./b4-ai-routing.ts";
import type {ChatMessage} from "./b4-conversation.ts";

export type Fetch = (input: string, init: {method: string; headers: Record<string, string>; body?: string | FormData; signal?: AbortSignal}) => Promise<{ok: boolean; status: number; headers: {get(name: string): string | null}; text(): Promise<string>; arrayBuffer(): Promise<ArrayBuffer>}>;
export type ProviderErrorKind = "rate-limit" | "quota" | "auth" | "unavailable" | "timeout" | "invalid-request" | "blocked" | "bad-output";
export class ProviderError extends Error {
  readonly kind: ProviderErrorKind; readonly status: number | null;
  constructor(kind: ProviderErrorKind, status: number | null, detail: string) {super(redactSecrets(detail).slice(0, 300)); this.name = "ProviderError"; this.kind = kind; this.status = status;}
}
export type TextResult = {text: string; units: number; model: string};
export type AudioResult = {wav: Uint8Array; units: number; model: string};

const GROQ = "https://api.groq.com/openai/v1";
const GEMINI = "https://generativelanguage.googleapis.com/v1beta";

async function call(fetcher: Fetch, url: string, init: Parameters<Fetch>[1], timeoutMs: number, parent?: AbortSignal) {
  const signal = parent ? AbortSignal.any([parent, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs);
  let res: Awaited<ReturnType<Fetch>>;
  try {res = await fetcher(url, {...init, signal});}
  catch (e) {
    const name = (e as Error)?.name;
    throw new ProviderError(name === "TimeoutError" || name === "AbortError" ? "timeout" : "unavailable", null, String((e as Error)?.message ?? e));
  }
  if (!res.ok) {
    const body = (await res.text().catch(() => "")).slice(0, 600);
    const daily = /per.?day|RPD|TPD|daily|requests_per_day|PerDay/i.test(body);
    const kind: ProviderErrorKind = res.status === 429 ? (daily ? "quota" : "rate-limit") : res.status === 401 || res.status === 403 ? "auth"
      : res.status === 400 || res.status === 404 || res.status === 413 || res.status === 422 ? "invalid-request" : "unavailable";
    throw new ProviderError(kind, res.status, "HTTP " + res.status + " " + body);
  }
  return res;
}

// ---------- Groq ----------
export async function groqChat(fetcher: Fetch, key: string, model: string, messages: ChatMessage[], opts: {maxTokens: number; json?: boolean; temperature?: number; timeoutMs: number; signal?: AbortSignal}): Promise<TextResult> {
  const reasoning = model.startsWith("openai/gpt-oss");
  const body: Record<string, unknown> = {model, messages, max_completion_tokens: opts.maxTokens + (reasoning ? 256 : 0), temperature: opts.temperature ?? 0.6, top_p: 0.9, stream: false};
  if (reasoning) {body.reasoning_effort = "low"; body.include_reasoning = false;}
  if (opts.json) body.response_format = {type: "json_object"};
  const res = await call(fetcher, GROQ + "/chat/completions", {method: "POST", headers: {Authorization: "Bearer " + key, "Content-Type": "application/json"}, body: JSON.stringify(body)}, opts.timeoutMs, opts.signal);
  const data = JSON.parse(await res.text()) as {choices?: {message?: {content?: unknown}; finish_reason?: string}[]; usage?: {total_tokens?: number}};
  const text = data.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim()) throw new ProviderError("bad-output", res.status, "empty completion (" + String(data.choices?.[0]?.finish_reason) + ")");
  return {text, units: Number(data.usage?.total_tokens) || 0, model};
}

export async function groqTranscribe(fetcher: Fetch, key: string, model: string, wav: Uint8Array, language: string, opts: {timeoutMs: number; signal?: AbortSignal}): Promise<TextResult & {noSpeech: number | null}> {
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(wav)], {type: "audio/wav"}), "speech.wav");
  form.append("model", model); form.append("language", language); form.append("temperature", "0"); form.append("response_format", "verbose_json");
  const res = await call(fetcher, GROQ + "/audio/transcriptions", {method: "POST", headers: {Authorization: "Bearer " + key}, body: form}, opts.timeoutMs, opts.signal);
  const data = JSON.parse(await res.text()) as {text?: unknown; duration?: number; segments?: {no_speech_prob?: number}[]};
  if (typeof data.text !== "string") throw new ProviderError("bad-output", res.status, "no transcript");
  const probs = (data.segments ?? []).map(s => Number(s.no_speech_prob)).filter(Number.isFinite);
  return {text: data.text, units: Math.ceil(Number(data.duration) || wavSeconds(wav)), model, noSpeech: probs.length ? Math.min(...probs) : null};
}

export async function groqSpeech(fetcher: Fetch, key: string, model: string, voice: string, text: string, opts: {timeoutMs: number; signal?: AbortSignal}): Promise<AudioResult> {
  const res = await call(fetcher, GROQ + "/audio/speech", {method: "POST", headers: {Authorization: "Bearer " + key, "Content-Type": "application/json"}, body: JSON.stringify({model, voice, input: text, response_format: "wav"})}, opts.timeoutMs, opts.signal);
  const wav = new Uint8Array(await res.arrayBuffer());
  if (!isWav(wav) || wav.length < 1000) throw new ProviderError("bad-output", res.status, "not WAV audio");
  return {wav, units: text.length, model};
}

// ---------- Gemini ----------
type Part = {text: string} | {inlineData: {mimeType: string; data: string}};
function geminiThinking(model: string) {
  // Gemini 2.5 uses a thinking budget; Gemini 3 uses a thinking level. Minimal thinking keeps latency low.
  return model.startsWith("gemini-2.5") ? {thinkingBudget: 0} : {thinkingLevel: model.includes("flash") ? "minimal" : "low"};
}
export async function geminiGenerate(fetcher: Fetch, key: string, model: string, system: string, parts: Part[], opts: {maxTokens: number; json?: boolean; temperature?: number; timeoutMs: number; signal?: AbortSignal}): Promise<TextResult> {
  const generationConfig: Record<string, unknown> = {maxOutputTokens: opts.maxTokens, temperature: opts.temperature ?? 0.6, topP: 0.9, thinkingConfig: geminiThinking(model)};
  if (opts.json) generationConfig.responseMimeType = "application/json";
  const body = {systemInstruction: {parts: [{text: system}]}, contents: [{role: "user", parts}], generationConfig};
  const res = await call(fetcher, GEMINI + "/models/" + encodeURIComponent(model) + ":generateContent", {method: "POST", headers: {"x-goog-api-key": key, "Content-Type": "application/json"}, body: JSON.stringify(body)}, opts.timeoutMs, opts.signal);
  const data = JSON.parse(await res.text()) as {candidates?: {content?: {parts?: {text?: string; thought?: boolean}[]}; finishReason?: string}[]; promptFeedback?: {blockReason?: string}; usageMetadata?: {totalTokenCount?: number}};
  if (data.promptFeedback?.blockReason) throw new ProviderError("blocked", res.status, "prompt blocked: " + data.promptFeedback.blockReason);
  const cand = data.candidates?.[0];
  const text = (cand?.content?.parts ?? []).filter(p => !p.thought && typeof p.text === "string").map(p => p.text).join("");
  if (!text.trim()) throw new ProviderError(cand?.finishReason === "SAFETY" ? "blocked" : "bad-output", res.status, "empty candidate (" + String(cand?.finishReason) + ")");
  return {text, units: Number(data.usageMetadata?.totalTokenCount) || 0, model};
}
/** Gemini multi-turn chat: maps system + user/assistant turns to Gemini roles. */
export async function geminiChat(fetcher: Fetch, key: string, model: string, messages: ChatMessage[], opts: Parameters<typeof geminiGenerate>[5]): Promise<TextResult> {
  const system = messages.filter(m => m.role === "system").map(m => m.content).join("\n");
  const turns = messages.filter(m => m.role !== "system");
  // Earlier turns are serialised as quoted context so the request stays a single user turn with a bounded shape.
  const transcript = turns.slice(0, -1).map(m => (m.role === "user" ? "Learner: " : "You: ") + m.content).join("\n");
  const last = turns[turns.length - 1]?.content ?? "";
  return geminiGenerate(fetcher, key, model, system, [{text: (transcript ? "Conversation so far:\n" + transcript + "\n\n" : "") + "Learner: " + last}], opts);
}

export async function geminiSpeech(fetcher: Fetch, key: string, model: string, voice: string, text: string, opts: {timeoutMs: number; signal?: AbortSignal}): Promise<AudioResult> {
  const body = {contents: [{role: "user", parts: [{text}]}], generationConfig: {responseModalities: ["AUDIO"], speechConfig: {voiceConfig: {prebuiltVoiceConfig: {voiceName: voice}}}}};
  const res = await call(fetcher, GEMINI + "/models/" + encodeURIComponent(model) + ":generateContent", {method: "POST", headers: {"x-goog-api-key": key, "Content-Type": "application/json"}, body: JSON.stringify(body)}, opts.timeoutMs, opts.signal);
  const data = JSON.parse(await res.text()) as {candidates?: {content?: {parts?: {inlineData?: {mimeType?: string; data?: string}}[]}}[]};
  const inline = data.candidates?.[0]?.content?.parts?.find(p => p.inlineData?.data)?.inlineData;
  if (!inline?.data) throw new ProviderError("bad-output", res.status, "no audio part");
  const bytes = Uint8Array.from(atob(inline.data), c => c.charCodeAt(0));
  const mime = String(inline.mimeType ?? "").toLowerCase();
  const wav = isWav(bytes) ? bytes : /l16|pcm/.test(mime) ? pcmToWav(bytes, Number(mime.match(/rate=(\d+)/)?.[1]) || 24000) : null;
  if (!wav || wav.length < 1000) throw new ProviderError("bad-output", res.status, "unsupported audio " + mime);
  return {wav, units: text.length, model};
}

// ---------- WAV helpers ----------
export function isWav(b: Uint8Array) {return b.length > 44 && String.fromCharCode(...b.subarray(0, 4)) === "RIFF" && String.fromCharCode(...b.subarray(8, 12)) === "WAVE";}
export function pcmToWav(pcm: Uint8Array, rate: number, channels = 1): Uint8Array {
  const out = new Uint8Array(44 + pcm.length), v = new DataView(out.buffer);
  const w = (o: number, s: string) => {for (let i = 0; i < s.length; i++) out[o + i] = s.charCodeAt(i);};
  w(0, "RIFF"); v.setUint32(4, 36 + pcm.length, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, channels, true); v.setUint32(24, rate, true); v.setUint32(28, rate * channels * 2, true); v.setUint16(32, channels * 2, true); v.setUint16(34, 16, true);
  w(36, "data"); v.setUint32(40, pcm.length, true); out.set(pcm, 44); return out;
}
/** 16-bit mono PCM WAV from float samples (used for learner audio, 16 kHz). */
export function floatToWav(samples: Float32Array, rate: number): Uint8Array {
  const pcm = new Uint8Array(samples.length * 2), v = new DataView(pcm.buffer);
  for (let i = 0; i < samples.length; i++) v.setInt16(i * 2, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true);
  return pcmToWav(pcm, rate);
}
/** Duration of a PCM WAV, or 0 when the header is not a simple PCM header. */
export function wavSeconds(b: Uint8Array): number {
  if (!isWav(b)) return 0; const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const rate = v.getUint32(24, true), block = v.getUint16(32, true);
  return rate && block ? (b.length - 44) / (rate * block) : 0;
}
/** Validates learner audio: a 16-bit PCM mono WAV between 0.25 and 20 seconds. */
export function validLearnerWav(b: Uint8Array): boolean {
  if (!isWav(b) || b.length > 16000 * 2 * 20 + 44) return false;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (v.getUint16(20, true) !== 1 || v.getUint16(22, true) !== 1 || v.getUint16(34, true) !== 16) return false;
  const s = wavSeconds(b); return s >= 0.25 && s <= 20;
}
export function toBase64(b: Uint8Array): string {let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s);}
export function fromBase64(s: string): Uint8Array | null {
  if (typeof s !== "string" || s.length > 900000 || !/^[A-Za-z0-9+/]*={0,2}$/.test(s)) return null;
  try {return Uint8Array.from(atob(s), c => c.charCodeAt(0));} catch {return null;}
}
