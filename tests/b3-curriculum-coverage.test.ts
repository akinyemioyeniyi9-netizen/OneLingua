import test from "node:test";import assert from "node:assert/strict";
import {LANGUAGES,LEVELS,type Curriculum,type ReviewEvidence} from "../packages/domain/src/learning.ts";
import {FRAMEWORK_SOURCE,FRAMEWORK_EDITION,COVERAGE_SECTIONS,LANGUAGE_PROFILES,REQUIRED_TRACKS,OFFICIAL_INVENTORY,TRACK_EVIDENCE,inventoryIssues,auditTrack,completePublicationEligible,globalCoverageSummary,type DescriptorInventory,type TrackEvidence} from "../packages/domain/src/curriculum-coverage.ts";
import {DRAFT_COURSE,DRAFT_A1_COURSE} from "../packages/domain/src/course-draft.ts";
test("all 20 languages, 380 directional pairs, all seven level tracks and script profiles are explicit",()=>{
 assert.deepEqual(Object.keys(LANGUAGE_PROFILES).sort(),[...LANGUAGES].sort());assert.equal(REQUIRED_TRACKS.length,2660);assert.equal(new Set(REQUIRED_TRACKS.map(t=>t.key)).size,2660);
 for(const l of LANGUAGES){assert.equal(REQUIRED_TRACKS.filter(t=>t.pair.target===l).length,133);assert.ok(LANGUAGE_PROFILES[l].script&&LANGUAGE_PROFILES[l].reviewFocus.length);}
 assert.equal(REQUIRED_TRACKS.filter(t=>t.level==="A1").length,380);assert.equal(REQUIRED_TRACKS.filter(t=>t.pair.instruction===t.pair.target).length,0);
 assert.equal(globalCoverageSummary().completeTracks,0);assert.equal(globalCoverageSummary().inventoryReady,false);assert.equal(TRACK_EVIDENCE.length,0);
});
test("real draft courses cannot be declared complete from lesson counts or structural reviews",()=>{
 for(const c of [DRAFT_COURSE,DRAFT_A1_COURSE]){const a=auditTrack(c,OFFICIAL_INVENTORY,null);assert.equal(a.complete,false);assert.equal(a.required,null);assert.equal(a.validated,0);assert.equal(completePublicationEligible(c,null,new Set(["en-fr"])),false);}
});
const descriptor=(level:typeof LEVELS[number])=>({id:"test-"+level,level,section:"reading" as const,sourceLocator:"SYNTHETIC TEST, NOT CEFR"});
const fixtureInventory:DescriptorInventory={edition:FRAMEWORK_EDITION,version:"fixture",source:FRAMEWORK_SOURCE,completeReviewRef:"test-only",rightsRef:"test-only",descriptors:LEVELS.map(descriptor),levelSections:LEVELS.flatMap(level=>COVERAGE_SECTIONS.map(section=>({level,section,status:section==="reading"?"applicable" as const:"no-descriptor" as const,reviewRef:"synthetic-only"})))};
const course:Curriculum={id:"fixture",version:"v1",pair:{instruction:"en",target:"fr"},level:"A1",state:"reviewed",modules:[{id:"m",units:[{id:"u",lessons:[{id:"l",objectives:[{id:"o",frameworkRef:"test",task:"Synthetic task",skill:"reading",prerequisites:[]}],activities:[{id:"a",objectiveId:"o",instruction:"test",kind:"recognition",accessibleAlternative:"text",rubric:{version:"1",variants:["x"],correctFeedback:"yes",retryFeedback:"retry"}}]}]}]}]};
const review:ReviewEvidence={curriculumId:course.id,version:course.version,pairId:"en-fr",linguistic:"test",pedagogical:"test",accessibility:"test",rights:"test",rubric:"test",sponsor:"test"};
const evidence:TrackEvidence={key:"en-fr:A1",curriculumId:course.id,version:course.version,inventoryVersion:"fixture",languageProfileReviewRef:"test",pairReviewRef:"test",rightsRef:"test",links:[{descriptorId:"test-A1",lessonId:"l",objectiveId:"o",activityId:"a",assessmentRef:"test",transferRef:"test",reviewRef:"test",status:"validated"}]};
test("synthetic policy fixture fails closed on missing descriptors, evidence, version, modality mapping or unvalidated links",()=>{
 assert.deepEqual(inventoryIssues(fixtureInventory),[]);assert.equal(auditTrack(course,fixtureInventory,evidence).complete,true);
 assert.equal(completePublicationEligible(course,review,new Set(["en-fr"]),fixtureInventory,evidence),true);
 assert.equal(completePublicationEligible(course,review,new Set(["en-fr"])),false);
 assert.equal(auditTrack(course,{...fixtureInventory,levelSections:fixtureInventory.levelSections.slice(1)},evidence).complete,false);
 assert.equal(auditTrack(course,{...fixtureInventory,descriptors:[...fixtureInventory.descriptors,{...descriptor("A1"),id:"test-A1-extra"}]},evidence).missing.includes("test-A1-extra"),true);
 for(const bad of [{...evidence,key:"fr-en:A1"},{...evidence,version:"old"},{...evidence,links:[]},{...evidence,links:[{...evidence.links[0],status:"draft" as const}]},{...evidence,links:[{...evidence.links[0],activityId:"other"}]},{...evidence,links:[{...evidence.links[0],transferRef:""}]}])assert.equal(auditTrack(course,fixtureInventory,bad).complete,false);
});
