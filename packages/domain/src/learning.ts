// ONE-003/005/006 B3: pure domain contracts. No course publication or learner-data access.
export const LANGUAGES = ["en","fr","es","de","pt","it","zh","ja","ko","ar","hi","yo","sw","ha","ig","ru","tr","nl","pl","ro"] as const;
export type Language = typeof LANGUAGES[number];
export const LEVELS = ["Pre-A1","A1","A2","B1","B2","C1","C2"] as const;
export type Level = typeof LEVELS[number];
export type Pair = Readonly<{instruction:Language; target:Language}>;
export function parsePair(instruction:unknown,target:unknown):Pair|null {
  if(instruction===target || !LANGUAGES.some(x=>x===instruction) || !LANGUAGES.some(x=>x===target)) return null;
  return {instruction:instruction as Language,target:target as Language};
}
export function pairId(pair:Pair):string {return pair.instruction+"-"+pair.target;}
export type Skill = "vocabulary"|"grammar"|"reading"|"writing"|"listening"|"speaking"|"phonetics";
export type ReviewState = "draft"|"in-review"|"reviewed"|"published"|"retired"|"revoked";
export type Objective = Readonly<{id:string; frameworkRef:string; task:string; skill:Skill; prerequisites:readonly string[]}>;
export type Rubric = Readonly<{version:string; variants:readonly string[]; correctFeedback:string; retryFeedback:string}>;
export type Activity = Readonly<{id:string; objectiveId:string; instruction:string; kind:"recognition"|"text-recall"|"record-replay"; rubric?:Rubric; accessibleAlternative:string}>;
export type Lesson = Readonly<{id:string; objectives:readonly Objective[]; activities:readonly Activity[]}>;
export type Unit = Readonly<{id:string; lessons:readonly Lesson[]}>;
export type Module = Readonly<{id:string; units:readonly Unit[]}>;
export type Curriculum = Readonly<{id:string; version:string; pair:Pair; level:Level; state:ReviewState; modules:readonly Module[]}>;
export type ReviewEvidence = Readonly<{curriculumId:string; version:string; pairId:string; linguistic:string; pedagogical:string; accessibility:string; rights:string; rubric:string; sponsor:string}>;
const nonblank=(s:string)=>typeof s==="string" && s.trim().length>0;
// Advisory eligibility for trusted, server-held evidence. Not an authorization or publication endpoint.
export function publicationEligible(course:Curriculum,evidence:ReviewEvidence|null,approvedPairs:ReadonlySet<string>):boolean {
  if(!parsePair(course.pair.instruction,course.pair.target) || !LEVELS.includes(course.level) || course.state!=="reviewed" || !nonblank(course.id) || !nonblank(course.version) || !approvedPairs.has(pairId(course.pair)) || !evidence) return false;
  if(evidence.curriculumId!==course.id || evidence.version!==course.version || evidence.pairId!==pairId(course.pair))return false;
  if(![evidence.linguistic,evidence.pedagogical,evidence.accessibility,evidence.rights,evidence.rubric,evidence.sponsor].every(nonblank))return false;
  if(!course.modules.length || course.modules.some(m=>!nonblank(m.id)||!m.units.length||m.units.some(u=>!nonblank(u.id)||!u.lessons.length)))return false;
  const lessons=course.modules.flatMap(m=>m.units.flatMap(u=>u.lessons));
  const ids=new Set<string>(),lessonIds=new Set<string>(),activityIds=new Set<string>();
  for(const lesson of lessons){
    if(!nonblank(lesson.id)||lessonIds.has(lesson.id)||!lesson.objectives.length||!lesson.activities.length)return false;lessonIds.add(lesson.id);
    for(const objective of lesson.objectives){
      if(!nonblank(objective.id)||ids.has(objective.id)||!nonblank(objective.frameworkRef)||!nonblank(objective.task))return false;
      ids.add(objective.id);
      if(!lesson.activities.some(a=>a.objectiveId===objective.id))return false;
    }
    for(const a of lesson.activities){
      if(!nonblank(a.id)||activityIds.has(a.id)||!["recognition","text-recall","record-replay"].includes(a.kind)||!nonblank(a.instruction)||!nonblank(a.accessibleAlternative)||!lesson.objectives.some(o=>o.id===a.objectiveId))return false;
      activityIds.add(a.id);
      if(a.kind!=="record-replay" && (!a.rubric||!validRubric(a.rubric)))return false;
      if(a.kind==="record-replay" && a.rubric)return false; // no automated pronunciation score
    }
  }
  const objectives=new Map(lessons.flatMap(l=>l.objectives.map(o=>[o.id,o] as const)));const visiting=new Set<string>(),finished=new Set<string>();
  function visit(id:string):boolean{if(finished.has(id))return true;if(visiting.has(id)||!objectives.has(id))return false;visiting.add(id);if(!objectives.get(id)!.prerequisites.every(visit))return false;visiting.delete(id);finished.add(id);return true;}
  return [...ids].every(visit);
}
function validRubric(r:Rubric):boolean {
  return nonblank(r.version)&&r.variants.length>0&&r.variants.every(v=>nonblank(v)&&v.length<=512)&&nonblank(r.correctFeedback)&&nonblank(r.retryFeedback);
}
export type Evaluation = Readonly<{status:"correct"|"retry"|"not-assessed"; feedback:string}>;
export function evaluate(activity:Activity,response:unknown):Evaluation {
  if(!["recognition","text-recall"].includes(activity.kind) || !activity.rubric || !validRubric(activity.rubric) || typeof response!=="string" || response.length>512) return {status:"not-assessed",feedback:"No supported assessment result."};
  // Canonical Unicode equivalence only. Case, punctuation and diacritics remain significant.
  // Alternatives must be explicit in the reviewed rubric.
  const normalized=response.normalize("NFC");
  const correct=activity.rubric.variants.some(v=>v.normalize("NFC")===normalized);
  return {status:correct?"correct":"retry",feedback:correct?activity.rubric.correctFeedback:activity.rubric.retryFeedback};
}
export type Attempt = Readonly<{id:string; learnerId:string; curriculumId:string; contentVersion:string; objectiveId:string; activityId:string; rubricVersion:string; occurredAt:number; assisted:boolean; outcome:Evaluation["status"]}>;
const fields=["id","learnerId","curriculumId","contentVersion","objectiveId","activityId","rubricVersion","occurredAt","assisted","outcome"] as const;
export function mergeAttempt(existing:readonly Attempt[],incoming:Attempt):Readonly<{status:"added"|"duplicate"|"conflict"; attempts:readonly Attempt[]}> {
  const old=existing.find(a=>a.id===incoming.id);
  if(old)return {status:fields.every(k=>old[k]===incoming[k])?"duplicate":"conflict",attempts:existing};
  return {status:"added",attempts:[...existing,{...incoming}]};
}
export function objectiveEvidence(attempts:readonly Attempt[],scope:Pick<Attempt,"learnerId"|"curriculumId"|"contentVersion"|"objectiveId">){
  const seen=new Set<string>();
  const distinct=attempts.filter(a=>a.learnerId===scope.learnerId&&a.curriculumId===scope.curriculumId&&a.contentVersion===scope.contentVersion&&a.objectiveId===scope.objectiveId&&!seen.has(a.id)&&(seen.add(a.id),true));
  return {independentCorrect:distinct.filter(a=>!a.assisted&&a.outcome==="correct").length,independentRetry:distinct.filter(a=>!a.assisted&&a.outcome==="retry").length,assisted:distinct.filter(a=>a.assisted&&a.outcome!=="not-assessed").length,notAssessed:distinct.filter(a=>a.outcome==="not-assessed").length};
}
// Initial production catalogue is empty until Sponsor approves pairs and qualified review.
export const RELEASED_PAIRS:readonly Pair[]=Object.freeze([]);
