import test from "node:test";import assert from "node:assert/strict";import {randomUUID} from "node:crypto";
import {DRAFT_COURSE,DRAFT_ITEMS,parseCourseCommand,scoreCourseAttempt,draftProgress} from "../packages/domain/src/course-draft.ts";
import {RELEASED_PAIRS,publicationEligible} from "../packages/domain/src/learning.ts";
test("draft remains unreleased and scope/version/fields are strict",()=>{
 assert.equal(RELEASED_PAIRS.length,0);assert.equal(publicationEligible(DRAFT_COURSE,null,new Set(["en-fr"])),false);
 assert.equal(DRAFT_ITEMS.length,8);
 const base={action:"attempt",courseId:DRAFT_COURSE.id,version:"1",id:randomUUID(),itemId:"accent",answer:"plai\u0302t",assisted:false};
 const command=parseCourseCommand(base);assert.ok(command?.action==="attempt");assert.equal(scoreCourseAttempt(command).status,"correct");
 assert.equal(parseCourseCommand({...base,version:"2"}),null);assert.equal(parseCourseCommand({...base,itemId:"unknown"}),null);assert.equal(parseCourseCommand({...base,correct:true}),null);
 const wrong=parseCourseCommand({...base,answer:"plait"});assert.ok(wrong?.action==="attempt");assert.equal(scoreCourseAttempt(wrong).status,"retry");
});
test("progress separates objectives, help, retries and duplicate events",()=>{
 const first={id:randomUUID(),itemId:"greeting",occurredAt:1000,assisted:true,correct:true};
 const second={...first,id:randomUUID(),assisted:false};
 const third={...second,id:randomUUID(),itemId:"reading",correct:false};
 const p=draftProgress([first,second,second,third]);assert.equal(p.demonstrated,1);assert.equal(p.total,8);assert.equal(p.items[0].assisted,1);assert.equal(p.items[0].independentCorrect,1);assert.equal(p.items[1].independentRetry,1);assert.throws(()=>draftProgress([second,{...second,correct:false}]));
});

test("listening cannot be represented as independent evidence by changing client input",()=>{const input=parseCourseCommand({action:"attempt",courseId:DRAFT_COURSE.id,version:"1",id:randomUUID(),itemId:"listening",answer:"hello",assisted:false});assert.ok(input?.action==="attempt");assert.equal(input.assisted,true);assert.equal(scoreCourseAttempt(input).status,"correct");});
