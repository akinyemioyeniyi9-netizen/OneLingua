"use client";
import {useState,useRef,type FormEvent} from "react";
import {DRAFT_LESSONS} from "../../../packages/domain/src/course-draft";
import {tutorSources,tutorPrompt,groundedReply,type TutorSource} from "../../../packages/domain/src/b4-tutor";
type LocalAI={create(options:{initialPrompts:{role:"system";content:string}[]}):Promise<{prompt(input:string,options:{signal:AbortSignal}):Promise<string>;destroy():void}>;availability():Promise<string>};
export function GroundedTutor({pair}:{pair:string}){
 const [lesson,setLesson]=useState("starter"),[question,setQuestion]=useState(""),[history,setHistory]=useState<string[]>([]),[answer,setAnswer]=useState<TutorSource[]>([]),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 const active=useRef<AbortController|null>(null);
 function reset(){active.current?.abort();active.current=null;setBusy(false);setQuestion("");setHistory([]);setAnswer([]);setStatus("");}
 async function submit(e:FormEvent){e.preventDefault();if(active.current)return;
 const level=DRAFT_LESSONS.find(l=>l.id===lesson)?.level??"Pre-A1";
 const sources=tutorSources(pair,level,lesson),prompt=tutorPrompt(question,sources,history);if(!prompt){setStatus("No curriculum evidence for this selection.");return;}
 const ai=(globalThis as unknown as {LanguageModel?:LocalAI}).LanguageModel;
 if(!ai){setStatus("On-device AI is unavailable in this browser. No external provider is used.");return;}
 const controller=new AbortController();active.current=controller;setBusy(true);setAnswer([]);setStatus("Checking local model…");
 let session:Awaited<ReturnType<LocalAI["create"]>>|undefined;
 const timer=setTimeout(()=>controller.abort(),30000);
 try{
 if(await ai.availability()!=="available"){if(!controller.signal.aborted)setStatus("A ready on-device model is required. No automatic download is initiated.");return;}
 if(controller.signal.aborted)return;
 session=await ai.create({initialPrompts:[{role:"system",content:"You are a curriculum source selector. Return only the JSON array of relevant source identifiers, never free-text teaching or invented facts."}]});
 if(controller.signal.aborted)return;
 const raw=await session.prompt(prompt,{signal:controller.signal});if(controller.signal.aborted)return;
 const result=groundedReply(raw,sources);setAnswer(result);setHistory(h=>[...h,question].slice(-4));setQuestion("");
 setStatus(result.length?"Draft curriculum references selected by local AI.":"No supported answer found in this lesson.");
 }catch{if(active.current===controller)setStatus("Local inference failed or was interrupted. No answer generated.");}
 finally{clearTimeout(timer);session?.destroy();if(active.current===controller){active.current=null;setBusy(false);if(controller.signal.aborted)setStatus("Local inference timed out.");}}
 }
 return <article className="card form"><h2>Grounded tutor research</h2><p>Restricted draft reference tutor. Uses a ready browser on-device model where supported; no external AI requests or proficiency credit. Independent linguistic and model validation remain required.</p><form onSubmit={submit}><label className="field">Lesson<select value={lesson} disabled={busy} onChange={e=>{reset();setLesson(e.target.value);}}><option value="starter">Pre-A1 starter</option>{pair==="en-fr"&&DRAFT_LESSONS.map(l=><option key={l.id} value={l.id}>{l.level} · {l.title}</option>)}</select></label><label className="field">Ask about this lesson<input value={question} disabled={busy} maxLength={500} required onChange={e=>setQuestion(e.target.value)} autoComplete="off"/></label><button className="btn primary" disabled={busy} type="submit">Ask local tutor</button></form><p role="status">{status}</p>{answer.length>0&&<ul>{answer.map(s=><li key={s.id}>{s.text}<small> · Source: {s.id} · version {s.version}</small></li>)}</ul>}<button type="button" className="btn secondary" onClick={reset}>Delete tutor session</button></article>;
}
