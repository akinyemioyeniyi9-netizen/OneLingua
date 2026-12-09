import {evaluate,type Activity,type Attempt,type Curriculum,type Objective} from "./learning.ts";
import {reviewSchedule} from "./retention.ts";
import {FOUNDATION_LESSONS} from "./foundation-lessons.ts";
// Original, unreviewed French-through-English draft based on ONE-005's illustrative pair.
// Local fictional-account engineering only. Not a released course or educational efficacy claim.
type Item=Readonly<{id:string;lesson:string;title:string;teaching:string;objective:Objective;activity:Activity;audio?:string}>;
export const DRAFT_TRACK={id:"draft-en-fr-foundations",version:"3"} as const;
const initialLessons=[{id:"greet",level:"Pre-A1" as const,title:"Greetings",objective:"Greet someone politely",phrase:"Bonjour, Madame.",meaning:"Hello, Madam."},{id:"polite",level:"Pre-A1" as const,title:"Politeness",objective:"Use courtesy expressions",phrase:"Merci beaucoup.",meaning:"Thank you very much."}];
export const DRAFT_LESSONS=[...initialLessons,...FOUNDATION_LESSONS.map(([id,level,title,objective,phrase,meaning])=>({id,level,title,objective,phrase,meaning}))];
function item(id:string,lesson:string,title:string,skill:Objective["skill"],teaching:string,prompt:string,variants:string[],correctFeedback:string,retryFeedback:string,prerequisites:string[]=[],audio?:string):Item {
 const level=DRAFT_LESSONS.find(l=>l.id===lesson)?.level;if(!level)throw Error("Unknown lesson "+lesson);
 const objective={id:"obj-"+id,frameworkRef:"ONE-005 "+level+" candidate; descriptor mapping pending qualified review",task:title,skill,prerequisites};
 return {id,lesson,title,teaching,objective,audio,activity:{id:"act-"+id,objectiveId:objective.id,instruction:prompt,kind:"text-recall",accessibleAlternative:"Text-based response",rubric:{version:"r1",variants,correctFeedback,retryFeedback}}};
}
const INITIAL_ITEMS:readonly Item[]=[
 item("greeting","greet","Recognise an everyday greeting","vocabulary","Bonjour means hello or good day in everyday greetings.","Give the English meaning of Bonjour.",["hello","Hello","good day","Good day"],"Bonjour is a common greeting.","Bonjour is used when greeting someone; try the English meaning."),
 item("reading","greet","Understand a short greeting","reading","Bonjour, Madame. means Hello, Madam. Madame is a polite form of address.","In « Bonjour, Madame. », which word is the greeting?",["Bonjour","bonjour"],"Bonjour is the greeting; Madame is the form of address.","Look for the word used to greet someone.",["obj-greeting"]),
 item("reply","greet","Write a polite greeting","writing","To greet someone politely during the day, you can say Bonjour.","Write the French greeting for hello.",["Bonjour","bonjour","Bonjour.","bonjour."],"Bonjour is an appropriate everyday greeting.","Check the spelling of the French greeting.",["obj-greeting"]),
 item("thanks","polite","Recognise an expression of thanks","vocabulary","Merci means thank you. Merci beaucoup means thank you very much.","Give the French word for thank you.",["Merci","merci","Merci.","merci."],"Merci expresses thanks.","The short French expression of thanks begins with m."),
 item("grammar","polite","Use a polite expression","grammar","S'il vous plaît means please. Add it to a simple request to make the request more polite.","Write the French expression for please.",["S'il vous plaît","s'il vous plaît","S’il vous plaît","s’il vous plaît"],"S'il vous plaît is a polite expression.","Check the apostrophe and circumflex in the example.",["obj-thanks"]),
 item("accent","polite","Notice an accent in spelling","writing","In the written expression s'il vous plaît, the letter î has a circumflex. This is a spelling observation, not a pronunciation assessment.","Copy the word plaît, including its accent.",["plaît","Plaît"],"The circumflex is present on î.","Retain the accent on î.",["obj-grammar"]),
 item("listening","greet","Listen for a greeting","listening","Listen to the French greeting Bonjour. The accessible transcript is Bonjour.","Listen to the example, then give its English meaning.",["hello","Hello","good day","Good day"],"The greeting means hello or good day.","Replay the greeting or use its transcript.",["obj-greeting"],"Bonjour"),
 item("phonetics","polite","Recognise a nasal vowel symbol","phonetics","In a standard French pronunciation of bonjour, the first vowel is commonly transcribed /ɔ̃/. This is a draft explanation, not an accent assessment.","Which IPA symbol represents the nasal vowel in this example?",["ɔ̃","/ɔ̃/"],"The symbol ɔ̃ represents the nasal vowel in this example.","Review the phonetic symbol; include the tilde.",["obj-greeting"]),
];
const PHONETICS:readonly Item[]=[
 item("family-phonetics","family","Recognise a liaison sound","phonetics","In les amis, the written s links to the following vowel as /z/ in standard French. This example does not assess your accent.","Which IPA symbol represents the linking consonant in les amis?",["z","/z/"],"The linking consonant is /z/.","Review the voiced linking sound.",["obj-family-vocabulary"]),
 item("classroom-phonetics","classroom","Distinguish /y/ from /u/","phonetics","In standard French, tu has /y/ and tout has /u/. The symbols represent different vowels.","Which IPA symbol represents the vowel of tu?",["y","/y/"],"Tu uses /y/ in this reference transcription.","Contrast the vowel symbols in tu and tout.",["obj-classroom-vocabulary"]),
 item("food-phonetics","food","Recognise the sound of ch","phonetics","In chocolat, ch represents /ʃ/ in standard French, like the initial sound of English shoe.","Which IPA symbol represents ch in chocolat?",["ʃ","/ʃ/"],"The symbol /ʃ/ represents that consonant.","Review the sound represented by ch in this word.",["obj-food-vocabulary"]),
 item("shopping-phonetics","shopping","Recognise the sound of j","phonetics","In jaune, the letter j represents /ʒ/ in standard French, like the middle consonant of English measure.","Which IPA symbol represents j in jaune?",["ʒ","/ʒ/"],"The symbol is /ʒ/.","Review the voiced consonant in jaune.",["obj-shopping-vocabulary"]),
 item("transport-phonetics","transport","Recognise a nasal vowel","phonetics","In standard French dans is commonly transcribed /dɑ̃/. The vowel is nasal; the written final s is silent in isolation.","Which IPA symbol represents the vowel in dans?",["ɑ̃","/ɑ̃/"],"The reference vowel symbol is /ɑ̃/.","Include the nasalisation tilde.",["obj-transport-vocabulary"]),
 item("home-phonetics","home","Recognise a silent plural ending","phonetics","In isolation, maison and maisons have the same usual pronunciation; the final written plural s of maisons is silent.","Which final written letter is normally silent in maisons in isolation?",["s","S"],"The written plural s is silent in this context.","Review the final letter in the plural spelling.",["obj-home-vocabulary"]),
];
const EXPANDED_ITEMS=FOUNDATION_LESSONS.flatMap(([id,level,title,objective,phrase,meaning,listeningVariants,...tasks])=>{
 const result=tasks.map(([skill,taskTitle,teaching,prompt,variants])=>item(id+"-"+skill,id,taskTitle,skill,teaching,prompt,[...variants],"Correct. "+teaching,"Review the example and try again. "+teaching,skill==="vocabulary"?[]:skill==="writing"?["obj-"+id+"-grammar"]:["obj-"+id+"-vocabulary"]));
 result.push(item(id+"-listening",id,"Understand the spoken example","listening","Listen to the local reference voice, or read this transcript: "+phrase+" Meaning: "+meaning+(id==="work"?" Étudiant is masculine; a feminine speaker can say Je suis étudiante.":""),"Give the English meaning of the spoken or transcribed example.",[...listeningVariants],"The example means: "+meaning,"Replay or study the accessible transcript and try again.",["obj-"+id+"-vocabulary"],phrase));
 return result;
});
export const DRAFT_ITEMS:readonly Item[]=DRAFT_LESSONS.flatMap(l=>[...INITIAL_ITEMS,...EXPANDED_ITEMS,...PHONETICS].filter(i=>i.lesson===l.id));
const makeLesson=(id:string)=>({id,objectives:DRAFT_ITEMS.filter(i=>i.lesson===id).map(i=>i.objective),activities:DRAFT_ITEMS.filter(i=>i.lesson===id).map(i=>i.activity)});
function makeCurriculum(level:"Pre-A1"|"A1",id:string):Curriculum{
 return {id,version:DRAFT_TRACK.version,pair:{instruction:"en",target:"fr"},level,state:"draft",modules:[{id:level==="Pre-A1"?"pre-a1-foundations":"a1-everyday",units:DRAFT_LESSONS.filter(l=>l.level===level).map(l=>({id:l.id,lessons:[makeLesson(l.id)]}))}]};
}
export const DRAFT_COURSE=makeCurriculum("Pre-A1","draft-en-fr-pre-a1");
export const DRAFT_A1_COURSE=makeCurriculum("A1","draft-en-fr-a1");
export const draftCatalogue={...DRAFT_TRACK,title:"French through English",level:"Proposed Pre-A1 / A1 foundations",review:"AI-assisted linguistic review and corrections; Sponsor-approved deferral of independent qualified review to B8; not published",lessons:DRAFT_LESSONS,activities:DRAFT_ITEMS.map(i=>({id:i.id,lesson:i.lesson,title:i.title,teaching:i.teaching,prompt:i.activity.instruction,skill:i.objective.skill,audio:i.audio??null}))};
export type CourseCommand={action:"enrol";courseId:string;version:string}|{action:"attempt";courseId:string;version:string;id:string;itemId:string;answer:string;assisted:boolean};
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
export function parseCourseCommand(value:unknown):CourseCommand|null{
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const v=value as Record<string,unknown>;
 if(v.courseId!==DRAFT_TRACK.id||v.version!==DRAFT_TRACK.version)return null;
 const keys=Object.keys(v).sort().join(",");
 if(v.action==="enrol"&&keys==="action,courseId,version")return {action:"enrol",courseId:DRAFT_TRACK.id,version:DRAFT_TRACK.version};
 if(v.action!=="attempt"||keys!=="action,answer,assisted,courseId,id,itemId,version"||typeof v.id!=="string"||!UUID.test(v.id)||typeof v.itemId!=="string"||!DRAFT_ITEMS.some(i=>i.id===v.itemId)||typeof v.answer!=="string"||v.answer.length<1||v.answer.length>160||typeof v.assisted!=="boolean")return null;
 return {action:"attempt",courseId:DRAFT_TRACK.id,version:DRAFT_TRACK.version,id:v.id,itemId:v.itemId,answer:v.answer,assisted:v.assisted||DRAFT_ITEMS.find(i=>i.id===v.itemId)?.objective.skill==="listening"};
}
export type CourseRecord={id:string;itemId:string;occurredAt:number;assisted:boolean;correct:boolean};
export function scoreCourseAttempt(input:Extract<CourseCommand,{action:"attempt"}>){
 const item=DRAFT_ITEMS.find(i=>i.id===input.itemId);if(!item)throw Error("Unknown draft item");
 return evaluate(item.activity,input.answer);
}
export function draftProgress(records:readonly CourseRecord[]){
 const unique=new Map<string,CourseRecord>();
 for(const r of records){const old=unique.get(r.id);if(old&&(old.itemId!==r.itemId||old.occurredAt!==r.occurredAt||old.assisted!==r.assisted||old.correct!==r.correct))throw Error("Conflicting records");unique.set(r.id,r);}
 const results=DRAFT_ITEMS.map(item=>{
 const scoped=[...unique.values()].filter(r=>r.itemId===item.id);
 const attempts:Attempt[]=scoped.map(r=>({id:r.id,learnerId:"local",curriculumId:DRAFT_TRACK.id,contentVersion:DRAFT_TRACK.version,objectiveId:item.objective.id,activityId:item.activity.id,rubricVersion:"r1",occurredAt:r.occurredAt,assisted:r.assisted,outcome:r.correct?"correct":"retry"}));
 return {itemId:item.id,independentCorrect:scoped.filter(r=>r.correct&&!r.assisted).length,independentRetry:scoped.filter(r=>!r.correct&&!r.assisted).length,assisted:scoped.filter(r=>r.assisted).length,review:reviewSchedule(attempts,{learnerId:"local",curriculumId:DRAFT_TRACK.id,contentVersion:DRAFT_TRACK.version,objectiveId:item.objective.id})};
 });
 const independentTotal=DRAFT_ITEMS.filter(i=>i.objective.skill!=="listening").length;
 return {items:results,demonstrated:results.filter(i=>i.independentCorrect>0).length,total:results.length,independentTotal,supportedObjectives:results.filter(i=>i.assisted>0).length,lessons:DRAFT_LESSONS.map(l=>{const ids=new Set(DRAFT_ITEMS.filter(i=>i.lesson===l.id).map(i=>i.id));const scoped=results.filter(i=>ids.has(i.itemId));return {id:l.id,practised:scoped.filter(i=>i.independentCorrect+i.independentRetry+i.assisted>0).length,total:scoped.length};})};
}
export type DraftState={catalogue:typeof draftCatalogue;enrolled:boolean;progress:ReturnType<typeof draftProgress>};
