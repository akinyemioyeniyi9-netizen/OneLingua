// B4-DEF-003: deterministic language identification for the 20 approved languages.
// Provider replies are checked before display, so a reply in the wrong language (for example
// Portuguese for a Spanish learner, or English for a Hausa learner) is withheld instead of shown.
// Script decides non-Latin languages. Latin-script languages are scored by distinctive function
// words and letters. The result is "uncertain" when evidence is weak: short replies are never
// rejected on a guess, only on clear contrary evidence.
import {LANGUAGES, type Language} from "./learning.ts";

type Profile = {words: readonly string[]; letters?: RegExp};
// Short, high-frequency function words that are distinctive for each language. Words shared by
// several languages ("a", "e", "de", "la") are deliberately left out or kept where they still
// discriminate in combination.
const LATIN: Partial<Record<Language, Profile>> = {
  en: {words: ["the","and","you","your","is","are","what","how","this","that","with","have","do","does","it","to","of","in","my","i","we","they","can","would","please","thank","hello","today","where","yes","not"]},
  fr: {words: ["le","les","et","est","vous","tu","je","nous","une","des","du","au","aux","pas","que","qui","avec","pour","dans","ce","cette","bonjour","merci","oui","comment","où","mais","très","suis","êtes","ça"], letters: /[çœèêëàâîïûù]/u},
  es: {words: ["el","los","las","y","es","usted","tú","yo","una","unos","del","al","que","con","para","por","en","muy","pero","hola","gracias","sí","cómo","dónde","qué","está","estás","soy","eres","hay","también"], letters: /[ñ¿¡]/u},
  de: {words: ["der","die","das","und","ist","sie","ich","du","wir","ein","eine","nicht","mit","für","auf","auch","wie","was","wo","bitte","danke","ja","nein","guten","tag","bin","bist","haben","sehr","gut"], letters: /[äöüß]/u},
  pt: {words: ["o","os","as","e","é","você","eu","nós","um","uma","do","da","dos","das","no","na","não","com","para","que","muito","obrigado","obrigada","olá","sim","como","onde","está","tudo","bem","também"], letters: /[ãõç]/u},
  it: {words: ["il","lo","gli","e","è","lei","io","noi","un","uno","una","del","della","di","non","con","per","che","molto","grazie","ciao","buongiorno","sì","come","dove","sono","sei","anche","bene","questo"]},
  nl: {words: ["de","het","een","en","is","ik","jij","je","u","wij","niet","met","voor","op","van","dat","wat","hoe","waar","ja","nee","dank","goedemorgen","hallo","ben","bent","zijn","ook","goed","heel"], letters: /ij/u},
  pl: {words: ["i","jest","nie","się","to","ja","ty","pan","pani","my","w","z","na","do","że","jak","gdzie","co","tak","dziękuję","dzień","dobry","cześć","proszę","bardzo","jestem","jesteś","też","czy"], letters: /[ąęłńśźżć]/u},
  ro: {words: ["și","este","nu","eu","tu","dumneavoastră","noi","un","o","în","cu","pentru","că","ce","cum","unde","da","mulțumesc","bună","ziua","foarte","sunt","ești","și","mai","bine","acesta"], letters: /[ăâîșțşţ]/u},
  tr: {words: ["ve","bir","bu","ben","sen","siz","biz","değil","için","ile","ne","nasıl","nerede","evet","hayır","teşekkürler","teşekkür","merhaba","günaydın","çok","iyi","var","yok","mı","mi","musunuz","misiniz","de","da"], letters: /[ğışçöü]/u},
  sw: {words: ["na","ni","wa","ya","za","kwa","katika","mimi","wewe","sisi","habari","asante","sana","ndiyo","hapana","jambo","karibu","nzuri","gani","wapi","je","hii","hiyo","yako","yangu","leo","tafadhali","pia","sijambo","au","kula","kunywa","chai","kahawa","asubuhi","jina","lako","langu","nini","vizuri","unapenda","ninapenda","unaitwa","ninaitwa","mtu","watu","kesho","jana","sasa","bado","kidogo","rafiki","chakula","maji","nyumbani","shule","nina","una","ana","tuna"]},
  yo: {words: ["ẹ","ni","ti","kí","ó","mo","o","àwa","wọn","jẹ́","sí","fún","pẹ̀lú","bẹ́ẹ̀ni","rárá","ẹ̀kú","ẹ","ṣé","dáadáa","báwo","ibo","kí","ni","àárọ̀","ọ̀rẹ́"], letters: /[ẹọṣ\u0323]/u},
  ha: {words: ["da","ne","ce","na","ta","ina","kana","kina","muna","suna","ba","ga","a","kai","ke","mu","su","yaya","ina","sannu","nagode","godiya","eh","a'a","lafiya","kalau","yau","wannan","don","shi","ita","kake","kike","menene","mene","sunanka","sunanki","sunana","shin","kuma","zan","wane","wace","yaushe","barka","haka"], letters: /[ɓɗƙƴ]/u},
  ig: {words: ["na","nke","ka","bụ","m","ị","anyị","ha","gị","kedu","ndewo","daalụ","ee","mba","ọ","dị","mma","ebe","gịnị","biko","ụtụtụ","ọma","nnọọ","maka"], letters: /[ịọụṅ]/u},
};
const SCRIPT_LANGS: Partial<Record<Language, RegExp>> = {
  ja: /[\p{Script=Hiragana}\p{Script=Katakana}]/u, ko: /\p{Script=Hangul}/u, ar: /\p{Script=Arabic}/u,
  hi: /\p{Script=Devanagari}/u, ru: /\p{Script=Cyrillic}/u,
};

