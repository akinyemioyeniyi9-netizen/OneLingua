import test from "node:test";
import assert from "node:assert/strict";
import {fixtureEnabled,requestAllowed,signSession,readSession} from "../apps/web/lib/fixture-session.ts";
const secret="a".repeat(64),env={ONELINGUA_FIXTURE_MODE:"local",FIXTURE_SECRET:secret};
test("fixture defaults closed and hosted platforms excluded",()=>{assert.equal(fixtureEnabled({}),false);assert.equal(fixtureEnabled(env),true);assert.equal(fixtureEnabled({...env,VERCEL:"1"}),false);assert.equal(fixtureEnabled({...env,FIXTURE_SECRET:"weak"}),false);});
test("strict local origin and host for mutation",()=>{const request=(host:string,origin:string)=>new Request("http://127.0.0.1:3000",{headers:{host,origin}});assert.equal(requestAllowed(request("127.0.0.1:3000","http://127.0.0.1:3000"),true,env),true);assert.equal(requestAllowed(request("127.0.0.1:3000","https://other.test"),true,env),false);assert.equal(requestAllowed(request("example.test","http://127.0.0.1:3000"),true,env),false);});
test("signed session is tamper evident, expiring and bound to secret",()=>{const token=signSession("alpha",secret,100);assert.equal(readSession(token,secret,100),"alpha");assert.equal(readSession(token,secret,3700),null);assert.equal(readSession(token,"b".repeat(64),100),null);assert.equal(readSession(token+"x",secret,100),null);assert.equal(readSession(undefined,secret,100),null);});
