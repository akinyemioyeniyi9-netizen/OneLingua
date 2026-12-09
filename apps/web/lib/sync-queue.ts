import {parseSyncInput,type SyncInput} from "../../../packages/domain/src/sync-fixture";
const DB="ol-b3-sync-local",STORE="pending";
async function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore(STORE);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error("Sync queue upgrade blocked"));});}
function validated(raw:unknown):SyncInput[]{
 if(raw===undefined)return [];
 if(!Array.isArray(raw)||raw.length>1000||!raw.every(x=>parseSyncInput(x))||new Set(raw.map(x=>x.id)).size!==raw.length)throw Error("Invalid queue");
 return raw;
}
async function operate(account:string,mode:IDBTransactionMode,fn:(items:SyncInput[])=>SyncInput[],reset=false):Promise<SyncInput[]>{
 const db=await open();
 try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE);let result:SyncInput[]=[];
 tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error??Error("Queue operation aborted"));tx.onerror=()=>reject(tx.error);
 if(reset){store.delete(account);return;}
 const request=store.get(account);request.onsuccess=()=>{try{result=fn(validated(request.result));if(mode==="readwrite")store.put(result,account);}catch(e){tx.abort();reject(e);}};
 });}finally{db.close();}
}
export const readSyncQueue=(account:string)=>operate(account,"readonly",items=>items);
export const appendSyncQueue=(account:string,input:SyncInput)=>operate(account,"readwrite",items=>{if(!parseSyncInput(input)||items.length>=1000||items.some(x=>x.id===input.id))throw Error("Queue full or duplicate");return [...items,input];});
export const acknowledgeSyncQueue=(account:string,id:string)=>operate(account,"readwrite",items=>items.filter(x=>x.id!==id));
export const clearSyncQueue=(account:string)=>operate(account,"readwrite",()=>[],true);
