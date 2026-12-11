// B4-DEF-001: turns an on-device model worker failure into a learner-safe, engineer-useful diagnostic.
// Pure and browser-independent so it can be unit tested. Never includes learner text, audio or credentials.

export type WorkerStage = "script" | "runtime" | "model" | "inference" | "request" | "timeout" | "interrupted";
export const WORKER_STAGES: readonly WorkerStage[] = ["script", "runtime", "model", "inference", "request", "timeout", "interrupted"];

/** Result of re-requesting the worker script after a failure. */
export interface ScriptProbe { status: number | null; contentType: string | null; networkError?: boolean }

const JS_MIME = /^(?:text|application)\/(?:x-)?javascript\s*(?:;|$)/i;

export function isJavaScriptMime(contentType: string | null | undefined): boolean {
  return typeof contentType === "string" && JS_MIME.test(contentType.trim());
}

export function asWorkerStage(value: unknown, fallback: WorkerStage): WorkerStage {
  return typeof value === "string" && (WORKER_STAGES as readonly string[]).includes(value) ? value as WorkerStage : fallback;
}

/** Explains why a module worker script could not start, or null when the script itself is servable. */
export function scriptProblem(probe: ScriptProbe): string | null {
  if (probe.networkError || probe.status === null) return "the worker script could not be requested (network or connection failure)";
  const type = (probe.contentType ?? "none").split(";")[0].trim() || "none";
  if (probe.status === 401 || probe.status === 403) return "the worker script was refused by the hosting access control (HTTP " + probe.status + "); sign in again";
  if (probe.status === 404) return "the worker script is not served by this deployment (HTTP 404, " + type + ")";
  if (probe.status < 200 || probe.status >= 300) return "the worker script request failed (HTTP " + probe.status + ", " + type + ")";
  if (!isJavaScriptMime(probe.contentType)) return "the worker script was served as " + type + ", not JavaScript, so the browser refused to run it";
  return null;
}

const STAGE_TEXT: Record<WorkerStage, string> = {
  script: "the model worker could not start",
  runtime: "the on-device inference runtime could not be downloaded",
  model: "the model could not be downloaded or initialised",
  inference: "the model failed while processing this request",
  request: "the request to the model was rejected as invalid",
  timeout: "the model did not respond before the time limit",
  interrupted: "the model run was stopped",
};

const clean = (text: string) => text.replace(/[\u0000-\u001F\u007F]+/gu, " ").replace(/\s+/gu, " ").trim().slice(0, 240);

/** One-sentence diagnostic appended to the existing learner-facing failure message. */
export function describeWorkerFailure(input: { stage: WorkerStage; reason?: string; probe?: ScriptProbe | null }): string {
  if (input.stage === "script" && input.probe) {
    const problem = scriptProblem(input.probe);
    if (problem) return "Diagnostic [script]: " + problem + ".";
    return "Diagnostic [script]: the worker script is served correctly but failed to start; " + (input.reason ? clean(input.reason) : "the browser reported no detail") + ".";
  }
  const detail = input.reason ? clean(input.reason) : "";
  return "Diagnostic [" + input.stage + "]: " + STAGE_TEXT[input.stage] + (detail ? " (" + detail + ")" : "") + ".";
}
