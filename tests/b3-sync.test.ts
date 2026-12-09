import test from "node:test";import assert from "node:assert/strict";import {randomUUID,randomBytes} from "node:crypto";
import {register,login,deleteAccount,closeAccounts,listLearningAttempts,submitLearningAttempt} from "../apps/web/lib/accounts.ts";
import {SYNC_VERSION,parseSyncInput} from "../packages/domain/src/sync-fixture.ts";
test("B3 account-scoped sync: server scoring, deduplication, conflict, separate sessions and deletion",async()=>{
 const name="sync_"+randomBytes(4).toString("hex"),password="fictional-sync-pass-1";const input={id:randomUUID(),version:SYNC_VERSION,answer:"LUMA-7",assisted:false,occurredAt:Date.now()};
 try{const a=await register(name,password),b=await register(name+"_b",password);assert.ok(a&&b);const second=await login(name,password);assert.ok(second);
 assert.equal((await submitLearningAttempt(a.session,a.account.id,{...input,correct:true})).status,"invalid");
 assert.equal((await submitLearningAttempt(a.session,b.account.id,input)).status,"unauthorized");
 assert.equal((await submitLearningAttempt(undefined,a.account.id,input)).status,"unauthorized");
 const added=await submitLearningAttempt(a.session,a.account.id,input);assert.equal(added.status,"added");if(added.status==="added")assert.equal(added.record.correct,true);
 assert.equal((await submitLearningAttempt(second.session,a.account.id,input)).status,"duplicate");
 assert.equal((await submitLearningAttempt(second.session,a.account.id,{...input,answer:"LUMA-8"})).status,"conflict");
 assert.equal((await listLearningAttempts(second.session,a.account.id))?.length,1);assert.equal((await listLearningAttempts(b.session,b.account.id))?.length,0);assert.equal(await listLearningAttempts(b.session,a.account.id),null);
 assert.equal(parseSyncInput({...input,occurredAt:Date.now()+900000}),null);
 await deleteAccount(a.session,password);assert.equal(await listLearningAttempts(second.session,a.account.id),null);await deleteAccount(b.session,password);
 }finally{await closeAccounts();}
});
