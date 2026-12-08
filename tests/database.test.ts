import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {saveAttempt,listAttempts,withLearner,closeDatabase} from "../apps/web/lib/database.ts";
import {FIXTURE_VERSION} from "../packages/domain/src/index.ts";
test("real PostgreSQL persistence, idempotency and RLS isolation",async()=>{
 const id=randomUUID(),input={id,version:FIXTURE_VERSION,answer:"TOKEN-B" as const};
 try{
  assert.equal(await saveAttempt("alpha",input),"saved");
  assert.equal(await saveAttempt("alpha",input),"duplicate");
  assert.equal(await saveAttempt("alpha",{...input,answer:"TOKEN-A"}),"conflict");
  assert.equal((await listAttempts("alpha")).filter(a=>a.id===id).length,1);
  assert.equal((await listAttempts("beta")).filter(a=>a.id===id).length,0);
  const direct=await withLearner("beta",async c=>c.query("SELECT id FROM fixture.attempts WHERE id=$1",[id]));
  assert.equal(direct.rowCount,0);
  await assert.rejects(withLearner("beta",async c=>c.query("INSERT INTO fixture.attempts(learner,id,version,answer,correct) VALUES('alpha',$1,'synthetic-v1','TOKEN-B',true)",[randomUUID()])));
 }finally{await closeDatabase();}
});
