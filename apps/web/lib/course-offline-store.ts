// Shared IndexedDB cleanup contract with /engineering/draft/pack.js.
export async function clearDraftOffline(account:string,inspectOnly=false):Promise<boolean>{
 if(!("indexedDB" in window))return false;
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{const q=indexedDB.open("ol-b3-draft-offline",1);q.onupgradeneeded=()=>q.result.createObjectStore("state");q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error("Offline store blocked"));});
 try{return await new Promise<boolean>((resolve,reject)=>{const tx=db.transaction("state",inspectOnly?"readonly":"readwrite"),store=tx.objectStore("state"),q=store.get("binding");let pending=false;
 q.onsuccess=()=>{const state=q.result;if(state?.account===account){pending=Array.isArray(state.queue)&&state.queue.length>0;if(!inspectOnly)store.delete("binding");}};
 tx.oncomplete=()=>resolve(pending);tx.onabort=()=>reject(tx.error??Error("Offline cleanup aborted"));tx.onerror=()=>reject(tx.error);
 });}finally{db.close();}
}
