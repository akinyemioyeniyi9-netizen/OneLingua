import test from "node:test";import assert from "node:assert/strict";import {randomBytes} from "node:crypto";import {Pool} from "pg";
import {register,deleteAccount,closeAccounts,curriculumDesk,curriculumChange} from "../apps/web/lib/accounts.ts";
test("B3 trusted curriculum roles, author edits, stale revision, reviewer isolation and blocked publication",async()=>{
 const url=process.env.B3_TEST_ADMIN_URL;if(!url)throw Error("Disposable local admin test configuration required");
 const u=new URL(url);assert.equal(u.hostname,"127.0.0.1");assert.equal(u.pathname,"/onelingua");assert.equal(u.username,"postgres");
 const admin=new Pool({connectionString:url}),prefix="cur_"+randomBytes(4).toString("hex"),pass="fictional-cur-pass-1";
 const users=await Promise.all(["a","b","c","d"].map(s=>register(prefix+s,pass)));const [a,b,c,d]=users;assert.ok(a&&b&&c&&d);
 try{
 await admin.query("INSERT INTO b2.curriculum_roles(account_id,role) VALUES($1,'author'),($2,'reviewer'),($3,'publisher')",[a.account.id,b.account.id,c.account.id]);
 const create={action:"create",title:"Synthetic test",teaching:"Remember token LUMA-7",token:"LUMA-7"};
 assert.equal(await curriculumDesk(d.session,d.account.id),null);
 assert.equal((await curriculumChange(d.session,a.account.id,create)).status,"denied");
 assert.equal((await curriculumChange(b.session,b.account.id,create)).status,"denied");
 const first=await curriculumChange(a.session,a.account.id,create);assert.equal(first.status,"ok");if(first.status!=="ok")throw Error("Create failed");
 const id=first.draft.id,change=(action:string,version:number)=>({action,id,version});
 const edit=await curriculumChange(a.session,a.account.id,{...change("edit",1),title:"Updated synthetic",teaching:"Remember LUMA-8",token:"LUMA-8"});assert.equal(edit.status,"ok");
 assert.equal((await curriculumChange(a.session,a.account.id,change("submit",1))).status,"conflict");
 assert.equal((await curriculumChange(a.session,a.account.id,change("submit",2))).status,"ok");
 assert.equal((await curriculumChange(a.session,a.account.id,change("approve",3))).status,"denied");
 assert.equal((await curriculumChange(b.session,b.account.id,change("return",3))).status,"ok");
 assert.equal((await curriculumChange(a.session,a.account.id,change("submit",4))).status,"ok");
 assert.equal((await curriculumChange(b.session,b.account.id,change("approve",5))).status,"ok");
 assert.equal((await curriculumChange(c.session,c.account.id,change("publish",6))).status,"unapproved");
 assert.equal((await curriculumDesk(c.session,c.account.id))?.drafts.find(x=>x.id===id)?.state,"reviewed");
 const grants=await admin.query("SELECT has_table_privilege('b2_app','b2.curriculum_roles','INSERT') AS allowed");assert.equal(grants.rows[0].allowed,false);
 }finally{for(const user of users)if(user)await deleteAccount(user.session,pass);await admin.end();await closeAccounts();}
});
