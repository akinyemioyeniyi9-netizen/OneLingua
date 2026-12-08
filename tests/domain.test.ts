import test from "node:test";
import assert from "node:assert/strict";
import {preferredLocale,parseAttempt,score,CAPABILITIES,FIXTURE_VERSION} from "../packages/domain/src/index.ts";
const id="9e27bd1f-9a65-4b76-9a48-3b539e879cb2";
test("preferred supported locale and transparent fallback",()=>{assert.equal(preferredLocale(["yo-NG","fr-FR","en-GB"]),"fr");assert.equal(preferredLocale(["ar-SA"]),"en");assert.equal(preferredLocale([]),"en");});
test("valid fixture attempt and deterministic score",()=>{assert.deepEqual(parseAttempt({id,version:FIXTURE_VERSION,answer:"TOKEN-B"}),{id,version:FIXTURE_VERSION,answer:"TOKEN-B"});assert.equal(score("TOKEN-B"),true);assert.equal(score("TOKEN-A"),false);});
test("reject malicious or unsupported attempts",()=>{for(const value of [null,[],{id,version:"old",answer:"TOKEN-B"},{id:"bad",version:FIXTURE_VERSION,answer:"TOKEN-B"},{id,version:FIXTURE_VERSION,answer:"TOKEN-Z"},{id,version:FIXTURE_VERSION,answer:"TOKEN-B",learner:"beta"},{id,version:FIXTURE_VERSION,answer:"TOKEN-B",correct:true}])assert.equal(parseAttempt(value),null);});
test("all production and conditional capabilities disabled",()=>{assert.ok(Object.values(CAPABILITIES).every(v=>v===false));});
