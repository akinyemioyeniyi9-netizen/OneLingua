import test from "node:test";import assert from "node:assert/strict";
import {LANGUAGES,parsePair} from "../packages/domain/src/learning.ts";
import {everydayLesson,everydayMaster,everydayLocalisation} from "../packages/domain/src/everyday-production.ts";
import {draftPdfSpec,draftPdfHtml,STARTER_PDF_TYPES,FOUNDATIONS_PDF_TYPES} from "../packages/domain/src/pdf-resources.ts";
import {contentIssues} from "../packages/domain/src/production-model.ts";
test("A1 original draft expressions compose for every directed pair, no approved coverage",()=>{
 let count=0;for(const i of LANGUAGES)for(const t of LANGUAGES){const p=parsePair(i,t);if(!p)continue;const lesson=everydayLesson(i,t)!;assert.equal(lesson.level,"A1");assert.equal(lesson.activities.length,6);assert.ok(lesson.activities.every(a=>a.meaning.trim()&&a.example.trim()));assert.ok(contentIssues(everydayMaster(t),everydayLocalisation(p),null).length);count++;}
 assert.equal(count,380);
});
test("PDF variants share exact original source, separate answers, correct scripts and no unsupported levels",()=>{
 for(const level of ["Pre-A1","A1"])for(const i of LANGUAGES)for(const t of LANGUAGES){if(i===t)continue;for(const type of STARTER_PDF_TYPES){const s=draftPdfSpec(i,t,level,type)!;assert.ok(s);assert.equal(s.status,"draft-not-reviewed");assert.equal(s.items.length,level==="A1"?6:5);assert.equal(s.items.every(x=>x.example===null),type!=="phrase-guide");if(type==="answer-key")assert.ok(s.items.every(x=>x.answers?.length===1));const html=draftPdfHtml(s);assert.match(html,/NOT REVIEWED/);assert.ok(html.includes('lang="'+i+'" dir="auto"'));if(type!=="workbook")assert.ok(html.includes('lang="'+t+'" dir="auto"'));}}
 assert.equal(draftPdfSpec("en","en","A1","workbook"),null);assert.equal(draftPdfSpec("en","fr","B2","workbook"),null);assert.ok(draftPdfSpec("en","fr","B2","reading-collection"));assert.equal(draftPdfSpec("en","fr","A1","../anything"),null);
 const s=draftPdfSpec("en","fr","Pre-A1","phrase-guide")!;assert.ok(draftPdfHtml({...s,items:[{id:"x",meaning:"<script>bad</script>",example:"&"}]}).includes("&lt;script&gt;"));assert.ok(!draftPdfHtml({...s,items:[{id:"x",meaning:"<script>bad</script>",example:"&"}]}).includes("<script>"));
});

import {DRAFT_ITEMS,DRAFT_LESSONS} from "../packages/domain/src/course-draft.ts";
test("all detailed French PDF categories use existing versioned interactive items; no invented other-pair content",()=>{
 for(const level of ["Pre-A1","A1"])for(const type of FOUNDATIONS_PDF_TYPES){const s=draftPdfSpec("en","fr",level,type)!;assert.ok(s?.items.length);assert.equal(s.masterVersion,["coursebook","revision-guide","assessment-practice","foundations-answer-key"].includes(type)?"foundations-3+foundation-transfer-v2":"foundations-3");assert.equal(!!draftPdfSpec("ja","fr",level,type),!["coursebook","revision-guide","assessment-practice"].includes(type));for(const row of s.items){if(row.id.includes("-self-check-"))continue;const source=DRAFT_ITEMS.find(i=>i.id===row.id)!;assert.ok(source);assert.equal(DRAFT_LESSONS.find(l=>l.id===source.lesson)?.level,level);assert.notEqual(source.objective.skill,"listening");assert.equal(row.meaning,source.activity.instruction);if(type==="assessment-practice"){assert.equal(row.teaching,undefined);assert.equal(row.answers,undefined);}else if(type==="foundations-answer-key")assert.deepEqual(row.answers,source.activity.rubric?.variants);else assert.equal(row.teaching,source.teaching);}
 const html=draftPdfHtml(s);assert.match(html,/NOT REVIEWED/);assert.ok(!html.includes("CEFR certified"));}
});

