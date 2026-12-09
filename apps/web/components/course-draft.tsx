"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import type {CourseCommand,DraftState} from "../../../packages/domain/src/course-draft";
import {FOUNDATION_TRANSFER} from "../../../packages/domain/src/foundation-transfer";
export function CourseDraft({accountId,offlineAvailable=true,mode="learn",hosted=false,selectedLevel}:{accountId:string;offlineAvailable?:boolean;mode?:"learn"|"speak"|"assess"|"journey";hosted?:boolean;selectedLevel?:"Pre-A1"|"A1"}){
 const [state,setState]=useState<DraftState|null>(null),[busy,setBusy]=useState(true),[message,setMessage]=useState(""),[index,setIndex]=useState(0),[answer,setAnswer]=useState(""),[assisted,setAssisted]=useState(false),[showTeaching,setShowTeaching]=useState(false);
 const pending=useRef<Extract<CourseCommand,{action:"attempt"}>|null>(null);
 const [hasPending,setHasPending]=useState(false);
 const initialized=useRef(false);
 const active=useRef(false);
 const headers={"x-learning-account":accountId,"Content-Type":"application/json"};
 async function load(){
  setBusy(true);try{const response=await fetch("/api/course-draft",{headers,cache:"no-store"});if(!response.ok)throw Error("Unavailable");const data:DraftState=await response.json();if(active.current){setState(data);if(!initialized.current){initialized.current=true;if(selectedLevel){const first=data.catalogue.activities.findIndex(a=>data.catalogue.lessons.some(l=>l.id===a.lesson&&l.level===selectedLevel));if(first>=0)setIndex(first);}}setMessage("");}}catch{if(active.current)setMessage("Draft unavailable. Reconnect and retry.");}finally{if(active.current)setBusy(false);}
 }
 useEffect(()=>{active.current=true;void load();return()=>{active.current=false;};},[accountId]);
 async function send(command:CourseCommand){
  setBusy(true);setMessage("");
  try{
   const response=await fetch("/api/course-draft",{method:"POST",headers,body:JSON.stringify(command)});
   const result=await response.json();
   if(!active.current)return;
   if(!response.ok){
    // Transient/unknown outcomes retain the same attempt identifier for explicit retry.
    if([400,401,409,429].includes(response.status)){
     pending.current=null;setHasPending(false);setMessage("Attempt not accepted: "+String(result.status??result.error??"unavailable")+".");
    }else{setMessage("Connection or storage unavailable. Retry the same attempt.");}
    return;
   }
   setState(result.state);pending.current=null;setHasPending(false);
   if(command.action==="enrol")setMessage("Draft enrolment saved.");
   else{setMessage(result.feedback);setAnswer("");setAssisted(false);setShowTeaching(false);}
  }catch{if(active.current)setMessage("Connection unavailable. Retry the same attempt without changing its answer.");}
  finally{if(active.current)setBusy(false);}
 }
 function submit(e:FormEvent){e.preventDefault();if(!state?.enrolled||busy||hasPending||!answer)return;const item=state.catalogue.activities[index];const command:Extract<CourseCommand,{action:"attempt"}>={action:"attempt",courseId:state.catalogue.id,version:state.catalogue.version,id:crypto.randomUUID(),itemId:item.id,answer,assisted};pending.current=command;setHasPending(true);void send(command);}
 function choose(next:number){if(!state||next<0||next>=state.catalogue.activities.length||hasPending||busy)return;setIndex(next);setAnswer("");setAssisted(false);setShowTeaching(false);setMessage("");}
 const available=state?.catalogue.activities.map((a,i)=>({a,i})).filter(({a})=>!selectedLevel||state.catalogue.lessons.some(l=>l.id===a.lesson&&l.level===selectedLevel)).map(({i})=>i)??[];
 const currentPosition=available.indexOf(index),item=state?.catalogue.activities[index],progress=item&&state?.progress.items.find(i=>i.itemId===item.id);
 return <article className="card form" style={{marginTop:"1.5rem"}} aria-labelledby="course-draft-title">
  <p className="eyebrow">{hosted?"French foundations · private preview":"Local curriculum candidate · not published"}</p><h2 id="course-draft-title">{hosted&&mode==="journey"?"Your French practice record":hosted&&mode==="speak"?"French listening and speaking":hosted&&mode==="assess"?"French assessment and transfer":"French through English — draft course"}</h2>
  <p hidden={hosted&&mode!=="learn"}>{hosted?"Explore the original French foundations lessons and practise at your selected level. Private draft only; independent review remains a release requirement. Practice records are not validated proficiency.":"Original foundations curriculum candidate for fictional accounts only. AI-assisted linguistic review corrections implemented; independent qualified review remains a B8 release gate. Do not enter personal information. This is not an approved course or a proficiency assessment. Listening and guided speaking use the separate local practice page; reference voice quality, pronunciation and course content remain unvalidated."}</p>
  {!state?<button type="button" className="btn secondary" disabled={busy} onClick={()=>void load()}>Reload draft catalogue</button>:!state.enrolled?<button type="button" className="btn primary" disabled={busy} onClick={()=>void send({action:"enrol",courseId:state.catalogue.id,version:state.catalogue.version})}>{hosted?"Start foundations practice":"Enrol in local draft"}</button>:item&&<>
   <p>{selectedLevel??state.catalogue.level} · {state.catalogue.lessons.filter(l=>!selectedLevel||l.level===selectedLevel).length} lessons · Activity {currentPosition+1} of {available.length}</p><p>Draft objectives with an independent correct attempt: {state.progress.demonstrated} of {state.progress.independentTotal}</p>
   <p>Objectives with supported practice: {state.progress.supportedObjectives}. Listening transcript evidence is not counted as independent.</p><div className="course-activity-select" hidden={hosted&&["speak","journey"].includes(mode)}><label className="field">Draft lesson activity<select value={index} disabled={busy||hasPending} onChange={e=>choose(Number(e.target.value))}>{state.catalogue.lessons.filter(l=>!selectedLevel||l.level===selectedLevel).map(l=><optgroup key={l.id} label={l.level+" · "+l.title}>{state.catalogue.activities.map((a,i)=>a.lesson===l.id?<option key={a.id} value={i}>{a.title}</option>:null)}</optgroup>)}</select></label><p>{state.catalogue.lessons.find(l=>l.id===item.lesson)?.objective} · Lesson practice: {state.progress.lessons.find(l=>l.id===item.lesson)?.practised} of {state.progress.lessons.find(l=>l.id===item.lesson)?.total}</p>
   </div><div className="course-activity" hidden={hosted&&mode!=="learn"}><h3>{item.title}</h3><p>Skill: {item.skill}</p>{item.audio&&<p>Text alternative: <span lang="fr">{item.audio}</span>. This response is counted as supported practice; use the local practice page for audio.</p>}
   <button type="button" className="btn secondary" aria-expanded={showTeaching} disabled={busy||hasPending} onClick={()=>{setShowTeaching(v=>!v);setAssisted(true);}}>Study the draft teaching example</button>{showTeaching&&<p>{item.teaching}</p>}
   <form className="form" onSubmit={submit}><label className="field">Draft response<span>{item.prompt}</span><input value={answer} onChange={e=>setAnswer(e.target.value)} maxLength={160} required autoComplete="off" disabled={busy||hasPending}/></label>
   <button type="submit" className="btn primary" disabled={busy||hasPending||!answer}>Check draft response</button></form>
   {hasPending&&<button type="button" className="btn secondary" disabled={busy} onClick={()=>{if(pending.current)void send(pending.current);}}>Retry pending draft response</button>}
   {progress&&<p>Independent correct: {progress.independentCorrect} · Independent retry: {progress.independentRetry} · Supported practice: {progress.assisted}{progress.review&&(" · Candidate review interval: "+progress.review.intervalDays+" day(s)")}</p>}
   <p>Progress is a draft practice record, not validated mastery. This screen needs a connection. The separate practice page provides an explicitly downloaded draft pack and durable offline queue. Use only a private device and remove downloaded content before sharing it.</p>
   <div className="actions"><button type="button" className="btn secondary" disabled={busy||hasPending||currentPosition<=0} onClick={()=>choose(available[currentPosition-1])}>Previous draft activity</button><button type="button" className="btn secondary" disabled={busy||hasPending||currentPosition>=available.length-1} onClick={()=>choose(available[currentPosition+1])}>Next draft activity</button></div></div>
  </>}
  {state?.enrolled&&item&&<div hidden={hosted&&mode!=="assess"}><FoundationTransfer key={item.lesson} lesson={item.lesson}/></div>}
  {state?.enrolled&&offlineAvailable&&<div hidden={hosted&&mode!=="speak"}><p>{hosted?"Open the private practice pack for reference voice, local recording and offline study. No automated pronunciation score.":""}</p><a className="btn secondary" href="/engineering/draft/pack" target={hosted?"_blank":undefined} rel={hosted?"noopener noreferrer":undefined}>{hosted?"Open offline and speech practice":"Open local offline and speech practice"}</a>{hosted&&<p className="muted">Opens the standalone offline pack in a new tab so your learning workspace stays open.</p>}</div>}{state?.enrolled&&!offlineAvailable&&<p>Hosted offline and speech practice require separate security validation.</p>}
  <p role="status">{message}</p>
 </article>;
}

