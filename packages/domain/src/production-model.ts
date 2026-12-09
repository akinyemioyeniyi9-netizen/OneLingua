// Shared curriculum content, pair-localised teaching, and independent acceptance evidence.
// Pure composition; no machine-translation fallback and no publication side effect.
import {LANGUAGES,LEVELS,parsePair,pairId,type Language,type Level,type Pair,type Curriculum} from "./learning.ts";
import {COVERAGE_SECTIONS,inventoryIssues,type Section,type DescriptorInventory} from "./curriculum-coverage.ts";
export const MASTER_SLOTS=LANGUAGES.flatMap(target=>LEVELS.map(level=>({key:target+":"+level,target,level})));
export const MODALITIES=["text","audio","audiovisual","speech","interaction","mediation"] as const;
export type Modality=typeof MODALITIES[number];
export type Stage="practice"|"assessment"|"transfer";
export type Task=Readonly<{id:string;stage:Stage;mode:Modality;stimulus:string;criteria:string;assetRef?:string}>;
export type MasterItem=Readonly<{id:string;lessonId:string;section:Section;descriptorIds:readonly string[];targetExample:string;context:string;tasks:readonly Task[];rightsRef:string}>;
export type Master=Readonly<{target:Language;level:Level;version:string;variety:string;referenceRefs:readonly string[];items:readonly MasterItem[]}>;
export type LocalItem=Readonly<{itemId:string;meaning:string;explanation:string;contrastiveNote:string;accessibleAlternative:string;taskInstructions:readonly {taskId:string;text:string;feedback:string}[]}>;
export type Localisation=Readonly<{pair:Pair;level:Level;masterVersion:string;version:string;items:readonly LocalItem[]}>;
export type Composed=Readonly<{key:string;pair:Pair;level:Level;masterVersion:string;localisationVersion:string;items:readonly {master:MasterItem;local:LocalItem}[]}>;
const text=(v:unknown):v is string=>typeof v==="string"&&v.trim().length>0;
const unique=(a:readonly string[])=>new Set(a).size===a.length;
const needsMedia=(m:Modality)=>m==="audio"||m==="audiovisual";
const matchingModes=(section:Section):readonly Modality[]=>{
 switch(section){
  case "listening":return ["audio"];
  case "audiovisual":return ["audiovisual"];
  case "spoken-production":case "phonology":return ["speech"];
  case "spoken-interaction":return ["interaction"];
  case "written-interaction":case "online-interaction":return ["interaction"];
  case "mediation-overall":case "mediation-text":case "mediation-concepts":case "mediation-communication":case "mediation-strategies":return ["mediation"];
  case "reading":case "written-production":case "orthography":return ["text"];
  default:return MODALITIES;
 }
};
export function compositionIssues(master:Master,local:Localisation):string[]{
 const issues:string[]=[];
 if(!LANGUAGES.includes(master.target)||!LEVELS.includes(master.level)||!text(master.version)||!text(master.variety)||!parsePair(local.pair.instruction,local.pair.target)||local.pair.target!==master.target||local.level!==master.level||local.masterVersion!==master.version||!text(local.version))issues.push("Master and directed localisation scope mismatch");
 if(!master.items.length||!unique(master.items.map(i=>i.id))||!unique(local.items.map(i=>i.itemId)))issues.push("Missing master content or duplicate item");
 if(local.items.length!==master.items.length||local.items.some(l=>!master.items.some(m=>m.id===l.itemId)))issues.push("Localisation contains missing or extra items");
 const tasks=master.items.flatMap(i=>i.tasks);
 if(!unique(tasks.map(t=>t.id)))issues.push("Duplicate task IDs");
 for(const m of master.items){
  const l=local.items.find(i=>i.itemId===m.id);
  if(!text(m.id)||!text(m.lessonId)||!COVERAGE_SECTIONS.includes(m.section)||!text(m.targetExample)||!text(m.context)||!unique(m.descriptorIds)||m.descriptorIds.some(d=>!text(d)))issues.push("Invalid master item: "+m.id);
  if(!l||!text(l.meaning)){issues.push("Missing local meaning: "+m.id);continue;}
  if(!unique(l.taskInstructions.map(t=>t.taskId))||l.taskInstructions.length!==m.tasks.length||l.taskInstructions.some(t=>!m.tasks.some(s=>s.id===t.taskId)))issues.push("Local task mismatch: "+m.id);
  for(const t of m.tasks)if(!text(t.id)||!["practice","assessment","transfer"].includes(t.stage)||!MODALITIES.includes(t.mode)||!text(t.stimulus)||!text(t.criteria))issues.push("Invalid task: "+t.id);
 }
 return issues;
}
export function compose(master:Master,local:Localisation):Composed|null{
 if(compositionIssues(master,local).length)return null;
 return {key:pairId(local.pair)+":"+master.level,pair:local.pair,level:master.level,masterVersion:master.version,localisationVersion:local.version,items:master.items.map(m=>({master:m,local:local.items.find(l=>l.itemId===m.id)!}))};
}
export function contentIssues(master:Master,local:Localisation,inventory:DescriptorInventory|null):string[]{
 const issues=[...compositionIssues(master,local),...inventoryIssues(inventory)];
 if(!master.referenceRefs.length||master.referenceRefs.some(r=>!text(r))||!unique(master.referenceRefs))issues.push("Language-specific reference evidence missing");
 const required=inventory?.descriptors.filter(d=>d.level===master.level)??[],mapped=new Set<string>();
 for(const m of master.items){
  const l=local.items.find(i=>i.itemId===m.id);
  if(!m.descriptorIds.length)issues.push("No individual descriptor mapping: "+m.id);
  for(const id of m.descriptorIds){const d=required.find(x=>x.id===id);if(!d||d.section!==m.section)issues.push("Unknown or wrong-level/section descriptor: "+id);else mapped.add(id);}
  if(!text(m.rightsRef)||!l||![l.explanation,l.contrastiveNote,l.accessibleAlternative].every(text))issues.push("Missing rights or localised teaching: "+m.id);
  const stages:Stage[]=["practice","assessment","transfer"];
  for(const stage of stages)if(!m.tasks.some(t=>t.stage===stage&&matchingModes(m.section).includes(t.mode)))issues.push("Missing appropriate "+stage+": "+m.id);
  // Same stimulus is not a novel-context transfer; compare canonical strings, not task IDs alone.
  const earlier=m.tasks.filter(t=>t.stage!=="transfer").map(t=>t.stimulus.normalize("NFC").trim());
  if(m.tasks.filter(t=>t.stage==="transfer").some(t=>earlier.includes(t.stimulus.normalize("NFC").trim())))issues.push("Transfer repeats prior stimulus: "+m.id);
  for(const t of m.tasks){const instruction=l?.taskInstructions.find(i=>i.taskId===t.id);if(!instruction||!text(instruction.text)||!text(instruction.feedback))issues.push("Missing local task or feedback: "+t.id);if(needsMedia(t.mode)&&!text(t.assetRef))issues.push("Missing media asset: "+t.id);}
 }
 for(const d of required)if(!mapped.has(d.id))issues.push("Unmapped descriptor: "+d.id);
 return issues;
}
// Exact version-bound evidence is checked in the server-side release policy; this model is not a publisher.
export type TaskBinding=Readonly<{taskId:string;lessonId:string;activityId:string;runtimeRef:string}>;
export function bindingIssues(course:Curriculum,composed:Composed,bindings:readonly TaskBinding[]):string[]{
 const issues:string[]=[];
 if(course.pair.instruction!==composed.pair.instruction||course.pair.target!==composed.pair.target||course.level!==composed.level)issues.push("Course does not match composed track");
 const tasks=composed.items.flatMap(i=>i.master.tasks),lessons=course.modules.flatMap(m=>m.units.flatMap(u=>u.lessons));
 if(!unique(bindings.map(b=>b.taskId))||bindings.length!==tasks.length||!unique(bindings.map(b=>b.activityId)))issues.push("Incomplete or duplicate runtime binding");
 for(const b of bindings){
  const item=composed.items.find(i=>i.master.tasks.some(t=>t.id===b.taskId)),t=item?.master.tasks.find(x=>x.id===b.taskId),lesson=lessons.find(l=>l.id===b.lessonId),activity=lesson?.activities.find(a=>a.id===b.activityId),localInstruction=item?.local.taskInstructions.find(i=>i.taskId===b.taskId);
  if(!t||!activity||!item||!localInstruction||!text(b.runtimeRef)){issues.push("Unknown task, lesson, activity or runtime evidence: "+b.taskId);continue;}
  if(b.lessonId!==item.master.lessonId||activity.instruction!==localInstruction.text||activity.accessibleAlternative!==item.local.accessibleAlternative)issues.push("Runtime lesson or localised instruction mismatch: "+b.taskId);
  // Current runtime only has text recognition/recall and unscored record-replay.
  // No other mode can be claimed implemented by attaching a textual activity.
  if(t.mode==="text"&&!["recognition","text-recall"].includes(activity.kind))issues.push("Wrong text activity kind: "+b.taskId);
  else if(t.mode!=="text")issues.push("Assessed modality not supported by current runtime: "+t.mode);
 }
 const allActivities=lessons.flatMap(l=>l.activities);
 if(allActivities.length!==bindings.length||allActivities.some(a=>!bindings.some(b=>b.activityId===a.id)))issues.push("Unbound curriculum activity");
 return issues;
}
