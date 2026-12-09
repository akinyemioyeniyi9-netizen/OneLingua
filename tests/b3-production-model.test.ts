import test from "node:test";import assert from "node:assert/strict";
import {LANGUAGES,LEVELS,parsePair,type Curriculum,type ReviewEvidence} from "../packages/domain/src/learning.ts";
import {COVERAGE_SECTIONS,FRAMEWORK_EDITION,FRAMEWORK_SOURCE,OFFICIAL_INVENTORY,type DescriptorInventory,type TrackEvidence} from "../packages/domain/src/curriculum-coverage.ts";
import {MASTER_SLOTS,compose,compositionIssues,contentIssues,bindingIssues,type Master,type Localisation,type TaskBinding} from "../packages/domain/src/production-model.ts";
import {productionEligible,productionDigest,contentDigest,type ProductionApproval} from "../packages/domain/src/production-release.ts";
import {transition} from "../packages/domain/src/review-workflow.ts";
import {targetStarterMaster,directedStarterLocalisation,starterLesson} from "../packages/domain/src/multilingual-starters.ts";
import {LANGUAGE_REFERENCE_LEADS} from "../packages/domain/src/language-reference-register.ts";
test("140 reusable master slots; existing 380 local starter journeys compose without fallback or credit",()=>{
 assert.equal(MASTER_SLOTS.length,140);assert.equal(new Set(MASTER_SLOTS.map(m=>m.key)).size,140);assert.equal(Object.keys(LANGUAGE_REFERENCE_LEADS).length,20);
 let n=0;for(const i of LANGUAGES)for(const t of LANGUAGES){const pair=parsePair(i,t);if(!pair)continue;const master=targetStarterMaster(t),local=directedStarterLocalisation(pair),c=compose(master,local);assert.ok(c);assert.equal(c.items.length,5);assert.equal(starterLesson(i,t)?.activities[0].example,c.items[0].master.targetExample);assert.ok(contentIssues(master,local,OFFICIAL_INVENTORY).length);n++;}
 assert.equal(n,380);
 const master=targetStarterMaster("fr"),local=directedStarterLocalisation({instruction:"en",target:"fr"});assert.equal(compose(master,{...local,masterVersion:"stale"}),null);assert.equal(compose(master,{...local,pair:{instruction:"fr",target:"en"}}),null);assert.equal(compose(master,{...local,items:local.items.slice(1)}),null);
});
const inv:DescriptorInventory={edition:FRAMEWORK_EDITION,source:FRAMEWORK_SOURCE,version:"synthetic-only",rightsRef:"fixture",completeReviewRef:"fixture",descriptors:LEVELS.map(level=>({id:"d-"+level,level,section:"reading",sourceLocator:"synthetic"})),levelSections:LEVELS.flatMap(level=>COVERAGE_SECTIONS.map(section=>({level,section,status:section==="reading"?"applicable" as const:"no-descriptor" as const,reviewRef:"fixture"})))};
const master:Master={target:"fr",level:"A1",version:"v1",variety:"fixture",referenceRefs:["fixture"],items:[{id:"item",lessonId:"lesson",section:"reading",descriptorIds:["d-A1"],targetExample:"test",context:"fixture",rightsRef:"fixture",tasks:[{id:"p",stage:"practice",mode:"text",stimulus:"p",criteria:"fixture"},{id:"a",stage:"assessment",mode:"text",stimulus:"a",criteria:"fixture"},{id:"t",stage:"transfer",mode:"text",stimulus:"t",criteria:"fixture"}]}]};
const local:Localisation={pair:{instruction:"en",target:"fr"},level:"A1",masterVersion:"v1",version:"l1",items:[{itemId:"item",meaning:"fixture",explanation:"fixture",contrastiveNote:"fixture",accessibleAlternative:"fixture",taskInstructions:master.items[0].tasks.map(t=>({taskId:t.id,text:"fixture",feedback:"fixture"}))}]};
const course:Curriculum={id:"fixture",version:"1",pair:local.pair,level:"A1",state:"reviewed",modules:[{id:"m",units:[{id:"u",lessons:[{id:"lesson",objectives:[{id:"o",frameworkRef:"synthetic",task:"fixture",skill:"reading",prerequisites:[]}],activities:master.items[0].tasks.map(t=>({id:t.id,objectiveId:"o",kind:"recognition",instruction:"fixture",accessibleAlternative:"fixture",rubric:{version:"1",variants:["x"],correctFeedback:"yes",retryFeedback:"retry"}}))}]}]}]};
const review:ReviewEvidence={curriculumId:course.id,version:course.version,pairId:"en-fr",linguistic:"fixture",pedagogical:"fixture",accessibility:"fixture",rights:"fixture",rubric:"fixture",sponsor:"fixture"};
const coverage:TrackEvidence={key:"en-fr:A1",curriculumId:course.id,version:course.version,inventoryVersion:inv.version,languageProfileReviewRef:"fixture",pairReviewRef:"fixture",rightsRef:"fixture",links:[{descriptorId:"d-A1",lessonId:"lesson",objectiveId:"o",activityId:"a",assessmentRef:"fixture",transferRef:"fixture",reviewRef:"fixture",status:"validated"}]};
const bindings:TaskBinding[]=master.items[0].tasks.map(t=>({taskId:t.id,lessonId:"lesson",activityId:t.id,runtimeRef:"fixture"}));
const approval:ProductionApproval={master,localisation:local,bindings,review:{digest:productionDigest(course,master,local,bindings,inv,coverage,review),linguistRef:"fixture",pedagogyRef:"fixture",localisationRef:"fixture",accessibilityRef:"fixture",rightsRef:"fixture",assessmentRef:"fixture",runtimeRef:"fixture",sponsorRef:"fixture"}};
test("synthetic release proof requires complete authored content, exact review digest, binding and individual descriptor coverage",()=>{
 assert.deepEqual(contentIssues(master,local,inv),[]);assert.deepEqual(bindingIssues(course,compose(master,local)!,bindings),[]);
 assert.equal(contentDigest({b:1,a:2}),contentDigest({a:2,b:1}));
 assert.equal(productionEligible(course,review,new Set(["en-fr"]),inv,coverage,approval),true);
 for(const bad of [undefined,{...approval,localisation:{...local,version:"changed"}},{...approval,bindings:bindings.slice(1)},{...approval,review:{...approval.review,rightsRef:""}},{...approval,master:{...master,items:[{...master.items[0],targetExample:"changed"}]}}])assert.equal(productionEligible(course,review,new Set(["en-fr"]),inv,coverage,bad),false);
 assert.equal(productionEligible(course,review,new Set(["en-fr"]),inv,{...coverage,links:[{...coverage.links[0],activityId:"p"}]},approval),false);
 assert.equal(productionEligible(course,review,new Set(["en-fr"]),null,coverage,approval),false);
 const entry={courseId:course.id,version:course.version,state:"reviewed" as const,authorId:"author",reviewerId:"reviewer"};const actor={id:"publisher",role:"publisher" as const};
 assert.equal(transition(entry,actor,"publish",course,review,new Set(["en-fr"]),inv,coverage),null);
 assert.equal(transition(entry,actor,"publish",course,review,new Set(["en-fr"]),inv,coverage,approval)?.state,"published");
});
test("missing local teaching, missing transfer, wrong descriptor section, wrong modality, and repeated transfer stimulus are detected",()=>{
 const noLocal={...local,items:[{...local.items[0],explanation:""}]};assert.ok(contentIssues(master,noLocal,inv).some(x=>x.includes("localised teaching")));
 const m={...master,items:[{...master.items[0],section:"listening" as const}]};assert.ok(contentIssues(m,local,inv).some(x=>x.includes("wrong-level/section")));assert.ok(contentIssues(m,local,inv).some(x=>x.includes("appropriate assessment")));
 const repeated={...master,items:[{...master.items[0],tasks:master.items[0].tasks.map(t=>t.stage==="transfer"?{...t,stimulus:"p"}:t)}]};assert.ok(contentIssues(repeated,local,inv).some(x=>x.includes("Transfer repeats")));
 const audio={...master,items:[{...master.items[0],tasks:master.items[0].tasks.map(t=>t.stage==="assessment"?{...t,mode:"audio" as const}:t)}]};assert.ok(bindingIssues(course,compose(audio,local)!,bindings).some(x=>x.includes("not supported")));
 assert.ok(contentIssues(master,{...local,items:[{...local.items[0],taskInstructions:[]}]},inv).length);
});

test("runtime binding rejects a structurally valid but different local instruction",()=>{const changed={...course,modules:course.modules.map(m=>({...m,units:m.units.map(u=>({...u,lessons:u.lessons.map(l=>({...l,activities:l.activities.map(a=>({...a,instruction:"unrelated"}))}))}))}))};assert.ok(bindingIssues(changed,compose(master,local)!,bindings).some(x=>x.includes("localised instruction mismatch")));});
