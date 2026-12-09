// Local engineering PDF specifications, derived from the same shared master and localisation.
// Not a release authorisation; only draft text activities. No learner data accepted.
import {parsePair} from "./learning.ts";
import {compose} from "./production-model.ts";
import {targetStarterMaster,directedStarterLocalisation} from "./multilingual-starters.ts";
import {everydayMaster,everydayLocalisation} from "./everyday-production.ts";
import {readingLesson} from "./context-reading.ts";
import {DRAFT_ITEMS,DRAFT_LESSONS,DRAFT_TRACK} from "./course-draft.ts";
export const STARTER_PDF_TYPES=["phrase-guide","workbook","answer-key"] as const;
export const FOUNDATIONS_PDF_TYPES=["coursebook","vocabulary-guide","grammar-guide","phonetics-guide","reading-collection","revision-guide","assessment-practice","foundations-answer-key"] as const;
export const DRAFT_PDF_TYPES=[...STARTER_PDF_TYPES,...FOUNDATIONS_PDF_TYPES] as const;
type PdfItem={id:string;meaning:string;example:string|null;title?:string;teaching?:string;passage?:string;answers?:readonly string[];lesson?:string;};

export type DraftPdfType=typeof DRAFT_PDF_TYPES[number];
export function draftPdfSpec(instruction:unknown,target:unknown,level:unknown,type:unknown){
 const pair=parsePair(instruction,target);
 if(!pair||(level!=="Pre-A1"&&level!=="A1"&&level!=="A2"&&level!=="B1")||!DRAFT_PDF_TYPES.some(t=>t===type))return null;
 const resourceType=type as DraftPdfType;
 if(level==="A2"||level==="B1"){
  if(resourceType!=="reading-collection"&&resourceType!=="foundations-answer-key")return null;
  const lesson=readingLesson(pair.instruction,pair.target,level);if(!lesson)return null;
  const items:PdfItem[]=lesson.items.map(i=>({id:i.id,meaning:i.question,example:null,passage:i.passage,...(resourceType==="foundations-answer-key"?{answers:[i.modelAnswer],teaching:i.translation}:{})}));
  return {key:"draft-"+pair.instruction+"-"+pair.target+"-"+level+"-"+resourceType,pair,level,type:resourceType,masterVersion:lesson.version,localisationVersion:lesson.version,variety:targetStarterMaster(pair.target).variety,sourceVariety:targetStarterMaster(pair.instruction).variety,items,status:"draft-not-reviewed" as const};
 }
 if(FOUNDATIONS_PDF_TYPES.some(t=>t===resourceType)){
  if(pair.instruction!=="en"||pair.target!=="fr")return null;
  const lessons=DRAFT_LESSONS.filter(l=>l.level===level);
  const selected=DRAFT_ITEMS.filter(i=>lessons.some(l=>l.id===i.lesson)&&i.objective.skill!=="listening");
  const filter:Partial<Record<DraftPdfType,string>>={"vocabulary-guide":"vocabulary","grammar-guide":"grammar","phonetics-guide":"phonetics","reading-collection":"reading"};
  const skill=filter[resourceType];
  const isAssessment=resourceType==="assessment-practice",isKey=resourceType==="foundations-answer-key";
  const items:PdfItem[]=selected.filter(i=>!skill||i.objective.skill===skill).map(i=>({id:i.id,lesson:i.lesson,title:lessons.find(l=>l.id===i.lesson)!.title+" / "+i.title,meaning:i.activity.instruction,example:null,...(!isAssessment&&!isKey?{teaching:i.teaching}:{}),...(isKey?{answers:i.activity.rubric?.variants??[]}:{} )}));
  if(!items.length)return null;
  return {key:"draft-en-fr-"+level+"-"+resourceType,pair,level,type:resourceType,masterVersion:"foundations-"+DRAFT_TRACK.version,localisationVersion:"en-fr-"+DRAFT_TRACK.version,variety:"Standard French (draft examples)",sourceVariety:"English (draft explanations)",items,status:"draft-not-reviewed" as const};
 }
 const master=level==="Pre-A1"?targetStarterMaster(pair.target):everydayMaster(pair.target);
 const local=level==="Pre-A1"?directedStarterLocalisation(pair):everydayLocalisation(pair);
 const assembled=compose(master,local);if(!assembled)return null;
 return {key:"draft-"+pair.instruction+"-"+pair.target+"-"+level+"-"+resourceType,pair,level,type:resourceType,masterVersion:assembled.masterVersion,localisationVersion:assembled.localisationVersion,variety:master.variety,sourceVariety:level==="Pre-A1"?targetStarterMaster(pair.instruction).variety:everydayMaster(pair.instruction).variety,items:assembled.items.map(({master:m,local:l}):PdfItem=>({id:m.id,meaning:l.meaning,example:resourceType==="workbook"?null:m.targetExample})),status:"draft-not-reviewed" as const};
}
export type DraftPdfSpec=NonNullable<ReturnType<typeof draftPdfSpec>>;
const escape=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
export function draftPdfHtml(s:DraftPdfSpec){
 const titles:Record<DraftPdfType,string>={"phrase-guide":"Phrase guide","workbook":"Practice workbook","answer-key":"Separate answer key","coursebook":"Foundations coursebook (draft extract)","vocabulary-guide":"Vocabulary guide","grammar-guide":"Grammar guide","phonetics-guide":"Phonetics guide","reading-collection":"Reading practice collection","revision-guide":"Revision guide","assessment-practice":"Uncalibrated practice assessment","foundations-answer-key":"Foundations answer key"};
 const title=titles[s.type];
 const extended=FOUNDATIONS_PDF_TYPES.some(t=>t===s.type);
 const items=s.items.map((item,i)=>`<section><h2>${i+1}. ${escape(item.title??(item.passage?"Reading passage":"Expression"))}</h2>${item.passage?`<p class="target" lang="${s.pair.target}" dir="auto">${escape(item.passage)}</p>`:""}${item.teaching?`<p lang="${s.pair.instruction}" dir="auto">${escape(item.teaching)}</p>`:""}<p lang="${s.pair.instruction}" dir="auto">${escape(item.meaning)}</p>${item.answers?`<p><strong>Draft model responses:</strong> <span lang="${s.pair.instruction}" dir="auto">${item.answers.map(escape).join(" / ")}</span></p>`:item.example===null?'<p class="answer-line" aria-label="Blank space for written response">________________________________</p>':`<p class="target" lang="${s.pair.target}" dir="auto">${escape(item.example)}</p>`}</section>`).join("");
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>OneLingua | ${title}</title><style>
 @page{size:A4;margin:16mm 18mm 18mm}*{box-sizing:border-box}body{margin:0;color:#1a2033;background:#fff;font:12pt/1.5 "Noto Sans",sans-serif}header{border-bottom:2pt solid #4053a4;padding-bottom:10pt;margin-bottom:14pt}h1{font-size:23pt;line-height:1.2;margin:8pt 0;color:#242c5d}h2{font-size:11pt;margin:0 0 4pt;color:#3c4271}p{margin:4pt 0;overflow-wrap:anywhere}section{break-inside:avoid;padding:7pt 0;border-bottom:0.5pt solid #bcc2d3} .target{font-size:15pt;font-weight:500} .small{font-size:9pt;color:#414656} .warning{font-weight:bold;color:#7c2630} .answer-line{padding-top:8pt;color:#4a5060} [lang=ar]{font-family:"Noto Sans Arabic","Noto Sans",sans-serif}[lang=hi]{font-family:"Noto Sans Devanagari","Noto Sans",sans-serif}[lang=ja]{font-family:"Noto Sans CJK JP",sans-serif}[lang=zh]{font-family:"Noto Sans CJK SC",sans-serif}[lang=ko]{font-family:"Noto Sans CJK KR",sans-serif}
 </style></head><body><header><p><strong>OneLingua</strong> | One world. Every language.</p><p class="warning">LOCAL DRAFT · NOT REVIEWED · NOT A COMPLETE COURSE</p><h1>${title}</h1><p>${s.pair.instruction} → ${s.pair.target} · ${s.level}</p><p class="small">Master ${escape(s.masterVersion)} | Localisation ${escape(s.localisationVersion)}</p></header><main><p>${(s.level==="A2"||s.level==="B1")?(s.type==="foundations-answer-key"?"Compare the model response and translation.":"Read each passage and respond to the question. The model answer and translation are separate."):extended?(s.type==="assessment-practice"?"Answer without the teaching notes. This is uncalibrated recall practice, not independent CEFR assessment.":s.type==="foundations-answer-key"?"Accepted draft responses from the existing interactive rubric.": "Study the original teaching notes and practise the associated text tasks."):s.type==="workbook"?"Write the target expression in the blank space. The answer key is a separate resource.":"Compare these context-specific draft expressions. Other valid forms may exist."}</p><p class="small">Instruction variety: ${escape(s.sourceVariety)}. Target variety: ${escape(s.variety)}.</p>${items}<p class="small">Supplementary text practice only. No listening, speaking or proficiency credit. Original draft examples; review pending. No Council of Europe descriptor text reproduced.</p></main></body></html>`;
}
