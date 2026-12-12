// Browser-only audio capture helpers for B4 speech research. Audio stays in memory on this device:
// nothing is uploaded or persisted. Recording stops automatically at the configured limit.
import {ANALYSIS_LIMITS} from "../../../packages/domain/src/b4-speech-analysis";

export const TARGET_RATE = ANALYSIS_LIMITS.sampleRate;

export async function resampleTo16k(buffer: AudioBuffer): Promise<Float32Array> {
  const length = Math.max(1, Math.ceil(buffer.duration * TARGET_RATE));
  const ctx = new OfflineAudioContext(1, length, TARGET_RATE);
  const src = ctx.createBufferSource(); src.buffer = buffer; src.connect(ctx.destination); src.start();
  const out = await ctx.startRendering();
  return out.getChannelData(0).slice(0, Math.min(length, ANALYSIS_LIMITS.maxSeconds * TARGET_RATE));
}

export async function decodeAudioFile(file: File): Promise<Float32Array> {
  if (file.size > 10_000_000) throw Error("Audio file is larger than 10 MB.");
  const ctx = new AudioContext();
  try {return await resampleTo16k(await ctx.decodeAudioData(await file.arrayBuffer()));} finally {await ctx.close();}
}

export class CaptureError extends Error {constructor(readonly reason: "no-frames") {super(reason); this.name = "CaptureError";}}
/** Microphone constraints. Automatic gain and noise suppression are requested because quiet laptop
 * microphones without gain produced recordings below the analysis speech floor (B4-DEF-004). */
export const MIC_CONSTRAINTS: MediaTrackConstraints = {echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1};

export type ActiveRecording = {stop: () => Promise<Float32Array>; cancel: () => void; level: () => number};

/** Starts capturing raw PCM from the microphone stream. Uses a ScriptProcessor for broad browser support. */
export function startRecording(stream: MediaStream, maxMs: number, onLimit: () => void): ActiveRecording {
  const ctx = new AudioContext();
  // B4-DEF-004: an AudioContext created after an awaited permission prompt can start "suspended" under
  // autoplay rules, so no audio frames are delivered. Resume explicitly; stop() reports if nothing arrived.
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  const source = ctx.createMediaStreamSource(stream);
  const proc = ctx.createScriptProcessor(4096, 1, 1);
  const analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
  const chunks: Float32Array[] = []; let total = 0; let done = false;
  const limit = Math.round(ctx.sampleRate * maxMs / 1000);
  proc.onaudioprocess = e => {
    if (done) return; const c = e.inputBuffer.getChannelData(0).slice(); chunks.push(c); total += c.length;
    if (total >= limit) {done = true; onLimit();}
  };
  source.connect(analyser); source.connect(proc); proc.connect(ctx.destination);
  const timer = setTimeout(() => {if (!done) {done = true; onLimit();}}, maxMs + 500);
  const close = () => {clearTimeout(timer); done = true; try {source.disconnect(); proc.disconnect();} catch {} void ctx.close().catch(() => {});};
  const level = () => {const d = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v; return Math.sqrt(s / d.length);};
  return {
    level,
    cancel: close,
    stop: async () => {
      const rate = ctx.sampleRate; close();
      if (total === 0) throw new CaptureError("no-frames");
      const merged = new Float32Array(Math.min(total, limit)); let o = 0;
      for (const c of chunks) {if (o >= merged.length) break; merged.set(c.subarray(0, merged.length - o), o); o += c.length;}
      const buffer = new AudioBuffer({length: Math.max(1, merged.length), sampleRate: rate, numberOfChannels: 1});
      buffer.copyToChannel(merged, 0);
      return resampleTo16k(buffer);
    },
  };
}

/** Request/response helper for a module worker; staged errors live in b4-worker (B4-DEF-001). */
export {exchange} from "./b4-worker";
