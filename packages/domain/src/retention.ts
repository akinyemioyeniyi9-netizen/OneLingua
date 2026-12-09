import type {Attempt} from "./learning.ts";
const DAY=86400000;
export const REVIEW_INTERVAL_DAYS=[1,3,7,14,30] as const;
// Engineering-only deterministic candidate; not a calibrated learning efficacy claim.
// Rebuild from trusted, version-scoped attempt events rather than trusting client mastery.
export function reviewSchedule(attempts:readonly Attempt[],scope:Pick<Attempt,"learnerId"|"curriculumId"|"contentVersion"|"objectiveId">):{dueAt:number; intervalDays:number}|null {
 const unique=new Map<string,Attempt>();
 for(const a of attempts){
  if(a.learnerId!==scope.learnerId||a.curriculumId!==scope.curriculumId||a.contentVersion!==scope.contentVersion||a.objectiveId!==scope.objectiveId||a.assisted||a.outcome==="not-assessed"||!Number.isSafeInteger(a.occurredAt)||a.occurredAt<0||a.occurredAt>Number.MAX_SAFE_INTEGER-30*DAY)continue;
  const old=unique.get(a.id);
  if(old && (old.occurredAt!==a.occurredAt||old.outcome!==a.outcome))throw Error("Conflicting attempt history");
  unique.set(a.id,a);
 }
 let stage=-1,dueAt:number|null=null;
 for(const a of [...unique.values()].sort((a,b)=>a.occurredAt-b.occurredAt||a.id.localeCompare(b.id))){
  if(a.outcome==="retry"){stage=0;dueAt=a.occurredAt+DAY;}
  else if(dueAt===null||a.occurredAt>=dueAt){stage=Math.min(stage+1,REVIEW_INTERVAL_DAYS.length-1);dueAt=a.occurredAt+REVIEW_INTERVAL_DAYS[stage]*DAY;}
 }
 if(dueAt===null)return null;
 const intervalDays=REVIEW_INTERVAL_DAYS[stage];
 return {dueAt,intervalDays};
}
