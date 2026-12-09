// Shared IndexedDB cleanup contract with /engineering/draft/pack.js.
export async function clearDraftOffline(account:string,inspectOnly=false):Promise<boolean>{
 if(!("indexedDB" in window))return false;
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{const q=indexedDB.open("ol-b3-draft-offline",1);q.onupgradeneeded=()=>q.result.createObjectStore("state");q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error("Offline store blocked"));});
 try{const pending=await new Promise<boolean>((resolve,reject)=>{const tx=db.transaction("state",inspectOnly?"readonly":"readwrite"),store=tx.objectStore("state"),q=store.get("binding");let pending=false;
 q.onsuccess=()=>{const state=q.result;if(state?.account===account){pending=Array.isArray(state.queue)&&state.queue.length>0;if(!inspectOnly)store.delete("binding");}};
 tx.oncomplete=()=>resolve(pending);tx.onabort=()=>reject(tx.error??Error("Offline cleanup aborted"));tx.onerror=()=>reject(tx.error);
 });if(!inspectOnly){if("serviceWorker" in navigator){for(const registration of await navigator.serviceWorker.getRegistrations()){if(registration.scope===location.origin+"/engineering/draft/")await registration.unregister();}}if("caches" in window){for(const key of ["ol-b3-draft-pack-v1","ol-b3-draft-pack-v2","ol-b3-draft-pack-v3"])await caches.delete(key);}}return pending;}finally{db.close();}
}
