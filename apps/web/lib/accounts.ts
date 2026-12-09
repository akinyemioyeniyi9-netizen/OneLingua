import {createHash,randomBytes,randomUUID,scrypt,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";
import {parseSyncInput,scoreSync,type SyncRecord} from "../../../packages/domain/src/sync-fixture.ts";
import {Pool,type PoolClient} from "pg";
import {fixtureEnabled,requestAllowed} from "./fixture-session.ts";
import {DEFAULT_PREFERENCES,validatePreferences,type Preferences} from "../../../packages/domain/src/preferences.ts";
const derive=promisify(scrypt);const COOKIE="ol_b2_session";export const ACCOUNT_COOKIE=COOKIE;
const DAY=86400000;let pool:Pool|undefined;
export function accountEnabled(env:NodeJS.ProcessEnv=process.env){return fixtureEnabled(env)&&env.ONELINGUA_B2_ACCOUNTS==="local"&&!!env.B2_DATABASE_URL;}
export function accountRequestAllowed(req:Request,mutation:boolean){return accountEnabled()&&requestAllowed(req,mutation);}
function db(){const raw=process.env.B2_DATABASE_URL;if(!raw)throw Error("No B2 DB");const u=new URL(raw);if(u.protocol!=="postgresql:"||u.hostname!=="127.0.0.1"||u.username!=="b2_app"||u.pathname!=="/onelingua")throw Error("Only local B2 database allowed");return pool??=new Pool({connectionString:raw,max:4,connectionTimeoutMillis:3000,statement_timeout:5000});}
export async function closeAccounts(){if(pool){await pool.end();pool=undefined;}}
async function tx<T>(fn:(c:PoolClient)=>Promise<T>){const c=await db().connect();try{await c.query("BEGIN");const r=await fn(c);await c.query("COMMIT");return r;}catch(e){await c.query("ROLLBACK").catch(()=>{});throw e;}finally{c.release();}}
export const digest=(value:string)=>createHash("sha256").update(value).digest("hex");
const token=()=>randomBytes(32).toString("base64url");
export function handleValid(v:unknown):v is string{return typeof v==="string"&&/^[a-z0-9_]{3,32}$/.test(v);}
export function passwordValid(v:unknown):v is string{return typeof v==="string"&&v.length>=12&&v.length<=128;}
export function tokenValid(v:unknown):v is string{return typeof v==="string"&&/^[A-Za-z0-9_-]{43}$/.test(v);}
async function hashPassword(password:string){const salt=randomBytes(16).toString("hex");const value=await derive(password,salt,64) as Buffer;return salt+":"+value.toString("hex");}
async function checkPassword(password:string,stored:string){const [salt,hash]=stored.split(":");if(!/^[a-f0-9]{32}$/.test(salt??"")||! /^[a-f0-9]{128}$/.test(hash??""))return false;const value=await derive(password,salt,64) as Buffer;return timingSafeEqual(value,Buffer.from(hash,"hex"));}
type Account={id:string;handle:string;preferences:Preferences};
function project(a:{id:string;handle:string;preferences:unknown}):Account{const prefs=validatePreferences(a.preferences);if(!prefs)throw Error("Stored preferences invalid");return {id:a.id,handle:a.handle,preferences:prefs};}
async function issue(c:PoolClient,id:string){const t=token();await c.query("INSERT INTO b2.sessions(token_hash,account_id,expires_at) VALUES($1,$2,$3)",[digest(t),id,new Date(Date.now()+7*DAY)]);return t;}
async function current(c:PoolClient,session:string|undefined,lock=false){if(!tokenValid(session))return null;const r=await c.query("SELECT a.id,a.handle,a.preferences FROM b2.accounts a JOIN b2.sessions s ON s.account_id=a.id WHERE s.token_hash=$1 AND s.expires_at>now()"+(lock?" FOR UPDATE OF a,s":""),[digest(session)]);return r.rowCount?project(r.rows[0]):null;}
export async function register(handle:string,password:string){const id=randomUUID(),hash=await hashPassword(password),code=token();return tx(async c=>{const result=await c.query("INSERT INTO b2.accounts(id,handle,password_hash,preferences,recovery_hash,recovery_expires) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(handle) DO NOTHING RETURNING id,handle,preferences",[id,handle,hash,JSON.stringify(DEFAULT_PREFERENCES),digest(code),new Date(Date.now()+30*DAY)]);if(!result.rowCount)return null;return {account:project(result.rows[0]),session:await issue(c,id),recovery:code};});}
export async function login(handle:string,password:string){return tx(async c=>{const q=await c.query("SELECT id,handle,preferences,password_hash FROM b2.accounts WHERE handle=$1 FOR UPDATE",[handle]);const row=q.rows[0];const ok=await checkPassword(password,row?.password_hash??"0".repeat(32)+":"+"0".repeat(128));if(!row||!ok)return null;return {account:project(row),session:await issue(c,row.id)};});}
export async function getAccount(session:string|undefined){return tx(c=>current(c,session));}
export async function logout(session:string|undefined){if(!tokenValid(session))return;await db().query("DELETE FROM b2.sessions WHERE token_hash=$1",[digest(session)]);}
export async function savePreferences(session:string|undefined,prefs:Preferences){return tx(async c=>{const a=await current(c,session,true);if(!a)return null;const result=await c.query("UPDATE b2.accounts SET preferences=$1 WHERE id=$2 RETURNING id,handle,preferences",[JSON.stringify(prefs),a.id]);return project(result.rows[0]);});}
export async function resetPassword(handle:string,code:string,password:string){const hash=await hashPassword(password),next=token();return tx(async c=>{const r=await c.query("UPDATE b2.accounts SET password_hash=$1,recovery_hash=$2,recovery_expires=$3 WHERE handle=$4 AND recovery_hash=$5 AND recovery_expires>now() RETURNING id,handle,preferences",[hash,digest(next),new Date(Date.now()+30*DAY),handle,digest(code)]);if(!r.rowCount)return null;const account=project(r.rows[0]);await c.query("DELETE FROM b2.sessions WHERE account_id=$1",[account.id]);return {account,session:await issue(c,account.id),recovery:next};});}
export async function deleteAccount(session:string|undefined,password:string){return tx(async c=>{const a=await current(c,session,true);if(!a)return false;const r=await c.query("SELECT password_hash FROM b2.accounts WHERE id=$1",[a.id]);if(!await checkPassword(password,r.rows[0].password_hash))return false;await c.query("DELETE FROM b2.accounts WHERE id=$1",[a.id]);return true;});}

type SyncRow={id:string;version:SyncRecord["version"];occurred_at:string;assisted:boolean;correct:boolean};
function syncProject(r:SyncRow):SyncRecord{return {id:r.id,version:r.version,occurredAt:Number(r.occurred_at),assisted:r.assisted,correct:r.correct};}
export async function listLearningAttempts(session:string|undefined,expectedAccount?:string){
 if(!accountEnabled())return null;
 return tx(async c=>{const a=await current(c,session);if(!a||a.id!==expectedAccount)return null;const r=await c.query<SyncRow>("SELECT id,version,occurred_at,assisted,correct FROM b2.learning_attempts WHERE account_id=$1 ORDER BY occurred_at,id",[a.id]);return r.rows.map(syncProject);});
}
export async function submitLearningAttempt(session:string|undefined,expectedAccount:unknown,input:unknown){
 if(!accountEnabled())return {status:"unauthorized"} as const;
 const value=parseSyncInput(input);if(!value)return {status:"invalid"} as const;
 return tx(async c=>{const a=await current(c,session,true);if(!a||a.id!==expectedAccount)return {status:"unauthorized"} as const;
 const fingerprint=digest(JSON.stringify(value));const previous=await c.query<SyncRow&{request_digest:string}>("SELECT id,version,occurred_at,assisted,correct,request_digest FROM b2.learning_attempts WHERE account_id=$1 AND id=$2",[a.id,value.id]);
 if(previous.rowCount)return previous.rows[0].request_digest===fingerprint?{status:"duplicate",record:syncProject(previous.rows[0])} as const:{status:"conflict"} as const;
 const count=await c.query("SELECT count(*)::int AS count FROM b2.learning_attempts WHERE account_id=$1",[a.id]);if(count.rows[0].count>=1000)return {status:"quota"} as const;
 const record=scoreSync(value);
 await c.query("INSERT INTO b2.learning_attempts(account_id,id,version,occurred_at,assisted,correct,request_digest) VALUES($1,$2,$3,$4,$5,$6,$7)",[a.id,record.id,record.version,record.occurredAt,record.assisted,record.correct,fingerprint]);
 return {status:"added",record} as const;
 });
}
