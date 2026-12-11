// Restricted semantic retrieval candidate. Thresholds require calibration before release.
export const LOCAL_MODEL="Xenova/paraphrase-multilingual-MiniLM-L12-v2";
export const MIN_SIMILARITY=0.55;
export function rankTutorEvidence(scores:readonly number[],ids:readonly string[]):string[]{
 if(scores.length!==ids.length||!scores.length||new Set(ids).size!==ids.length||scores.some(s=>!Number.isFinite(s)||s< -1.0001||s>1.0001))return [];
 const ranked=scores.map((score,i)=>({score,id:ids[i]})).sort((a,b)=>b.score-a.score);
 return ranked[0].score>=MIN_SIMILARITY?[ranked[0].id]:[];
}
export function cosine(a:readonly number[],b:readonly number[]):number{
 if(!a.length||a.length!==b.length)return NaN;
 let dot=0,aa=0,bb=0;for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];}
 return aa>0&&bb>0?dot/Math.sqrt(aa*bb):NaN;
}

// Draft explicit follow-up forms, not a general conversation model.
const FOLLOW_UP_FORMS=new Set(["que veut dire cela","pouvez-vous expliquer cela","qué significa eso","puedes explicarlo","was bedeutet das","kannst du das erklären","o que isso significa","pode explicar isso","che cosa significa","puoi spiegarlo","这是什么意思","能解释一下吗","どういう意味ですか","説明してください","무슨 뜻인가요","설명해 주세요","ماذا يعني ذلك","هل يمكنك شرح ذلك","इसका क्या मतलब है","क्या आप इसे समझा सकते हैं","kí ni ìtumọ̀ rẹ̀","ṣé o lè ṣàlàyé rẹ̀","hiyo ina maana gani","unaweza kueleza hilo","me hakan yake nufi","za ka iya bayyana hakan","gịnị ka nke ahụ pụtara","ị nwere ike ịkọwa ya","что это значит","можете объяснить это","bu ne demek","bunu açıklayabilir misiniz","wat betekent dat","kun je dat uitleggen","co to znaczy","czy możesz to wyjaśnić","ce înseamnă asta","poți explica asta"]);
function isMultilingualFollowUp(q:string):boolean{return FOLLOW_UP_FORMS.has(q.normalize("NFC").toLowerCase().replace(/^[¿¡]+|[?.!؟。？！]+$/gu,"").trim());}
// Only explicit anaphoric follow-ups may inherit a previously grounded question.
// Arbitrary new questions must be evaluated independently.
export function contextualTutorQuery(question:string,previous?:{question:string;sourceId:string},allowedIds:readonly string[]=[]):string {
 const q=question.trim();
 if(!previous||!allowedIds.includes(previous.sourceId)||!previous.question.trim())return q;
 if(!isMultilingualFollowUp(q)&&!/^(?:what does (?:it|that|this) mean|what about (?:it|that|this)|can you explain (?:it|that|this)|explain (?:it|that|this)|could you repeat (?:it|that|this)|say (?:it|that|this) again|please explain|why)[?.!]?$/iu.test(q))return q;
 return (previous.question.trim()+" "+q).slice(0,500);
}

// B4-DEF-001 (hosted UAT): a meaning question such as "What does Olá mean?" wraps the term in English
// framing that dilutes its sentence embedding. The quoted term is returned as an extra, uncached query
// view; the worker scores max(question, term) against each source. Anaphora ("it", "that") is left to
// contextualTutorQuery. Short terms only, so arbitrary instructions are never promoted to a query view.
const MEANING_FORMS=[
 /^what\s+does\s+(.+?)\s+mean$/iu,
 /^what\s+is\s+the\s+meaning\s+of\s+(.+)$/iu,
 /^what's\s+the\s+meaning\s+of\s+(.+)$/iu,
 /^(?:the\s+)?meaning\s+of\s+(.+)$/iu,
 /^what\s+is\s+(.+?)\s+in\s+english$/iu,
 /^translate\s+(.+)$/iu,
];
const ANAPHORA=/^(?:it|that|this|these|those|them)$/iu;
export function tutorQuestionFocus(question:string):string|null{
 if(typeof question!=="string"||question.length>200)return null;
 const q=question.normalize("NFC").trim().replace(/[?.!؟。？！]+$/gu,"").trim();
 for(const form of MEANING_FORMS){
  const m=form.exec(q);if(!m)continue;
  const term=m[1].trim().replace(/^["“”'‘’«»「『]+|["“”'‘’«»」』]+$/gu,"").trim();
  if(!term||ANAPHORA.test(term)||term.length>60||term.split(/\s+/u).length>5||term===q)return null;
  return term;
 }
 return null;
}
