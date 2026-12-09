import {type Curriculum,type ReviewEvidence,type ReviewState} from "./learning.ts";
import {type DescriptorInventory,type TrackEvidence} from "./curriculum-coverage.ts";
import {productionEligible,type ProductionApproval} from "./production-release.ts";
// Domain policy for server-owned actor identities. No user-controlled role or production endpoint.
export type Actor=Readonly<{id:string;role:"author"|"reviewer"|"publisher"}>;
export type ReviewEntry=Readonly<{courseId:string;version:string;state:ReviewState;authorId:string;reviewerId?:string}>;
export type ReviewAction="submit"|"approve"|"return"|"publish"|"retire"|"revoke";
export function transition(entry:ReviewEntry,actor:Actor,action:ReviewAction,course:Curriculum,evidence:ReviewEvidence|null,approvedPairs:ReadonlySet<string>,inventory?:DescriptorInventory|null,coverage?:TrackEvidence|null,production?:ProductionApproval|null):ReviewEntry|null{
 if(!actor.id||entry.courseId!==course.id||entry.version!==course.version||entry.state!==course.state)return null;
 if(action==="submit"&&entry.state==="draft"&&actor.role==="author"&&actor.id===entry.authorId)return {...entry,state:"in-review",reviewerId:undefined};
 if(action==="return"&&entry.state==="in-review"&&actor.role==="reviewer"&&actor.id!==entry.authorId)return {...entry,state:"draft",reviewerId:undefined};
 if(action==="approve"&&entry.state==="in-review"&&actor.role==="reviewer"&&actor.id!==entry.authorId)return {...entry,state:"reviewed",reviewerId:actor.id};
 if(action==="publish"&&entry.state==="reviewed"&&actor.role==="publisher"&&actor.id!==entry.authorId&&actor.id!==entry.reviewerId&&entry.reviewerId&&productionEligible(course,evidence,approvedPairs,inventory,coverage,production))return {...entry,state:"published"};
 if((action==="retire"||action==="revoke")&&entry.state==="published"&&actor.role==="publisher")return {...entry,state:action==="retire"?"retired":"revoked"};
 if(action==="revoke"&&entry.state==="retired"&&actor.role==="publisher")return {...entry,state:"revoked"};
 return null;
}
