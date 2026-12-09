import test from "node:test";
import assert from "node:assert/strict";
import {LANGUAGES,parsePair,pairId,RELEASED_PAIRS,publicationEligible,evaluate,mergeAttempt,objectiveEvidence} from "../packages/domain/src/learning.ts";
import {transition,type ReviewEntry} from "../packages/domain/src/review-workflow.ts";
import type {Activity,Attempt,Curriculum,ReviewEvidence} from "../packages/domain/src/learning.ts";
const pair=parsePair("yo","ja")!;
const activity:Activity={id:"a",objectiveId:"o",instruction:"Synthetic token recall",kind:"text-recall",accessibleAlternative:"Text",rubric:{version:"r1",variants:["É","TOKEN-B"],correctFeedback:"Correct token",retryFeedback:"Retry token"}};
const course:Curriculum={id:"fixture",version:"v1",pair,level:"Pre-A1",state:"reviewed",modules:[{id:"m",units:[{id:"u",lessons:[{id:"l",objectives:[{id:"o",frameworkRef:"synthetic-test-not-CEFR",task:"Recall test token",skill:"writing",prerequisites:[]}],activities:[activity]}]}]}]};
const review:ReviewEvidence={curriculumId:"fixture",version:"v1",pairId:"yo-ja",linguistic:"test",pedagogical:"test",accessibility:"test",rights:"test",rubric:"test",sponsor:"test"};
test("B3 directed catalogue has 380 possible distinct pairs but zero released courses",()=>{
 const ids=LANGUAGES.flatMap(a=>LANGUAGES.flatMap(b=>{const p=parsePair(a,b);return p?[pairId(p)]:[];}));
 assert.equal(new Set(ids).size,380);assert.equal(pairId(pair),"yo-ja");assert.equal(pairId(parsePair("ja","yo")!),"ja-yo");assert.equal(parsePair("en","en"),null);assert.equal(parsePair("xx","en"),null);assert.equal(RELEASED_PAIRS.length,0);
});
test("B3 publication requires exact pair, version, state and all review evidence",()=>{
 const approved=new Set(["yo-ja"]);
 assert.equal(publicationEligible(course,review,approved),true);
 for(const state of ["draft","in-review","published","retired","revoked"] as const) assert.equal(publicationEligible({...course,state},review,approved),false);
 assert.equal(publicationEligible(course,null,approved),false);
 assert.equal(publicationEligible(course,review,new Set()),false);
 assert.equal(publicationEligible(course,{...review,version:"v0"},approved),false);
 assert.equal(publicationEligible(course,{...review,rights:" "},approved),false);
 assert.equal(publicationEligible({...course,modules:[]},review,approved),false);
});
test("B3 reviewed answer variants preserve meaningful case and accents",()=>{
 assert.equal(evaluate(activity,"E\u0301").status,"correct");assert.equal(evaluate(activity,"TOKEN-B").status,"correct");
 for(const answer of ["E","é","TOKEN-A"," TOKEN-B"])assert.equal(evaluate(activity,answer).status,"retry");
 for(const answer of [null,42,"a".repeat(513)])assert.equal(evaluate(activity,answer).status,"not-assessed");
 assert.equal(evaluate({...activity,kind:"record-replay"},"TOKEN-B").status,"not-assessed");
});
const attempt:Attempt={id:"a1",learnerId:"synthetic",curriculumId:"fixture",contentVersion:"v1",objectiveId:"o",activityId:"a",rubricVersion:"r1",occurredAt:100,assisted:false,outcome:"correct"};
test("B3 immutable event merge distinguishes retries from conflicting replays",()=>{
 const added=mergeAttempt([],attempt);assert.equal(added.status,"added");
 assert.equal(mergeAttempt(added.attempts,{...attempt}).status,"duplicate");
 const conflict=mergeAttempt(added.attempts,{...attempt,outcome:"retry"});assert.equal(conflict.status,"conflict");assert.equal(conflict.attempts[0].outcome,"correct");
});
test("B3 evidence isolates learner and version, separates assistance and deduplicates",()=>{
 const rows=[attempt,attempt,{...attempt,id:"a2",assisted:true},{...attempt,id:"a3",outcome:"retry" as const},{...attempt,id:"a4",outcome:"not-assessed" as const},{...attempt,id:"a5",learnerId:"other"},{...attempt,id:"a6",contentVersion:"v2"}];
 assert.deepEqual(objectiveEvidence(rows,attempt),{independentCorrect:1,independentRetry:1,assisted:1,notAssessed:1});
});

test("B3 lifecycle separates author, reviewer and publisher and enforces approved pair and version",()=>{
 const approved=new Set(["yo-ja"]),author={id:"author",role:"author"} as const,reviewer={id:"reviewer",role:"reviewer"} as const,publisher={id:"publisher",role:"publisher"} as const;
 const draft:ReviewEntry={courseId:course.id,version:course.version,state:"draft",authorId:author.id};
 const submitted=transition(draft,author,"submit",{...course,state:"draft"},null,approved);assert.ok(submitted);
 assert.equal(transition(submitted,{id:author.id,role:"reviewer"},"approve",{...course,state:"in-review"},null,approved),null);
 const reviewed=transition(submitted,reviewer,"approve",{...course,state:"in-review"},null,approved);assert.ok(reviewed);
 assert.equal(transition(reviewed,publisher,"publish",course,review,new Set()),null);
 assert.equal(transition(reviewed,publisher,"publish",course,{...review,version:"v0"},approved),null);
 assert.equal(transition(reviewed,publisher,"publish",course,review,approved),null,"structural review is insufficient without full descriptor coverage");
 const published={...reviewed,state:"published" as const};
 assert.equal(transition(published,publisher,"revoke",{...course,state:"published"},null,approved)?.state,"revoked");
});
test("B3 curriculum rejects cyclic prerequisites and duplicate activities",()=>{
 const objective=course.modules[0].units[0].lessons[0].objectives[0];
 const build=(objectives:readonly typeof objective[],activities:readonly Activity[]):Curriculum=>({...course,modules:[{id:"m",units:[{id:"u",lessons:[{id:"l",objectives,activities}]}]}]});
 assert.equal(publicationEligible(build([{...objective,prerequisites:["o2"]},{...objective,id:"o2",prerequisites:["o"]}],[activity,{...activity,id:"a2",objectiveId:"o2"}]),review,new Set(["yo-ja"])),false);
 assert.equal(publicationEligible(build([objective],[activity,activity]),review,new Set(["yo-ja"])),false);
});
