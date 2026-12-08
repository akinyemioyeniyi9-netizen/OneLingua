export const FIXTURE_VERSION = "synthetic-v1" as const;
export const FIXTURE_OBJECTIVE = "fixture-token-recall" as const;
export const FIXTURE_LEARNERS = ["alpha", "beta"] as const;
export type Learner = typeof FIXTURE_LEARNERS[number];
export const LOCALES = ["en", "fr"] as const;
export type Locale = typeof LOCALES[number];
export const FIXTURE_ANSWERS = ["TOKEN-A", "TOKEN-B", "TOKEN-C"] as const;
export type Answer = typeof FIXTURE_ANSWERS[number];
export function isLearner(value: unknown): value is Learner {
  return FIXTURE_LEARNERS.some(learner => learner === value);
}
export function isLocale(value: unknown): value is Locale {
  return LOCALES.some(locale => locale === value);
}
export function preferredLocale(values: readonly string[]): Locale {
  for (const raw of values) {
    const base = raw.toLowerCase().split("-")[0];
    if (isLocale(base)) return base;
  }
  return "en";
}
export type AttemptInput = {id:string; version:typeof FIXTURE_VERSION; answer:Answer};
export function parseAttempt(value: unknown): AttemptInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string,unknown>;
  if (Object.keys(row).sort().join(",") !== "answer,id,version") return null;
  if (typeof row.id !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(row.id)) return null;
  if (row.version !== FIXTURE_VERSION || !FIXTURE_ANSWERS.some(a=>a===row.answer)) return null;
  return {id:row.id.toLowerCase(),version:FIXTURE_VERSION,answer:row.answer as Answer};
}
export function score(answer: Answer): boolean {return answer === "TOKEN-B";}
export const CAPABILITIES = Object.freeze({publishedCourses:false,liveAI:false,speechScoring:false,translation:false,community:false,immersive3D:false,productionAuthentication:false,offlineSync:false});
