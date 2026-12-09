// Server-only, trusted evidence. Never accept review records from learner requests.
import {createHash} from "node:crypto";
import {type Curriculum,type ReviewEvidence} from "./learning.ts";
import {completePublicationEligible,type DescriptorInventory,type TrackEvidence} from "./curriculum-coverage.ts";
import {compose,contentIssues,bindingIssues,type Master,type Localisation,type TaskBinding} from "./production-model.ts";
function canonical(x:unknown):string {
 if(x===null||typeof x!=="object"){const encoded=JSON.stringify(x);if(encoded===undefined)throw Error("Non-JSON value");return encoded;}
 if(Array.isArray(x))return "["+x.map(canonical).join(",")+"]";
 const o=x as Record<string,unknown>;return "{"+Object.keys(o).sort().map(k=>JSON.stringify(k)+":"+canonical(o[k])).join(",")+"}";
}
export function contentDigest(value:unknown):string{return createHash("sha256").update(canonical(value)).digest("hex");}
export type ProductionApproval=Readonly<{master:Master;localisation:Localisation;bindings:readonly TaskBinding[];review:{digest:string;linguistRef:string;pedagogyRef:string;localisationRef:string;accessibilityRef:string;rightsRef:string;assessmentRef:string;runtimeRef:string;sponsorRef:string}}>;
export function productionDigest(course:Curriculum,master:Master,localisation:Localisation,bindings:readonly TaskBinding[],inventory:DescriptorInventory,coverage:TrackEvidence,review:ReviewEvidence){return contentDigest({course,master,localisation,bindings,inventory,coverage,review});}
export function productionEligible(course:Curriculum,review:ReviewEvidence|null,pairs:ReadonlySet<string>,inventory?:DescriptorInventory|null,coverage?:TrackEvidence|null,approval?:ProductionApproval|null):boolean{
 try{
  if(!approval||!inventory||!coverage||!review||!completePublicationEligible(course,review,pairs,inventory,coverage))return false;
  const {master,localisation,bindings,review:r}=approval,composed=compose(master,localisation);
  if(!composed||contentIssues(master,localisation,inventory).length||bindingIssues(course,composed,bindings).length)return false;
  // Each official descriptor must link to its own mapped activity rather than an unrelated task.
  for(const d of inventory.descriptors.filter(d=>d.level===course.level)){
   const items=master.items.filter(m=>m.descriptorIds.includes(d.id)),taskIds=new Set(items.flatMap(i=>i.tasks.filter(t=>t.stage==="assessment").map(t=>t.id)));
   if(!coverage.links.some(link=>link.descriptorId===d.id&&bindings.some(b=>taskIds.has(b.taskId)&&b.lessonId===link.lessonId&&b.activityId===link.activityId)))return false;
  }
  return [r.linguistRef,r.pedagogyRef,r.localisationRef,r.accessibilityRef,r.rightsRef,r.assessmentRef,r.runtimeRef,r.sponsorRef].every(x=>typeof x==="string"&&x.trim().length>0)&&r.digest===productionDigest(course,master,localisation,bindings,inventory,coverage,review);
 }catch{return false;}
}
