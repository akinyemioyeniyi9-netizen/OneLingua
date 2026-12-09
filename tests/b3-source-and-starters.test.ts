import test from "node:test";import assert from "node:assert/strict";
import {LANGUAGES,parsePair} from "../packages/domain/src/learning.ts";
import {COVERAGE_SECTIONS,OFFICIAL_INVENTORY,inventoryIssues} from "../packages/domain/src/curriculum-coverage.ts";
import {CEFR_PUBLICATION,SOURCE_PAGE_RANGES,SOURCE_BANDS,parentLevel,CANDIDATE_LOCATORS,locatorIssues} from "../packages/domain/src/cefr-source-locators.ts";
import {STARTER_KEYS,STARTER_PHRASES,STARTER_VARIETY,starterLesson,checkStarter,starterSummary} from "../packages/domain/src/multilingual-starters.ts";
test("source metadata covers all internal sections and preserves plus bands; partial locators cannot clear inventory",()=>{
 assert.equal(CEFR_PUBLICATION.year,2020);assert.deepEqual(new Set(SOURCE_PAGE_RANGES.map(r=>r[0])),new Set(COVERAGE_SECTIONS));assert.equal(SOURCE_BANDS.length,10);assert.equal(parentLevel("A2+"),"A2");assert.equal(parentLevel("B1+"),"B1");assert.equal(parentLevel("B2+"),"B2");
 assert.equal(CANDIDATE_LOCATORS.length,16);assert.equal(CANDIDATE_LOCATORS.filter(r=>r.level==="A1").length,2);assert.deepEqual(locatorIssues(CANDIDATE_LOCATORS),[]);assert.ok(locatorIssues([...CANDIDATE_LOCATORS,CANDIDATE_LOCATORS[0]]).length);assert.ok(inventoryIssues(OFFICIAL_INVENTORY).length);
});
test("all 380 directed pairs have five actual original starter examples in target and instruction language; no release credit",()=>{
 assert.deepEqual(Object.keys(STARTER_PHRASES).sort(),[...LANGUAGES].sort());assert.deepEqual(Object.keys(STARTER_VARIETY).sort(),[...LANGUAGES].sort());
 const ids=new Set<string>();for(const instruction of LANGUAGES)for(const target of LANGUAGES){const pair=parsePair(instruction,target),lesson=starterLesson(instruction,target);if(!pair){assert.equal(lesson,null);continue;}assert.ok(lesson);assert.equal(lesson.state,"draft");assert.equal(lesson.level,"Pre-A1");assert.equal(lesson.activities.length,STARTER_KEYS.length);ids.add(lesson.id);for(const [i,item] of lesson.activities.entries()){assert.ok(item.meaning.trim()&&item.example.trim());assert.equal(item.meaning,STARTER_PHRASES[instruction][i]);assert.equal(item.example,STARTER_PHRASES[target][i]);assert.equal(checkStarter(pair,item.id,item.example.normalize("NFD")),"matches-example");assert.equal(checkStarter(pair,item.id,"__wrong__"),"retry");assert.equal(checkStarter(pair,"wrong",item.example),"unavailable");}}
 assert.equal(ids.size,380);assert.deepEqual(starterSummary(),{languages:20,directedPairs:380,examples:100,pairedActivities:1900});
 assert.equal(starterLesson("ja","yo")?.activities[0].meaning,"こんにちは");assert.equal(starterLesson("ja","yo")?.activities[0].example,"Báwo ni?");
});

import {SEARCH_SAMPLE_GROUPS,SEARCH_SAMPLE_COUNT} from "../packages/domain/src/cefr-source-locators.ts";
test("official search-page sample metadata is not an exhaustive inventory or a release gate",()=>{
 assert.equal(SEARCH_SAMPLE_GROUPS.length,7);assert.equal(SEARCH_SAMPLE_COUNT,15);
 assert.equal(new Set(SEARCH_SAMPLE_GROUPS.map(x=>x.section+":"+x.band+":"+x.scale)).size,7);
 assert.ok(SEARCH_SAMPLE_GROUPS.every(x=>COVERAGE_SECTIONS.includes(x.section)&&SOURCE_BANDS.includes(x.band)&&Number.isInteger(x.count)&&x.count>0));
 assert.ok(inventoryIssues(OFFICIAL_INVENTORY).length);
});