export type LanguageGuess = {language: Language | null; confidence: number; scores: Partial<Record<Language, number>>};

function tokens(text: string): string[] {
  return text.normalize("NFC").toLowerCase().split(/[^\p{L}\p{M}']+/u).filter(Boolean);
}

export function identifyLanguage(text: string): LanguageGuess {
  const letters = [...text.normalize("NFC")].filter(c => /\p{L}/u.test(c));
  if (!letters.length) return {language: null, confidence: 0, scores: {}};
  const share = (re: RegExp) => letters.filter(c => re.test(c)).length / letters.length;
  // Non-Latin scripts. Japanese is any kana; Chinese is Han without kana.
  const kana = share(SCRIPT_LANGS.ja!), han = share(/\p{Script=Han}/u);
  if (kana > 0.05) return {language: "ja", confidence: Math.min(1, kana + han), scores: {ja: kana + han}};
  if (han > 0.5) return {language: "zh", confidence: han, scores: {zh: han}};
  for (const lang of ["ko", "ar", "hi", "ru"] as const) {
    const s = share(SCRIPT_LANGS[lang]!);
    if (s > 0.5) return {language: lang, confidence: s, scores: {[lang]: s}};
  }
  if (share(/\p{Script=Latin}/u) < 0.5) return {language: null, confidence: 0, scores: {}};
  const words = tokens(text);
  const scores: Partial<Record<Language, number>> = {};
  for (const [lang, profile] of Object.entries(LATIN) as [Language, Profile][]) {
    const set = new Set(profile.words);
    let s = words.filter(w => set.has(w)).length;
    if (profile.letters) s += Math.min(3, [...text.normalize("NFC").toLowerCase().matchAll(new RegExp(profile.letters.source, "gu"))].length) * 0.75;
    scores[lang] = s;
  }
  const ranked = (Object.entries(scores) as [Language, number][]).sort((a, b) => b[1] - a[1]);
  const [best, second] = ranked;
  if (!best || best[1] < 1.5) return {language: null, confidence: 0, scores};
  const margin = best[1] - (second?.[1] ?? 0);
  const confidence = Math.max(0, Math.min(1, margin / Math.max(2, best[1])));
  return {language: confidence >= 0.25 ? best[0] : null, confidence, scores};
}

/** "mismatch" only when another language is identified with confidence and the target scores
 * clearly lower; otherwise "match" or "uncertain". */
export function languageCheck(text: string, target: Language): "match" | "mismatch" | "uncertain" {
  if (!LANGUAGES.includes(target)) return "mismatch";
  const g = identifyLanguage(text);
  if (g.language === target) return "match";
  // Han characters are shared by Chinese and Japanese; a kana-free Japanese reply is rare but possible.
  if (target === "ja" && g.language === "zh") return "uncertain";
  if (!g.language) {
    // Target-script presence for non-Latin targets.
    const re = SCRIPT_LANGS[target] ?? (target === "zh" ? /\p{Script=Han}/u : null);
    if (re && ![...text].some(c => re.test(c))) return /\p{L}/u.test(text) ? "mismatch" : "uncertain";
    return "uncertain";
  }
  const targetScore = g.scores[target] ?? 0, bestScore = g.scores[g.language] ?? 0;
  if (targetScore >= bestScore * 0.6 && targetScore >= 1.5) return "uncertain";
  return "mismatch";
}
