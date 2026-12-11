// Browser-side helpers for B4 module workers (B4-DEF-001): staged failures and a script probe so a
// hosting or MIME defect is reported precisely instead of as a generic "model unavailable".
import {asWorkerStage,describeWorkerFailure,type ScriptProbe,type WorkerStage} from "../../../packages/domain/src/b4-worker-diagnostics";

export class WorkerFailure extends Error {
  constructor(readonly stage: WorkerStage, readonly reason = "") { super(reason || stage); this.name = "WorkerFailure"; }
}

/** Request/response helper for a module worker with abort support and staged errors. */
export function exchange(w: Worker, message: unknown, signal: AbortSignal, transfer: Transferable[] = []): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {w.removeEventListener("message", receive); w.removeEventListener("error", crashed); w.removeEventListener("messageerror", garbled); signal.removeEventListener("abort", aborted);};
    const aborted = () => {cleanup(); reject(new WorkerFailure("interrupted", "aborted or timed out"));};
    // A module worker whose script is refused (404, wrong MIME, auth) fires a bare "error" event with no
    // message; a runtime exception inside the worker fires an ErrorEvent with one.
    const crashed = (e: Event) => {cleanup(); e.preventDefault?.(); const m = (e as ErrorEvent).message; reject(new WorkerFailure("script", typeof m === "string" ? m : ""));};
    const garbled = () => {cleanup(); reject(new WorkerFailure("inference", "worker reply could not be decoded"));};
    const receive = (e: MessageEvent) => {cleanup(); if (e.data?.kind === "error") reject(new WorkerFailure(asWorkerStage(e.data.stage, "inference"), String(e.data.reason ?? ""))); else resolve(e.data);};
    if (signal.aborted) {aborted(); return;}
    w.addEventListener("message", receive); w.addEventListener("error", crashed); w.addEventListener("messageerror", garbled); signal.addEventListener("abort", aborted, {once: true});
    w.postMessage(message, transfer);
  });
}

export async function probeWorkerScript(url: string): Promise<ScriptProbe> {
  try {
    const r = await fetch(url, {method: "HEAD", cache: "no-store", credentials: "same-origin", signal: AbortSignal.timeout(10000)});
    return {status: r.status, contentType: r.headers.get("content-type")};
  } catch { return {status: null, contentType: null, networkError: true}; }
}

/** Diagnostic sentence for a caught worker error; probes the script only when the worker failed to start. */
export async function diagnoseWorkerFailure(url: string, error: unknown, timedOut = false): Promise<string> {
  if (timedOut) return describeWorkerFailure({stage: "timeout"});
  const failure = error instanceof WorkerFailure ? error : new WorkerFailure("inference", error instanceof Error ? error.message : String(error));
  const probe = failure.stage === "script" ? await probeWorkerScript(url) : null;
  const text = describeWorkerFailure({stage: failure.stage, reason: failure.reason, probe});
  // Engineering trace for Sponsor UAT: no learner content, audio or credentials are included.
  console.warn("[OneLingua B4]", url, failure.stage, text);
  return text;
}
