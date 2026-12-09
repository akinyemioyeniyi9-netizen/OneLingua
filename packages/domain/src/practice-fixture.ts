import {evaluate,type Activity,type Attempt} from "./learning.ts";
// Original synthetic engineering tokens: NOT a real language or released curriculum.
export const PRACTICE_PACK={id:"b3-synthetic",version:"v1",label:"Local engineering exercise",objectiveId:"token-recall",teaching:"For this engineering exercise, remember the token LUMA-7.",activity:{id:"recall",objectiveId:"token-recall",instruction:"Enter the token shown in the teaching example.",kind:"text-recall",accessibleAlternative:"Text-only exercise",rubric:{version:"r1",variants:["LUMA-7"],correctFeedback:"Correct token.",retryFeedback:"That is not the example token. Review the teaching example and retry."}} as Activity} as const;
export const PRACTICE_SCOPE={learnerId:"local-synthetic",curriculumId:PRACTICE_PACK.id,contentVersion:PRACTICE_PACK.version,objectiveId:PRACTICE_PACK.objectiveId} as const;
export function createPracticeAttempt(id:string,answer:string,assisted:boolean,occurredAt:number):Attempt {
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)||!Number.isSafeInteger(occurredAt)||occurredAt<0||typeof assisted!=="boolean")throw Error("Invalid synthetic event");
 const result=evaluate(PRACTICE_PACK.activity,answer);
 if(result.status==="not-assessed")throw Error("Unsupported response");
 return {...PRACTICE_SCOPE,id,activityId:PRACTICE_PACK.activity.id,rubricVersion:PRACTICE_PACK.activity.rubric!.version,occurredAt,assisted,outcome:result.status};
}
export function validPracticeAttempt(v:unknown):v is Attempt {
 if(!v||typeof v!=="object")return false;
 const a=v as Attempt;
 return Object.keys(a).length===10&&typeof a.id==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(a.id)&&a.learnerId===PRACTICE_SCOPE.learnerId&&a.curriculumId===PRACTICE_SCOPE.curriculumId&&a.contentVersion===PRACTICE_SCOPE.contentVersion&&a.objectiveId===PRACTICE_SCOPE.objectiveId&&a.activityId===PRACTICE_PACK.activity.id&&a.rubricVersion===PRACTICE_PACK.activity.rubric!.version&&Number.isSafeInteger(a.occurredAt)&&a.occurredAt>=0&&typeof a.assisted==="boolean"&&(a.outcome==="correct"||a.outcome==="retry");
}
