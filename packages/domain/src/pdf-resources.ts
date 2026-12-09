// Local engineering PDF specifications, derived from the same shared master and localisation.
// Not a release authorisation; only draft text activities. No learner data accepted.
import {parsePair} from "./learning.ts";
import {compose} from "./production-model.ts";
import {targetStarterMaster,directedStarterLocalisation} from "./multilingual-starters.ts";
import {everydayMaster,everydayLocalisation} from "./everyday-production.ts";
import {readingLesson,isReadingLevel} from "./context-reading.ts";
import {DRAFT_ITEMS,DRAFT_LESSONS,DRAFT_TRACK} from "./course-draft.ts";
import {studyExtract} from "./resource-extracts.ts";
import {FOUNDATION_TRANSFER,TRANSFER_VERSION} from "./foundation-transfer.ts";
export const STARTER_PDF_TYPES=["phrase-guide","workbook","answer-key"] as const;
export const FOUNDATIONS_PDF_TYPES=["coursebook","vocabulary-guide","grammar-guide","phonetics-guide","reading-collection","revision-guide","assessment-practice","foundations-answer-key"] as const;
export const DRAFT_PDF_TYPES=[...STARTER_PDF_TYPES,...FOUNDATIONS_PDF_TYPES] as const;
type PdfItem={id:string;meaning:string;example:string|null;title?:string;teaching?:string;passage?:string;answers?:readonly string[];lesson?:string;note?:string;extraTarget?:string;extraMeaning?:string;};