import {readingLesson,readingMaster,readingLocalisation} from "../packages/domain/src/context-reading.ts";
test("A2 contextual reading across all pairs uses real passages and separate model responses",()=>{
 let count=0;for(const i of LANGUAGES)for(const t of LANGUAGES){const p=parsePair(i,t);if(!p)continue;const lesson=readingLesson(i,t)!;assert.equal(lesson.items.length,2);assert.ok(contentIssues(readingMaster(t),readingLocalisation(p),null).length);const workbook=draftPdfSpec(i,t,"A2","reading-collection")!,key=draftPdfSpec(i,t,"A2","foundations-answer-key")!;assert.equal(workbook.items.length,2);for(const [n,item] of lesson.items.entries()){assert.equal(workbook.items[n].passage,item.passage);assert.equal(workbook.items[n].meaning,item.question);assert.equal(workbook.items[n].answers,undefined);assert.equal(workbook.items[n].teaching,undefined);assert.deepEqual(key.items[n].answers,[item.modelAnswer]);assert.equal(key.items[n].teaching,item.translation);}assert.match(draftPdfHtml(workbook),/NOT REVIEWED/);assert.ok(draftPdfSpec(i,t,"A2","grammar-guide"));count++;}assert.equal(count,380);
});

test("B1 community scenario composes across every directed pair, with separate draft model responses and no false completeness",()=>{
 let count=0;for(const i of LANGUAGES)for(const t of LANGUAGES){const p=parsePair(i,t);if(!p)continue;const lesson=readingLesson(i,t,"B1")!;assert.equal(lesson.items.length,1);const item=lesson.items[0];assert.ok(item.passage.length>40&&item.question.length>10&&item.modelAnswer.length>10);assert.equal(readingMaster(t,"B1").level,"B1");assert.ok(contentIssues(readingMaster(t,"B1"),readingLocalisation(p,"B1"),null).length);const work=draftPdfSpec(i,t,"B1","reading-collection")!,key=draftPdfSpec(i,t,"B1","foundations-answer-key")!;assert.equal(work.items[0].passage,item.passage);assert.equal(work.items[0].answers,undefined);assert.equal(work.items[0].teaching,undefined);assert.deepEqual(key.items[0].answers,[item.modelAnswer]);assert.equal(key.items[0].teaching,item.translation);assert.equal(work.status,"draft-not-reviewed");assert.ok(draftPdfSpec(i,t,"B1","grammar-guide"));count++;}assert.equal(count,380);
});

test("advanced reading has an original, distinct draft scenario at each level for every directed pair",()=>{
 let count=0;for(const i of LANGUAGES)for(const t of LANGUAGES){const p=parsePair(i,t);if(!p)continue;const passages=new Set<string>();for(const level of ["B2","C1","C2"] as const){const lesson=readingLesson(i,t,level)!;assert.equal(lesson.items.length,1);const item=lesson.items[0];assert.ok(item.passage.length>35&&item.question.length>8&&item.modelAnswer.length>8);assert.equal(readingMaster(t,level).level,level);assert.ok(contentIssues(readingMaster(t,level),readingLocalisation(p,level),null).length);assert.ok(!passages.has(item.passage));passages.add(item.passage);const work=draftPdfSpec(i,t,level,"reading-collection")!,key=draftPdfSpec(i,t,level,"foundations-answer-key")!;assert.equal(work.items[0].passage,item.passage);assert.equal(work.items[0].answers,undefined);assert.equal(work.items[0].teaching,undefined);assert.deepEqual(key.items[0].answers,[item.modelAnswer]);assert.equal(key.items[0].teaching,item.translation);assert.equal(work.status,"draft-not-reviewed");assert.ok(draftPdfSpec(i,t,level,"grammar-guide"));count++;}}assert.equal(count,1140);
});

