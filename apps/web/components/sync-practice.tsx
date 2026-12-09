"use client";
import {useEffect,useRef,useState} from "react";
import {SYNC_VERSION,TOKENS,type SyncInput,type SyncRecord} from "../../../packages/domain/src/sync-fixture";
import {readSyncQueue,appendSyncQueue,acknowledgeSyncQueue,clearSyncQueue} from "../lib/sync-queue";
export function SyncPractice({accountId}:{accountId:string}){
 const [records,setRecords]=useState<SyncRecord[]>([]),[pending,setPending]=useState(0),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[answer,setAnswer]=useState<SyncInput["answer"]|"">(""),[assisted,setAssisted]=useState(false);
 const active=useRef(true),running=useRef(false);
 const headers={"Content-Type":"application/json","x-learning-account":accountId};
 async function sync(){
  if(running.current)return;running.current=true;setBusy(true);
  try{
   const queue=await readSyncQueue(accountId);setPending(queue.length);
   for(const entry of queue){
    if(!active.current)return;
    const response=await fetch("/api/learning",{method:"POST",headers,body:JSON.stringify(entry)});
    if(!response.ok)throw Error("Sync blocked");
    const latest=await acknowledgeSyncQueue(accountId,entry.id);if(active.current)setPending(latest.length);
   }
   const response=await fetch("/api/learning",{headers,cache:"no-store"});
   if(!response.ok)throw Error("Sync unavailable");
   const data=await response.json();if(active.current){setRecords(data.records);setMessage("Local account records synchronised.");}
  }catch{if(active.current)setMessage("Synchronisation unavailable. Pending attempts remain in this browser.");}
  finally{running.current=false;if(active.current)setBusy(false);}
 }
 useEffect(()=>{active.current=true;void sync();const online=()=>void sync();window.addEventListener("online",online);return()=>{active.current=false;window.removeEventListener("online",online);};},[accountId]);
 async function submit(){
  if(!answer||running.current)return;setBusy(true);
  try{const queue=await appendSyncQueue(accountId,{id:crypto.randomUUID(),version:SYNC_VERSION,answer,assisted,occurredAt:Date.now()});if(!active.current)return;setPending(queue.length);setAssisted(false);setAnswer("");if(navigator.onLine)void sync();else{setMessage("Saved to pending queue. Reconnect to synchronise.");setBusy(false);}}
  catch{if(active.current){setMessage("Attempt not queued. Local storage is unavailable or full.");setBusy(false);}}
 }
 async function clear(){try{await clearSyncQueue(accountId);setPending(0);setMessage("Pending attempts cleared. Server records are unchanged.");}catch{setMessage("Unable to clear pending attempts.");}}
 return <article className="card form" style={{marginTop:"1.5rem"}}><h2>Local account synchronisation exercise</h2><p>Synthetic token choices only. Server validates the response and isolates each fictional account. No actual language course or proficiency assessment.</p><button type="button" className="btn secondary" disabled={busy} onClick={()=>setAssisted(true)}>Show sync teaching example</button>{assisted&&<p>The example token is LUMA-7.</p>}<label className="field">Sync exercise token<select value={answer} onChange={e=>setAnswer(e.target.value as SyncInput["answer"]|"")}><option value="">Choose a token</option>{TOKENS.map(t=><option key={t}>{t}</option>)}</select></label><button type="button" className="btn primary" disabled={busy||!answer} onClick={()=>void submit()}>Queue sync attempt</button><button type="button" className="btn secondary" disabled={busy} onClick={()=>void sync()}>Synchronise records</button><p>Pending attempts: {pending}</p><p>Server records: {records.length}</p><p>Server independent correct: {records.filter(r=>r.correct&&!r.assisted).length}</p><button type="button" className="btn secondary" disabled={busy} onClick={()=>void clear()}>Clear pending sync attempts</button><p role="status">{message}</p></article>;
}
