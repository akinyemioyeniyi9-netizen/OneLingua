// B4 contextual grammar feedback. Three independent evidence sources, always labelled:
//  1. deterministic high-precision rules (contraction, elision, article and repetition errors);
//  2. comparison with the versioned curriculum reference for the current dialogue turn;
//  3. an optional, unverified correction proposed by the local generative model.
// No source awards credit or claims a complete grammatical judgement.
import type {Language} from "./learning.ts";
import {exampleFeedback} from "./b4-dialogue.ts";

export type GrammarFinding = {ruleId: string; start: number; end: number; found: string; suggestion: string; explanation: string; source: "rule" | "reference" | "model" | "context"};
type Rule = {id: string; re: RegExp; fix: (m: RegExpExecArray) => string; explain: string};

const W = "(?<![\\p{L}\\p{M}])", E = "(?![\\p{L}\\p{M}])";
const r = (src: string) => new RegExp(W + src + E, "giu");
const pair = (id: string, from: string, to: string, explain: string): Rule => ({id, re: r(from.replace(/ /g, "\\s+")), fix: m => matchCase(m[0], to), explain});
function matchCase(found: string, to: string) {return found[0] && found[0] !== found[0].toLocaleLowerCase() ? to[0].toLocaleUpperCase() + to.slice(1) : to;}
const V = "[aeiouàâäéèêëîïôöùûüœæh]";

const RULES: Partial<Record<Language, Rule[]>> = {
  fr: [
    pair("fr-de-le", "de le", "du", "In French, de + le contracts to du."),
    pair("fr-de-les", "de les", "des", "In French, de + les contracts to des."),
    pair("fr-a-le", "à le", "au", "In French, à + le contracts to au."),
    pair("fr-a-les", "à les", "aux", "In French, à + les contracts to aux."),
    pair("fr-si-il", "si il", "s'il", "In French, si elides before il/ils: s'il."),
    pair("fr-si-ils", "si ils", "s'ils", "In French, si elides before il/ils: s'ils."),
    {id: "fr-elision", re: new RegExp(W + "(je|me|te|se|le|la|de|ne|que|ce)\\s+(" + V + "[\\p{L}]*)", "giu"),
      fix: m => matchCase(m[1], m[1].toLocaleLowerCase().replace(/[ea]$/u, "") + "'") + m[2], explain: "In French, short words such as je, le, la, de, ne, que and ce elide before a vowel or mute h (j'ai, l'ami, c'est). Some words beginning with h (aspirate h) are exceptions."},
  ],
  es: [
    pair("es-de-el", "de el", "del", "In Spanish, de + el contracts to del (but not before the pronoun él)."),
    pair("es-a-el", "a el", "al", "In Spanish, a + el contracts to al (but not before the pronoun él)."),
    {id: "es-question-mark", re: /(?<=^|[.!?]\s+)([^¿¡.!?]{3,})\?/gu, fix: m => "¿" + m[1].trim() + "?", explain: "Spanish questions open with ¿ as well as closing with ?."},
  ],
  pt: [
    pair("pt-de-o", "de o", "do", "In Portuguese, de + o contracts to do."), pair("pt-de-a", "de a", "da", "In Portuguese, de + a contracts to da."),
    pair("pt-em-o", "em o", "no", "In Portuguese, em + o contracts to no."), pair("pt-em-a", "em a", "na", "In Portuguese, em + a contracts to na."),
    pair("pt-de-os", "de os", "dos", "In Portuguese, de + os contracts to dos."), pair("pt-em-os", "em os", "nos", "In Portuguese, em + os contracts to nos."),
  ],
  it: [
    pair("it-di-il", "di il", "del", "In Italian, di + il contracts to del."), pair("it-a-il", "a il", "al", "In Italian, a + il contracts to al."),
    pair("it-in-il", "in il", "nel", "In Italian, in + il contracts to nel."), pair("it-su-il", "su il", "sul", "In Italian, su + il contracts to sul."),
    pair("it-di-la", "di la", "della", "In Italian, di + la contracts to della."), pair("it-in-la", "in la", "nella", "In Italian, in + la contracts to nella."),
  ],
  en: [
    {id: "en-a-an", re: new RegExp(W + "(a)\\s+((?:a|e|i|o)[\\p{L}]*)", "giu"), fix: m => matchCase(m[1], "an") + " " + m[2], explain: "In English, use an before a vowel sound (an apple, an idea)."},
    {id: "en-an-a", re: new RegExp(W + "(an)\\s+((?![aeiouh])[b-df-hj-np-tv-z][\\p{L}]*)", "giu"), fix: m => matchCase(m[1], "a") + " " + m[2], explain: "In English, use a before a consonant sound (a book, a car)."},
    {id: "en-i-lower", re: new RegExp(W + "i" + E + "(?!\\.)", "gu"), fix: () => "I", explain: "The English pronoun I is always written with a capital letter."},
  ],
  de: [
    pair("de-in-dem", "in dem", "im", "In German, in + dem usually contracts to im (unless dem is stressed as a demonstrative)."),
    pair("de-an-dem", "an dem", "am", "In German, an + dem usually contracts to am (unless dem is stressed as a demonstrative)."),
  ],
  nl: [{id: "nl-het-de", re: r("de het"), fix: () => "het", explain: "Dutch nouns take either de or het, not both."}],
};