test("all supported pair-level PDF specifications expose only real source material and separate answers",()=>{
 let count=0;let tracks=0;
 for(const i of LANGUAGES)for(const t of LANGUAGES){if(i===t)continue;for(const level of ["Pre-A1","A1","A2","B1","B2","C1","C2"] as const){
  tracks++;
  const reading=level!=="Pre-A1"&&level!=="A1";
  const detailed=!reading&&i==="en"&&t==="fr";const expected=detailed?[...STARTER_PDF_TYPES,...FOUNDATIONS_PDF_TYPES]:reading?["phrase-guide","vocabulary-guide","grammar-guide","phonetics-guide","reading-collection","foundations-answer-key"]:[...STARTER_PDF_TYPES,"vocabulary-guide","grammar-guide","phonetics-guide","reading-collection","foundations-answer-key"];
  for(const type of [...STARTER_PDF_TYPES,...FOUNDATIONS_PDF_TYPES]){
   const s=draftPdfSpec(i,t,level,type);assert.equal(!!s,expected.includes(type),i+"-"+t+" "+level+" "+type);if(!s)continue;count++;
   assert.ok(s.items.length);const html=draftPdfHtml(s);assert.match(html,/NOT REVIEWED/);assert.match(html,/<html lang="en">/);assert.equal((html.match(/<h1>/g)||[]).length,1);
   if(type==="assessment-practice"||type==="workbook"){assert.ok(s.items.every(x=>!x.answers&&!x.teaching&&x.example===null));assert.match(html,/Write your response here:/);assert.ok(!html.includes("________________________________"));}
   if(reading&&type==="foundations-answer-key")assert.ok(s.items.every(x=>x.answers?.length&&x.teaching&&x.passage));
  }
 }}
 assert.equal(tracks,2660);assert.equal(count,17486); // 11,774 unavailable category/track combinations remain in B7; no fabricated documents.
});

import {studyExtract,extractMaster,extractLocalisation,EXTRACT_ROWS,EXTRACT_VERSION} from "../packages/domain/src/resource-extracts.ts";
test("new draft extracts are traceable to shared original language-specific examples and preserve missing validation",()=>{
 const levels=["Pre-A1","A1","A2","B1","B2","C1","C2"] as const;
 for(const t of LANGUAGES){assert.equal(EXTRACT_ROWS[t].length,7);assert.equal(new Set(EXTRACT_ROWS[t].map(r=>r[0])).size,7);}
 let count=0;
 for(const i of LANGUAGES)for(const t of LANGUAGES){const p=parsePair(i,t);if(!p)continue;for(const level of levels){
  const e=studyExtract(i,t,level)!;assert.ok(e);assert.notEqual(e.first.target,e.second.target);assert.ok(e.grammarNote.length>20&&e.sound.note.length>15);
  assert.ok(contentIssues(extractMaster(t,level),extractLocalisation(p,level),null).length);
  const isAdvanced=level!=="Pre-A1"&&level!=="A1";
  if(isAdvanced||i!=="en"||t!=="fr"){
   const g=draftPdfSpec(i,t,level,"grammar-guide")!,s=draftPdfSpec(i,t,level,"phonetics-guide")!;
   assert.equal(g.masterVersion,EXTRACT_VERSION);assert.equal(g.items[0].example,e.first.target);assert.equal(g.items[0].extraTarget,e.second.target);assert.equal(g.items[0].note,e.grammarNote);
   assert.equal(s.items[0].example,e.sound.target);assert.equal(s.items[0].note,e.sound.note);assert.match(draftPdfHtml(g),/lang="en"><strong>Draft editorial note/);
   assert.match(draftPdfHtml(s),/not an audio lesson or pronunciation assessment/);
  }
  if(isAdvanced){const phrases=draftPdfSpec(i,t,level,"phrase-guide")!,v=draftPdfSpec(i,t,level,"vocabulary-guide")!;assert.equal(phrases.items.length,2);assert.equal(phrases.items[1].example,e.second.target);assert.equal(v.items[0].example,e.word.target);}
  else if(i!=="en"||t!=="fr"){const r=draftPdfSpec(i,t,level,"reading-collection")!,key=draftPdfSpec(i,t,level,"foundations-answer-key")!;assert.equal(r.items[0].passage,e.reading?.passage);assert.equal(r.items[0].answers,undefined);assert.deepEqual(key.items.find(x=>x.id==="study-reading")?.answers,[e.reading?.answer]);}
  count++;
 }}assert.equal(count,2660);
});

