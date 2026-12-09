import test from "node:test";import assert from "node:assert/strict";import {randomUUID} from "node:crypto";
import {DRAFT_COURSE,DRAFT_A1_COURSE,DRAFT_TRACK,DRAFT_LESSONS,DRAFT_ITEMS,parseCourseCommand,scoreCourseAttempt,draftProgress} from "../packages/domain/src/course-draft.ts";
import {RELEASED_PAIRS,publicationEligible} from "../packages/domain/src/learning.ts";
test("draft remains unreleased and scope/version/fields are strict",()=>{
 assert.equal(RELEASED_PAIRS.length,0);assert.equal(publicationEligible(DRAFT_COURSE,null,new Set(["en-fr"])),false);
 assert.equal(DRAFT_ITEMS.length,104);
 const base={action:"attempt",courseId:DRAFT_TRACK.id,version:DRAFT_TRACK.version,id:randomUUID(),itemId:"accent",answer:"plai\u0302t",assisted:false};
 const command=parseCourseCommand(base);assert.ok(command?.action==="attempt");assert.equal(scoreCourseAttempt(command).status,"correct");
 assert.equal(parseCourseCommand({...base,version:"1"}),null);assert.equal(parseCourseCommand({...base,version:"2"}),null);assert.equal(parseCourseCommand({...base,itemId:"unknown"}),null);assert.equal(parseCourseCommand({...base,correct:true}),null);
 const wrong=parseCourseCommand({...base,answer:"plait"});assert.ok(wrong?.action==="attempt");assert.equal(scoreCourseAttempt(wrong).status,"retry");
});
test("progress separates objectives, help, retries and duplicate events",()=>{
 const first={id:randomUUID(),itemId:"greeting",occurredAt:1000,assisted:true,correct:true};
 const second={...first,id:randomUUID(),assisted:false};
 const third={...second,id:randomUUID(),itemId:"reading",correct:false};
 const p=draftProgress([first,second,second,third]);assert.equal(p.demonstrated,1);assert.equal(p.total,104);assert.equal(p.items[0].assisted,1);assert.equal(p.items[0].independentCorrect,1);assert.equal(p.items[1].independentRetry,1);assert.throws(()=>draftProgress([second,{...second,correct:false}]));
});

test("listening cannot be represented as independent evidence by changing client input",()=>{const input=parseCourseCommand({action:"attempt",courseId:DRAFT_TRACK.id,version:DRAFT_TRACK.version,id:randomUUID(),itemId:"listening",answer:"hello",assisted:false});assert.ok(input?.action==="attempt");assert.equal(input.assisted,true);assert.equal(scoreCourseAttempt(input).status,"correct");});

import {readFileSync} from "node:fs";
test("complete candidate coverage, unique IDs, valid rubrics and migration alignment",()=>{
 assert.equal(DRAFT_LESSONS.length,20);assert.equal(DRAFT_LESSONS.filter(l=>l.level==="Pre-A1").length,8);assert.equal(DRAFT_LESSONS.filter(l=>l.level==="A1").length,12);
 assert.equal(new Set(DRAFT_ITEMS.map(i=>i.id)).size,DRAFT_ITEMS.length);
 const sql=readFileSync("infra/migrations/007_foundation_linguistic_corrections.sql","utf8");const allowed=sql.split("version IN ('2','3') AND item_id IN (")[1].split("))")[0].match(/'[^']+'/g)?.map(s=>s.slice(1,-1));assert.deepEqual(new Set(allowed),new Set(DRAFT_ITEMS.map(i=>i.id)));
 for(const lesson of DRAFT_LESSONS){assert.ok(lesson.phrase&&lesson.meaning&&lesson.objective);assert.ok(DRAFT_ITEMS.filter(i=>i.lesson===lesson.id).length>=4);}
 for(const item of DRAFT_ITEMS){for(const answer of item.activity.rubric!.variants){const cmd=parseCourseCommand({action:"attempt",courseId:DRAFT_TRACK.id,version:DRAFT_TRACK.version,id:randomUUID(),itemId:item.id,answer,assisted:false});assert.ok(cmd?.action==="attempt");assert.equal(scoreCourseAttempt(cmd).status,"correct");assert.equal(cmd.assisted,item.objective.skill==="listening");}const bad=parseCourseCommand({action:"attempt",courseId:DRAFT_TRACK.id,version:DRAFT_TRACK.version,id:randomUUID(),itemId:item.id,answer:"__wrong_fixture__",assisted:false});assert.ok(bad?.action==="attempt");assert.equal(scoreCourseAttempt(bad).status,"retry");}
 assert.equal(draftProgress([]).independentTotal,85);assert.equal(DRAFT_ITEMS.filter(i=>i.objective.skill==="phonetics").length,7);
 for(const c of [DRAFT_COURSE,DRAFT_A1_COURSE]){assert.equal(c.state,"draft");const e={curriculumId:c.id,version:c.version,pairId:"en-fr",linguistic:"test-only",pedagogical:"test-only",accessibility:"test-only",rights:"test-only",rubric:"test-only",sponsor:"test-only"};assert.equal(publicationEligible({...c,state:"reviewed"},e,new Set(["en-fr"])),true,"structural fixture only");assert.equal(publicationEligible(c,e,new Set(["en-fr"])),false);}
});

