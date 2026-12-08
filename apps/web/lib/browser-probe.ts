export async function probeLocalStorage():Promise<string>{
 const gpu="gpu" in navigator?"WebGPU API present":"WebGPU API not exposed";
 const canvas=document.createElement("canvas");
 const gl=canvas.getContext("webgl2");
 const graphics=gl?"WebGL 2 context available":"WebGL 2 unavailable";
 gl?.getExtension("WEBGL_lose_context")?.loseContext();
 const storage=await new Promise<string>(resolve=>{
  if(!("indexedDB" in window)){resolve("IndexedDB unavailable");return;}
  const name="ol-b1-probe-"+crypto.randomUUID();
  let settled=false;
  const finish=(message:string)=>{if(!settled){settled=true;resolve(message);}};
  const open=indexedDB.open(name,1);
  open.onupgradeneeded=()=>open.result.createObjectStore("probe");
  open.onerror=()=>finish("IndexedDB open failed");
  open.onblocked=()=>finish("IndexedDB blocked");
  open.onsuccess=()=>{
   const db=open.result;
   try{
    const tx=db.transaction("probe","readwrite"),store=tx.objectStore("probe");
    store.put("synthetic","key");const read=store.get("key");let matched=false;
    read.onsuccess=()=>{matched=read.result==="synthetic";};
    tx.oncomplete=()=>{db.close();indexedDB.deleteDatabase(name);finish(matched?"IndexedDB round-trip passed":"IndexedDB mismatch");};
    tx.onabort=()=>{db.close();indexedDB.deleteDatabase(name);finish("IndexedDB transaction failed");};
   }catch{db.close();indexedDB.deleteDatabase(name);finish("IndexedDB transaction unavailable");}
  };
  window.setTimeout(()=>finish("IndexedDB probe timed out"),3000);
 });
 return [storage,graphics,gpu].join(" · ");
}