export type DraftPdfType=typeof DRAFT_PDF_TYPES[number];
export function draftPdfSpec(instruction:unknown,target:unknown,level:unknown,type:unknown){
 const pair=parsePair(instruction,target);
 if(!pair||(level!=="Pre-A1"&&level!=="A1"&&!isReadingLevel(level))||!DRAFT_PDF_TYPES.some(t=>t===type))return null;
 const resourceType=type as DraftPdfType;
 const advanced=isReadingLevel(level),legacy=pair.instruction==="en"&&pair.target==="fr";
 const needsExtract=advanced?["phrase-guide","vocabulary-guide","grammar-guide","phonetics-guide"].includes(resourceType):!legacy&&["reading-collection","grammar-guide","phonetics-guide"].includes(resourceType);
 if(needsExtract){
  const study=studyExtract(pair.instruction,pair.target,level);if(!study)return null;
  let items:PdfItem[];
  if(resourceType==="phrase-guide")items=[{id:"study-expression-1",meaning:study.first.meaning,example:study.first.target},{id:"study-expression-2",meaning:study.second.meaning,example:study.second.target}];
  else if(resourceType==="vocabulary-guide")items=[{id:"study-word",meaning:study.word.meaning,example:study.word.target,extraTarget:study.first.target,extraMeaning:study.first.meaning}];
  else if(resourceType==="grammar-guide")items=[{id:"study-grammar",meaning:study.first.meaning,example:study.first.target,extraTarget:study.second.target,extraMeaning:study.second.meaning,note:study.grammarNote}];
  else if(resourceType==="phonetics-guide")items=[{id:"study-sound",meaning:study.first.meaning,example:study.sound.target,note:study.sound.note,extraTarget:study.first.target,extraMeaning:study.first.meaning}];
  else if(study.reading)items=[{id:"study-reading",meaning:study.reading.question,example:null,passage:study.reading.passage}];else return null;
  return {key:"draft-"+pair.instruction+"-"+pair.target+"-"+level+"-"+resourceType,pair,level,type:resourceType,masterVersion:study.version,localisationVersion:study.version,variety:targetStarterMaster(pair.target).variety,sourceVariety:targetStarterMaster(pair.instruction).variety,items,status:"draft-not-reviewed" as const};
 }
 if(isReadingLevel(level)){
  if(!(["reading-collection","foundations-answer-key","coursebook","revision-guide","assessment-practice","workbook","answer-key"] as DraftPdfType[]).includes(resourceType))return null;
  const lesson=readingLesson(pair.instruction,pair.target,level);if(!lesson)return null;
  const study=resourceType==="coursebook"||resourceType==="revision-guide",key=resourceType==="foundations-answer-key"||resourceType==="answer-key";
  const items:PdfItem[]=lesson.items.map(i=>({id:i.id,meaning:i.question,example:null,passage:i.passage,...(study||key?{answers:[i.modelAnswer],teaching:i.translation}:{})}));
  return {key:"draft-"+pair.instruction+"-"+pair.target+"-"+level+"-"+resourceType,pair,level,type:resourceType,masterVersion:lesson.version,localisationVersion:lesson.version,variety:targetStarterMaster(pair.target).variety,sourceVariety:targetStarterMaster(pair.instruction).variety,items,status:"draft-not-reviewed" as const};
 }
 if(FOUNDATIONS_PDF_TYPES.some(t=>t===resourceType)&&pair.instruction==="en"&&pair.target==="fr"){
  const lessons=DRAFT_LESSONS.filter(l=>l.level===level);
  const selected=DRAFT_ITEMS.filter(i=>lessons.some(l=>l.id===i.lesson)&&i.objective.skill!=="listening");
  const filter:Partial<Record<DraftPdfType,string>>={"vocabulary-guide":"vocabulary","grammar-guide":"grammar","phonetics-guide":"phonetics","reading-collection":"reading"};
  const skill=filter[resourceType];
  const isAssessment=resourceType==="assessment-practice",isKey=resourceType==="foundations-answer-key";
  const items:PdfItem[]=selected.filter(i=>!skill||i.objective.skill===skill).map(i=>({id:i.id,lesson:i.lesson,title:lessons.find(l=>l.id===i.lesson)!.title+" / "+i.title,meaning:i.activity.instruction,example:null,...(!isAssessment&&!isKey?{teaching:i.teaching}:{}),...(isKey?{answers:i.activity.rubric?.variants??[]}:{} )}));
  const includeTransfer=["coursebook","revision-guide","assessment-practice","foundations-answer-key"].includes(resourceType);
  if(includeTransfer)for(const row of FOUNDATION_TRANSFER.filter(r=>r.level===level)){
   const models=resourceType!=="assessment-practice";
   items.push({id:row.lesson+"-self-check-assessment",lesson:row.lesson,title:row.title+" / Assessment self-check",meaning:row.assessment,example:null,...(models?{answers:[row.assessmentModel]}:{})});
   items.push({id:row.lesson+"-self-check-transfer",lesson:row.lesson,title:row.title+" / Novel-context transfer",meaning:row.transfer,example:null,...(models?{answers:[row.transferModel],note:row.criterion}:{})});
  }
  if(!items.length)return null;
  return {key:"draft-en-fr-"+level+"-"+resourceType,pair,level,type:resourceType,masterVersion:"foundations-"+DRAFT_TRACK.version+(includeTransfer?"+"+TRANSFER_VERSION:""),localisationVersion:"en-fr-"+DRAFT_TRACK.version+(includeTransfer?"+"+TRANSFER_VERSION:""),variety:"Standard French (draft examples)",sourceVariety:"English (draft explanations)",items,status:"draft-not-reviewed" as const};
 }
 // Expression-only masters support study and recall resources, not fabricated grammar, phonetics or reading lessons.
 if(!([...STARTER_PDF_TYPES,"coursebook","vocabulary-guide","revision-guide","assessment-practice","foundations-answer-key"] as DraftPdfType[]).includes(resourceType))return null;
 const master=level==="Pre-A1"?targetStarterMaster(pair.target):everydayMaster(pair.target);
 const local=level==="Pre-A1"?directedStarterLocalisation(pair):everydayLocalisation(pair);
 const assembled=compose(master,local);if(!assembled)return null;
 const items:PdfItem[]=assembled.items.map(({master:m,local:l})=>({id:m.id,meaning:l.meaning,example:resourceType==="workbook"||resourceType==="assessment-practice"?null:m.targetExample}));
 const reading=resourceType==="foundations-answer-key"?studyExtract(pair.instruction,pair.target,level)?.reading:null;
 if(reading)items.push({id:"study-reading",meaning:reading.question,example:null,passage:reading.passage,answers:[reading.answer],teaching:reading.translation});
 return {key:"draft-"+pair.instruction+"-"+pair.target+"-"+level+"-"+resourceType,pair,level,type:resourceType,masterVersion:assembled.masterVersion+(reading?"+study-extract-v1":""),localisationVersion:assembled.localisationVersion+(reading?"+study-extract-v1":""),variety:master.variety,sourceVariety:level==="Pre-A1"?targetStarterMaster(pair.instruction).variety:everydayMaster(pair.instruction).variety,items,status:"draft-not-reviewed" as const};
}
export type DraftPdfSpec=NonNullable<ReturnType<typeof draftPdfSpec>>;
const escape=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
export function draftPdfHtml(s:DraftPdfSpec){
 const titles:Record<DraftPdfType,string>={"phrase-guide":"Phrase guide","workbook":"Practice workbook","answer-key":"Separate answer key","coursebook":"Foundations coursebook (draft extract)","vocabulary-guide":"Vocabulary guide","grammar-guide":"Grammar guide","phonetics-guide":"Phonetics guide","reading-collection":"Reading practice collection","revision-guide":"Revision guide","assessment-practice":"Uncalibrated practice assessment","foundations-answer-key":"Foundations answer key"};
 const title=titles[s.type];
 const items=s.items.map((item,i)=>`<section><h2>${i+1}. ${escape(item.title??(item.passage?"Reading passage":s.type==="grammar-guide"?"Grammar contrast":s.type==="phonetics-guide"?"Sound observation":s.type==="vocabulary-guide"?"Contextual vocabulary":"Expression"))}</h2>${item.passage?`<p class="target" lang="${s.pair.target}" dir="auto">${escape(item.passage)}</p>`:""}${item.teaching?`<p lang="${s.pair.instruction}" dir="auto">${escape(item.teaching)}</p>`:""}<p lang="${s.pair.instruction}" dir="auto">${escape(item.meaning)}</p>${item.answers?`<p><strong>Draft model responses:</strong> <span${item.passage?` lang="${s.pair.instruction}"`:""} dir="auto">${item.answers.map(escape).join(" / ")}</span></p>`:item.example===null?'<p class="answer-line">Write your response here:</p><div class="response-space" aria-hidden="true"></div>':`<p class="target" lang="${s.pair.target}" dir="auto">${escape(item.example)}</p>`}${item.extraMeaning?`<p lang="${s.pair.instruction}" dir="auto">${escape(item.extraMeaning)}</p>`:""}${item.extraTarget?`<p class="target" lang="${s.pair.target}" dir="auto">${escape(item.extraTarget)}</p>`:""}${item.note?`<p lang="en"><strong>Draft editorial note (English):</strong> ${escape(item.note)}</p>`:""}</section>`).join("");
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>OneLingua | ${title}</title><style>
 @page{size:A4;margin:16mm 18mm 18mm}*{box-sizing:border-box}body{margin:0;color:#1a2033;background:#fff;font:12pt/1.5 "Noto Sans",sans-serif}header{border-bottom:2pt solid #4053a4;padding-bottom:10pt;margin-bottom:14pt}h1{font-size:23pt;line-height:1.2;margin:8pt 0;color:#242c5d}h2{font-size:11pt;margin:0 0 4pt;color:#3c4271}p{margin:4pt 0;overflow-wrap:anywhere}section{padding:7pt 0;border-bottom:0.5pt solid #bcc2d3} h2{break-after:avoid} p{orphans:2;widows:2} .response-space{min-height:18pt;border-bottom:0.7pt solid #4a5060;margin-bottom:6pt} .target{font-size:15pt;font-weight:500} .small{font-size:9pt;color:#414656} .warning{font-weight:bold;color:#7c2630} .answer-line{padding-top:8pt;color:#4a5060} [lang=ar]{font-family:"Noto Sans Arabic","Noto Sans",sans-serif}[lang=hi]{font-family:"Noto Sans Devanagari","Noto Sans",sans-serif}[lang=ja]{font-family:"Noto Sans CJK JP",sans-serif}[lang=zh]{font-family:"Noto Sans CJK SC",sans-serif}[lang=ko]{font-family:"Noto Sans CJK KR",sans-serif}
 </style></head><body><header><p><strong>OneLingua</strong> | One world. Every language.</p><p class="warning">LOCAL DRAFT · NOT REVIEWED · NOT A COMPLETE COURSE</p><h1>${title}</h1><p>${s.pair.instruction} → ${s.pair.target} · ${s.level}</p><p class="small">Master ${escape(s.masterVersion)} | Localisation ${escape(s.localisationVersion)}</p></header><main><p>${s.masterVersion==="study-extract-v1"?(s.type==="phonetics-guide"?"Study the written sound observation and contextual example. This is not an audio lesson or pronunciation assessment.":s.type==="grammar-guide"?"Compare the two target-language examples with their meanings. The English editorial note is a draft observation, not a translated grammar rule.":s.type==="reading-collection"?"Read the target-language passage and answer the question. Find its model response in the separate foundations answer key.":"Study these original contextual examples and their draft meanings."):isReadingLevel(s.level)?(["foundations-answer-key","answer-key","coursebook","revision-guide"].includes(s.type)?"Read the passage, translation and draft model response.":"Read each passage and respond to the question. The model answer and translation are separate."):s.type==="assessment-practice"||s.type==="workbook"?"Answer without the teaching notes. This is uncalibrated recall practice, not independent CEFR assessment.":s.masterVersion.startsWith("foundations-")?(s.type==="foundations-answer-key"?"Accepted draft responses from the existing interactive rubric.":"Study the original teaching notes and practise the associated text tasks."):"Compare these context-specific draft expressions. Other valid forms may exist."}</p><p class="small">Instruction variety: ${escape(s.sourceVariety)}. Target variety: ${escape(s.variety)}.</p>${items}<p class="small">Supplementary text practice only. No listening, speaking or proficiency credit. Original draft examples; review pending. No Council of Europe descriptor text reproduced.</p></main></body></html>`;
}
