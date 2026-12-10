"use client";
import {useState,useRef,type FormEvent} from "react";
import {DRAFT_LESSONS} from "../../../packages/domain/src/course-draft";
import {tutorSources,tutorPrompt,groundedReply,type TutorSource} from "../../../packages/domain/src/b4-tutor";
import {rankTutorEvidence,contextualTutorQuery} from "../../../packages/domain/src/b4-local-inference";
import {useEffect} from "react";
export function GroundedTutor({pair}:{pair:string}){
 const [lesson,setLesson]=useState("starter"),[question,setQuestion]=useState(""),[history,setHistory]=useState<string[]>([]),[answer,setAnswer]=useState<TutorSource[]>([]),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 const active=useRef<AbortController|null>(null);
 const previous=useRef<{question:string;sourceId:string}|undefined>(undefined);
 const worker=useRef<Worker|null>(null);const [consent,setConsent]=useState(false);const [metrics,setMetrics]=useState("");
 useEffect(()=>()=>{active.current?.abort();worker.current?.terminate();},[]);
 useEffect(()=>{previous.current=undefined;setHistory([]);setAnswer([]);setStatus("");active.current?.abort();},[pair]);
 function exchange(w:Worker,message:object,signal:AbortSignal):Promise<Record<string,unknown>>{return new Promise((resolve,reject)=>{const cleanup=()=>{w.removeEventListener("message",receive);w.removeEventListener("error",fail);signal.removeEventListener("abort",fail);};const fail=()=>{cleanup();reject(Error("Local worker interrupted"));};const receive=(e:MessageEvent)=>{cleanup();if(e.data?.kind==="error")reject(Error("Local model failed"));else resolve(e.data);};if(signal.aborted){fail();return;}w.addEventListener("message",receive,{once:true});w.addEventListener("error",fail,{once:true});signal.addEventListener("abort",fail,{once:true});w.postMessage(message);});}
 function reset(){previous.current=undefined;active.current?.abort();active.current=null;worker.current?.terminate();worker.current=null;setMetrics("");setBusy(false);setQuestion("");setHistory([]);setAnswer([]);setStatus("");}
 async function submit(e:FormEvent){e.preventDefault();if(active.current)return;
 const level=DRAFT_LESSONS.find(l=>l.id===lesson)?.level??"Pre-A1";
 const sources=tutorSources(pair,level,lesson),prompt=tutorPrompt(question,sources,history);if(!prompt){setStatus("No curriculum evidence for this selection.");return;}
 if(!consent){setStatus("Consent to the local model download first.");return;}
 const controller=new AbortController();active.current=controller;setBusy(true);setAnswer([]);setStatus("Preparing independent local model…");
 const timer=setTimeout(()=>controller.abort(),180000);
 try{
 let loadMs=0;
 if(!worker.current){
  const w=new Worker("/b4/local-tutor-worker.mjs",{type:"module"});worker.current=w;
  const ready=await exchange(w,{kind:"init"},controller.signal);if(ready.kind!=="ready")throw Error("Model unavailable");loadMs=Number(ready.loadMs);
 }
 if(controller.signal.aborted)return;
 const contextualQuestion=contextualTutorQuery(question,previous.current,sources.map(s=>s.id));
 const result=await exchange(worker.current,{kind:"infer",question:contextualQuestion,sources:sources.map(s=>s.text)},controller.signal);
 if(controller.signal.aborted)return;
 if(result.kind!=="result"||!Array.isArray(result.scores))throw Error("Invalid model output");
 const ids=rankTutorEvidence(result.scores,sources.map(s=>s.id));
 const selected=groundedReply(JSON.stringify(ids),sources);
 previous.current=selected.length===1?{question:contextualQuestion,sourceId:selected[0].id}:undefined;
 setAnswer(selected);setHistory(h=>[...h,question].slice(-4));setQuestion("");
 setMetrics(String(result.device)+" · model load "+Math.round(loadMs)+" ms (0 = reused) · inference "+Math.round(Number(result.inferenceMs))+" ms");
 setStatus(selected.length?"Draft curriculum evidence selected by local semantic inference.":"No sufficiently similar curriculum evidence found.");
 }catch{if(active.current===controller){worker.current?.terminate();worker.current=null;setStatus("Local model unavailable or interrupted. No answer generated.");}}
 finally{clearTimeout(timer);if(active.current===controller){active.current=null;setBusy(false);if(controller.signal.aborted)setStatus("Local inference timed out.");}}

 }
 return <article className="card form"><h2>Grounded tutor research</h2><p>Restricted draft reference tutor. Uses a downloadable multilingual semantic retrieval model with WebGPU or WASM. Model assets require network access initially; learner questions are processed by the local worker. No proficiency credit. Independent linguistic and model validation remain required.</p><label><input type="checkbox" checked={consent} disabled={busy} onChange={e=>{reset();setConsent(e.target.checked);}}/> Allow experimental model and runtime downloads from external public asset hosts</label><form onSubmit={submit}><label className="field">Lesson<select value={lesson} disabled={busy} onChange={e=>{reset();setLesson(e.target.value);}}><option value="starter">Pre-A1 starter</option>{pair==="en-fr"&&DRAFT_LESSONS.map(l=><option key={l.id} value={l.id}>{l.level} · {l.title}</option>)}</select></label><label className="field">Ask about this lesson<input value={question} disabled={busy} maxLength={500} required onChange={e=>setQuestion(e.target.value)} autoComplete="off"/></label><button className="btn primary" disabled={busy||!consent} type="submit">Ask local tutor</button></form><p role="status">{status}</p>{metrics&&<p>{metrics}</p>}{answer.length>0&&<ul>{answer.map(s=><li key={s.id}>{s.text}<small> · Source: {s.id} · version {s.version}</small></li>)}</ul>}<button type="button" className="btn secondary" onClick={reset}>Delete tutor session</button></article>;
}
