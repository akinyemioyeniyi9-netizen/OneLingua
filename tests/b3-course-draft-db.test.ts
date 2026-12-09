import test from "node:test";import assert from "node:assert/strict";import {randomUUID,randomBytes} from "node:crypto";
import {register,login,deleteAccount,closeAccounts,getDraftCourse,changeDraftCourse} from "../apps/web/lib/accounts.ts";
import {DRAFT_TRACK} from "../packages/domain/src/course-draft.ts";
test("draft enrollment, version-bound scoring, account isolation and idempotency",async()=>{
 const name="draft_"+randomBytes(4).toString("hex"),password="fictional-draft-pass-1";
 const a=await register(name,password),b=await register(name+"_b",password);assert.ok(a&&b);
 const course={courseId:DRAFT_TRACK.id,version:DRAFT_TRACK.version};const input={...course,action:"attempt",id:randomUUID(),itemId:"greeting",answer:"hello",assisted:false};
 try{
 assert.equal(await getDraftCourse(a.session,b.account.id),null);
 assert.equal((await changeDraftCourse(a.session,a.account.id,input)).status,"not-enrolled");
 assert.equal((await changeDraftCourse(a.session,a.account.id,{...course,action:"enrol"})).status,"enrolled");
 assert.equal((await changeDraftCourse(a.session,a.account.id,{...input,version:"1"})).status,"invalid");assert.equal((await changeDraftCourse(a.session,a.account.id,{...input,version:"2"})).status,"invalid");
 assert.equal((await changeDraftCourse(a.session,b.account.id,input)).status,"unauthorized");
 assert.equal((await changeDraftCourse(a.session,a.account.id,input)).status,"added");
 assert.equal((await changeDraftCourse(a.session,a.account.id,input)).status,"duplicate");
 assert.equal((await changeDraftCourse(a.session,a.account.id,{...input,answer:"wrong"})).status,"conflict");
 const second=await login(name,password);assert.ok(second);
 assert.equal((await getDraftCourse(second.session,a.account.id))?.progress.demonstrated,1);
 assert.equal((await getDraftCourse(b.session,b.account.id))?.enrolled,false);
 assert.equal((await getDraftCourse(b.session,b.account.id))?.progress.demonstrated,0);
 await deleteAccount(a.session,password);assert.equal(await getDraftCourse(second.session,a.account.id),null);
 }finally{await deleteAccount(a.session,password);await deleteAccount(b.session,password);await closeAccounts();}
});
