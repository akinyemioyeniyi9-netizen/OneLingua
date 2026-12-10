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

// Only explicit anaphoric follow-ups may inherit a previously grounded question.
// Arbitrary new questions must be evaluated independently.
export function contextualTutorQuery(question:string,previous?:{question:string;sourceId:string},allowedIds:readonly string[]=[]):string {
 const q=question.trim();
 if(!previous||!allowedIds.includes(previous.sourceId)||!previous.question.trim())return q;
 if(!/^(?:what does (?:it|that|this) mean|what about (?:it|that|this)|can you explain (?:it|that|this)|explain (?:it|that|this)|could you repeat (?:it|that|this)|say (?:it|that|this) again|please explain|why)[?.!]?$/iu.test(q))return q;
 return (previous.question.trim()+" "+q).slice(0,500);
}