function FoundationTransfer({lesson}:{lesson:string}){
 const row=FOUNDATION_TRANSFER.find(r=>r.lesson===lesson);
 const [assessment,setAssessment]=useState(""),[transfer,setTransfer]=useState(""),[reveal,setReveal]=useState(false);
 if(!row)return null;
 return <section aria-label="Foundation assessment and transfer"><h3>Assessment and transfer self-check</h3><p>Try the tasks without notes first. Responses are not saved or automatically scored. Compare with the models only after attempting both.</p>
 <label className="field">Foundation assessment<span>{row.assessment}</span><textarea value={assessment} onChange={e=>setAssessment(e.target.value)} maxLength={1000} rows={3} autoComplete="off"/></label>
 <label className="field">Novel-context transfer<span>{row.transfer}</span><textarea lang="fr" value={transfer} onChange={e=>setTransfer(e.target.value)} maxLength={1000} rows={3} autoComplete="off"/></label>
 <button type="button" className="btn secondary" disabled={!assessment.trim()||!transfer.trim()} aria-expanded={reveal} onClick={()=>setReveal(!reveal)}>Show self-check models</button>
 {reveal&&<div><p>Assessment model: <span dir="auto">{row.assessmentModel}</span></p><p>Transfer model: <span lang="fr" dir="auto">{row.transferModel}</span></p><p>{row.criterion}</p><p>Other suitable responses may exist.</p></div>}
 <p><strong>Optional partner speaking task:</strong> {row.oral} No automated speaking or listening score.</p>
 </section>;
}