import {FOUNDATION_TRANSFER} from "../packages/domain/src/foundation-transfer.ts";
test("every existing foundation lesson has a distinct assessment, novel transfer and optional oral task",()=>{
 assert.equal(FOUNDATION_TRANSFER.length,20);
 assert.deepEqual(new Set(FOUNDATION_TRANSFER.map(r=>r.lesson)),new Set(DRAFT_LESSONS.map(l=>l.id)));
 for(const r of FOUNDATION_TRANSFER){assert.ok(r.assessment&&r.assessmentModel&&r.transfer&&r.transferModel&&r.criterion&&r.oral);assert.notEqual(r.assessment,r.transfer);assert.equal(r.level,DRAFT_LESSONS.find(l=>l.id===r.lesson)?.level);}
});

test("v3 corrects every reviewed standalone reading stimulus, partitive ambiguity and gender explanation",()=>{
 assert.equal(DRAFT_TRACK.version,"3");
 const stimuli={"days":"Ouvert lundi à 9 h.","classroom":"Écoutez puis écrivez.","routine":"À sept heures, je me lève. À huit heures, je prends le bus.","home":"Mon appartement a deux chambres et une cuisine.","food":"Menu : soupe 5 €, sandwich 6 €, café 2 €.","shopping":"Chemise 18 € ; pantalon 25 € ; sac 12 €.","transport":"Lyon 10 h 20, voie 3. Lille 10 h 45, voie 5.","directions":"Allez tout droit, puis tournez à gauche.","hobbies":"Nora aime lire mais elle n’aime pas danser.","weather":"Aujourd’hui, il pleut. Demain, il fait beau.","health":"Léo dit : « J’ai mal au dos. »","appointments":"Rendez-vous jeudi, 14 h, à la bibliothèque.","work":"Mina travaille dans une école. Elle commence à huit heures.","messages":"Salut ! On se voit samedi à 15 h au café. À bientôt !"};
 for(const [lesson,stimulus] of Object.entries(stimuli))assert.ok(DRAFT_ITEMS.find(i=>i.id===lesson+"-reading")!.activity.instruction.includes(stimulus));
 assert.match(DRAFT_ITEMS.find(i=>i.id==="reading")!.activity.instruction,/« Bonjour, Madame\. »/);
 assert.match(DRAFT_ITEMS.find(i=>i.id==="food-grammar")!.activity.instruction,/partitive article/);
 assert.match(DRAFT_ITEMS.find(i=>i.id==="work-grammar")!.teaching,/étudiante/);
 assert.match(DRAFT_ITEMS.find(i=>i.id==="work-listening")!.teaching,/étudiante/);
 assert.match(FOUNDATION_TRANSFER.find(r=>r.lesson==="numbers")!.transferModel,/Quatre cahiers/);
});