import {FOUNDATION_TRANSFER} from "../packages/domain/src/foundation-transfer.ts";
test("French foundation transfer tasks are sourced consistently and assessment answers are separate",()=>{
 for(const level of ["Pre-A1","A1"] as const){
 const tasks=FOUNDATION_TRANSFER.filter(r=>r.level===level);const practice=draftPdfSpec("en","fr",level,"assessment-practice")!,key=draftPdfSpec("en","fr",level,"foundations-answer-key")!;
 assert.equal(practice.items.filter(r=>r.id.includes("-self-check-")).length,tasks.length*2);
 for(const t of tasks)for(const [kind,prompt,model] of [["assessment",t.assessment,t.assessmentModel],["transfer",t.transfer,t.transferModel]]){
 const id=t.lesson+"-self-check-"+kind;const p=practice.items.find(r=>r.id===id)!,a=key.items.find(r=>r.id===id)!;
 assert.equal(p.meaning,prompt);assert.equal(p.answers,undefined);assert.equal(p.teaching,undefined);assert.equal(p.note,undefined);assert.deepEqual(a.answers,[model]);
 }
 }
});

test("resource contracts prevent duplicate coursebooks, assessments and reading aliases",()=>{
 const pair=["en","pl"] as const,level="Pre-A1";
 for(const type of ["coursebook","revision-guide","assessment-practice"])assert.equal(draftPdfSpec(...pair,level,type),null);
 const phrase=draftPdfSpec(...pair,level,"phrase-guide")!,vocabulary=draftPdfSpec(...pair,level,"vocabulary-guide")!,workbook=draftPdfSpec(...pair,level,"workbook")!,key=draftPdfSpec(...pair,level,"answer-key")!,reading=draftPdfSpec(...pair,level,"reading-collection")!,readingKey=draftPdfSpec(...pair,level,"foundations-answer-key")!;
 assert.notDeepEqual(phrase.items,vocabulary.items);assert.deepEqual(workbook.items.map(x=>x.id),key.items.map(x=>x.id));assert.ok(workbook.items.every(x=>!x.answers&&x.example===null));assert.deepEqual(key.items.map(x=>x.answers?.[0]),phrase.items.map(x=>x.example));assert.deepEqual(readingKey.items.map(x=>x.id),reading.items.map(x=>x.id));assert.ok(readingKey.items.every(x=>x.answers?.length));
 for(const level of ["Pre-A1","A1"]){const course=draftPdfSpec("en","fr",level,"coursebook")!,revision=draftPdfSpec("en","fr",level,"revision-guide")!;assert.ok(course.items.length>revision.items.length);assert.match(draftPdfHtml(revision),/condensed review/);}
 for(const level of ["A2","B1","B2","C1","C2"])for(const type of ["coursebook","revision-guide","assessment-practice","workbook","answer-key"])assert.equal(draftPdfSpec("en","pl",level,type),null);
 assert.match(draftPdfHtml(readingKey),/Reading practice answer key/);
});
