import {PRACTICE_PACK,validPracticeAttempt} from "../../../packages/domain/src/practice-fixture";
import {mergeAttempt,type Attempt} from "../../../packages/domain/src/learning";
const DB="ol-b3-local-synthetic",STORE="practice",KEY="current";
type State={checksum:string;pack:typeof PRACTICE_PACK;attempts:Attempt[]};
async function checksum(){const bytes=new TextEncoder().encode(JSON.stringify(PRACTICE_PACK));const digest=await crypto.subtle.digest("SHA-256",bytes);return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,"0")).join("");}
async function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore(STORE);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error("Storage upgrade blocked"));});}
function valid(v:unknown,digest:string):v is State {
 if(!v||typeof v!=="object")return false;const s=v as State;
 return s.checksum===digest&&JSON.stringify(s.pack)===JSON.stringify(PRACTICE_PACK)&&Array.isArray(s.attempts)&&s.attempts.length<=1000&&s.attempts.every(validPracticeAttempt)&&new Set(s.attempts.map(a=>a.id)).size===s.attempts.length;
}
async function transaction(mode:IDBTransactionMode,fn:(store:IDBObjectStore,done:(value:State|null)=>void,abort:()=>void)=>void):Promise<State|null>{
 const db=await open();
 try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode);let value:State|null=null;tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??Error("Local storage transaction aborted"));try{fn(tx.objectStore(STORE),v=>{value=v;},()=>tx.abort());}catch(e){tx.abort();reject(e);}});}finally{db.close();}
}
export async function loadPractice(){const digest=await checksum();return transaction("readonly",(store,done,abort)=>{const q=store.get(KEY);q.onsuccess=()=>{if(q.result===undefined)done(null);else if(valid(q.result,digest))done(q.result);else abort();};});}
export async function installPractice(){const digest=await checksum();return transaction("readwrite",(store,done,abort)=>{const q=store.get(KEY);q.onsuccess=()=>{if(q.result!==undefined){if(valid(q.result,digest))done(q.result);else abort();return;}const state:State={checksum:digest,pack:PRACTICE_PACK,attempts:[]};store.put(state,KEY);done(state);};});}
export async function savePracticeAttempt(attempt:Attempt){if(!validPracticeAttempt(attempt))throw Error("Invalid attempt");const digest=await checksum();return transaction("readwrite",(store,done,abort)=>{const q=store.get(KEY);q.onsuccess=()=>{if(!valid(q.result,digest)){abort();return;}const merged=mergeAttempt(q.result.attempts,attempt);if(merged.status==="conflict"||merged.attempts.length>1000){abort();return;}const state:State={checksum:digest,pack:PRACTICE_PACK,attempts:[...merged.attempts]};if(merged.status==="added")store.put(state,KEY);done(state);};});}
export async function clearPractice(){await transaction("readwrite",(store,done)=>{store.delete(KEY);done(null);});}
