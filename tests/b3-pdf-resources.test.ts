import test from "node:test";import assert from "node:assert/strict";
import {LANGUAGES,parsePair} from "../packages/domain/src/learning.ts";
import {everydayLesson,everydayMaster,everydayLocalisation} from "../packages/domain/src/everyday-production.ts";
import {draftPdfSpec,draftPdfHtml,DRAFT_PDF_TYPES} from "../packages/domain/src/pdf-resources.ts";
import {contentIssues} from "../packages/domain/src/production-model.ts";
test("A1 original draft expressions compose for every directed pair, no approved coverage",()=>{
 let count=0;for(const i of LANGUAGES)for(const t of LANGUAGES){const p=parsePair(i,t);if(!p)continue;const lesson=everydayLesson(i,t)!;assert.equal(lesson.level,"A1");assert.equal(lesson.activities.length,6);assert.ok(lesson.activities.every(a=>a.meaning.trim()&&a.example.trim()));assert.ok(contentIssues(everydayMaster(t),everydayLocalisation(p),null).length);count++;}
 assert.equal(count,380);
});
test("PDF variants share exact original source, separate answers, correct scripts and no unsupported levels",()=>{
 for(const level of ["Pre-A1","A1"])for(const i of LANGUAGES)for(const t of LANGUAGES){if(i===t)continue;for(const type of DRAFT_PDF_TYPES){const s=draftPdfSpec(i,t,level,type)!;assert.ok(s);assert.equal(s.status,"draft-not-reviewed");assert.equal(s.items.length,level==="A1"?6:5);assert.equal(s.items.every(x=>x.example===null),type==="workbook");const html=draftPdfHtml(s);assert.match(html,/NOT REVIEWED/);assert.ok(html.includes('lang="'+i+'" dir="auto"'));if(type!=="workbook")assert.ok(html.includes('lang="'+t+'" dir="auto"'));}}
 assert.equal(draftPdfSpec("en","en","A1","workbook"),null);assert.equal(draftPdfSpec("en","fr","B2","workbook"),null);assert.equal(draftPdfSpec("en","fr","A1","../anything"),null);
 const s=draftPdfSpec("en","fr","Pre-A1","phrase-guide")!;assert.ok(draftPdfHtml({...s,items:[{id:"x",meaning:"<script>bad</script>",example:"&"}]}).includes("&lt;script&gt;"));assert.ok(!draftPdfHtml({...s,items:[{id:"x",meaning:"<script>bad</script>",example:"&"}]}).includes("<script>"));
});