// Grammatical repetitions (reflexive "nous nous", "had had", "dat dat", "die die") are not errors.
const LEGIT_REPEATS = new Set(["nous","vous","had","that","dat","die","das","der","sie","que","che","se","si","ne"]);
function repeatedWord(text: string): GrammarFinding[] {
  const out: GrammarFinding[] = [], re = /(?<![\p{L}\p{M}])([\p{L}\p{M}]+)\s+\1(?![\p{L}\p{M}])/giu; let m;
  while ((m = re.exec(text))) if (m[1].length > 1 && !LEGIT_REPEATS.has(m[1].toLocaleLowerCase())) out.push({ruleId: "repeated-word", start: m.index, end: m.index + m[0].length, found: m[0], suggestion: m[1], explanation: "The word “" + m[1] + "” is repeated.", source: "rule"});
  return out;
}

const EN_EXCEPTIONS = /^(one|once|uni|use|usu|eu|hour|honest|honou?r|heir|ewe|euro)/iu;
export function ruleFindings(text: string, language: Language): GrammarFinding[] {
  if (typeof text !== "string" || !text.trim() || text.length > 600) return [];
  const findings: GrammarFinding[] = [];
  for (const rule of RULES[language] ?? []) {
    rule.re.lastIndex = 0; let m: RegExpExecArray | null;
    while ((m = rule.re.exec(text))) {
      if (rule.id === "en-a-an" && EN_EXCEPTIONS.test(m[2])) continue;
      if ((rule.id === "en-an-a" || rule.id === "en-a-an") && /^\p{Lu}{2,}/u.test(m[2])) continue; // acronyms: sound not decidable from spelling
      if (rule.id === "fr-elision" && /^h/iu.test(m[2])) continue; // aspirate-h words cannot be decided safely
      if ((rule.id === "es-de-el" || rule.id === "es-a-el") && /él/u.test(m[0])) continue;
      const start = m.index + (m[0].length - m[0].trimStart().length);
      findings.push({ruleId: rule.id, start, end: m.index + m[0].length, found: m[0].trim(), suggestion: rule.fix(m), explanation: rule.explain, source: "rule"});
    }
  }
  findings.push(...repeatedWord(text));
  return findings.sort((a, b) => a.start - b.start);
}

export type WordEdit = {op: "keep" | "replace" | "insert" | "delete"; from?: string; to?: string};
/** Word-level edit script between the learner text and a proposed correction. */
export function wordDiff(a: string, b: string): WordEdit[] {
  const x = a.trim().split(/\s+/u).filter(Boolean), y = b.trim().split(/\s+/u).filter(Boolean);
  const n = x.length, m = y.length, D = Array.from({length: n + 1}, (_, i) => Array.from({length: m + 1}, (_, j) => i === 0 ? j : j === 0 ? i : 0));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
  const out: WordEdit[] = []; let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)) {out.push(x[i - 1] === y[j - 1] ? {op: "keep", from: x[i - 1]} : {op: "replace", from: x[i - 1], to: y[j - 1]}); i--; j--;}
    else if (i > 0 && D[i][j] === D[i - 1][j] + 1) {out.push({op: "delete", from: x[i - 1]}); i--;}
    else {out.push({op: "insert", to: y[j - 1]}); j--;}
  }
  return out.reverse();
}

export type ContextualFeedback = {findings: GrammarFinding[]; modelEdits: WordEdit[] | null; summary: string[]};
/**
 * Combine feedback for one learner turn. `semanticScore` is the MiniLM cosine between the learner reply
 * and the curriculum reference for the turn (context fit); thresholds are provisional, not calibrated.
 */
export function contextualFeedback(input: {language: Language; text: string; reference?: string; semanticScore?: number | null; modelCorrection?: string | null}): ContextualFeedback {
  const {language, text} = input, findings = ruleFindings(text, language), summary: string[] = [];
  if (input.reference) {
    const ref = exampleFeedback(text, input.reference, language);
    if (ref.kind === "orthography") findings.push({ruleId: "reference-diacritics", start: 0, end: text.length, found: text, suggestion: input.reference, explanation: ref.message, source: "reference"});
    if (ref.kind === "match") summary.push("Matches the curriculum reference for this turn.");
  }
  if (typeof input.semanticScore === "number" && Number.isFinite(input.semanticScore)) {
    if (input.semanticScore < 0.35) findings.push({ruleId: "context-fit", start: 0, end: text.length, found: text, suggestion: input.reference ?? "", explanation: "Your reply may not fit this point in the conversation (low similarity to the expected function). Check what the partner asked.", source: "context"});
    else summary.push("Your reply fits the conversational function of this turn (provisional similarity check).");
  }
  let modelEdits: WordEdit[] | null = null;
  if (typeof input.modelCorrection === "string" && input.modelCorrection.trim() && input.modelCorrection.length <= 600) {
    const edits = wordDiff(text, input.modelCorrection);
    if (edits.some(e => e.op !== "keep") && edits.filter(e => e.op !== "keep").length <= Math.max(3, Math.ceil(edits.length * 0.6))) modelEdits = edits;
    else if (edits.some(e => e.op !== "keep")) summary.push("The model proposed a rewrite too different from your sentence to show as a correction.");
  }
  if (!findings.length && !modelEdits) summary.push("No rule-based issues detected. This is not a complete grammar check.");
  return {findings, modelEdits, summary};
}
