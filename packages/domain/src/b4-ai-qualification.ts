// B4 live qualification register. Every entry here comes from a genuine provider run in GitHub
// Actions (scripts/validate-b4-hybrid-live.mjs) and cites its run. Engines without an entry keep their
// static capability from b4-ai-routing.ts ("provisional" for external providers), so nothing is
// called "qualified" because an API merely accepted a request.
import type {Language} from "./learning.ts";
import {baseCapability, type AiFunction, type Capability, type EngineId} from "./b4-ai-routing.ts";

export type QualificationEntry = {status: "qualified" | "restricted"; run: string; note: string};
/** Key: `${fn}:${engine}`, then language. */
export const LIVE_QUALIFICATION: Readonly<Record<string, Partial<Record<Language, QualificationEntry>>>> = Object.freeze({});

export function qualifiedCapability(engine: EngineId, language: Language, fn: AiFunction): Capability {
  const base = baseCapability(engine, language);
  if (base.status === "unsupported") return base;
  const live = LIVE_QUALIFICATION[fn + ":" + engine]?.[language];
  return live ? {status: live.status, note: live.note + " (run " + live.run + ")"} : base;
}
