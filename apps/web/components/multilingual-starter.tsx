"use client";
import {useState,type FormEvent} from "react";
import {LANGUAGES,LANGUAGE_NAMES,type Language} from "../../../packages/domain/src/preferences";
import {starterLesson} from "../../../packages/domain/src/multilingual-starters";
import {everydayLesson} from "../../../packages/domain/src/everyday-production";
import {DraftPdfLinks} from "./draft-pdf-links";
export function MultilingualStarter({initialInstruction,initialTarget}:{initialInstruction:Language;initialTarget:Language}){
 const [instruction,setInstruction]=useState(initialInstruction),[target,setTarget]=useState(initialTarget),[index,setIndex]=useState(0),[show,setShow]=useState(false),[answer,setAnswer]=useState(""),[feedback,setFeedback]=useState("");
 const [level,setLevel]=useState<"Pre-A1"|"A1">("Pre-A1");
 const lesson=level==="Pre-A1"?starterLesson(instruction,target):everydayLesson(instruction,target),item=lesson?.activities[index];
 function reset(){setIndex(0);setAnswer("");setShow(false);setFeedback("");}
 function submit(e:FormEvent){e.preventDefault();if(!lesson||!item)return;const matches=answer.normalize("NFC")===item.example.normalize("NFC");setFeedback(matches?"Matches this draft example.":"Does not match this example. Review the example; other valid forms may exist.");}
 return <article className="card form" style={{marginTop:"1.5rem"}} aria-labelledby="multilingual-starter-title"><h2 id="multilingual-starter-title">Multilingual starter practice</h2><p>Local Pre-A1 and A1 draft expressions for all supported language pairs. These are context-specific examples, not complete courses, validated translations or proficiency evidence. Interface controls are in English; no course credit is awarded.</p>
 <label className="field">Starter instruction language<select value={instruction} onChange={e=>{setInstruction(e.target.value as Language);reset();}}>{LANGUAGES.map(l=><option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}</select></label>
 <label className="field">Starter target language<select value={target} onChange={e=>{setTarget(e.target.value as Language);reset();}}>{LANGUAGES.map(l=><option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}</select></label>
 <label className="field">Starter level<select value={level} onChange={e=>{setLevel(e.target.value as "Pre-A1"|"A1");reset();}}><option value="Pre-A1">Pre-A1</option><option value="A1">A1</option></select></label>
 {!lesson?<p role="status">Choose different instruction and target languages.</p>:item&&<><p>Instruction example variety: {lesson.sourceVariety}. Target example variety: {lesson.targetVariety}.</p><p>Expression {index+1} of {lesson.activities.length}</p><p lang={instruction} dir="auto">{item.meaning}</p><button className="btn secondary" type="button" aria-expanded={show} onClick={()=>setShow(!show)}>Show target example</button>{show&&<p lang={target} dir="auto">{item.example}</p>}
 <form className="form" onSubmit={submit}><label className="field">Starter response<input lang={target} dir="auto" value={answer} maxLength={160} required autoComplete="off" onChange={e=>{setAnswer(e.target.value);setFeedback("");}}/></label><button type="submit" className="btn primary" disabled={!answer}>Check draft example</button></form><p role="status">{feedback}</p><div className="actions"><button type="button" className="btn secondary" disabled={index===0} onClick={()=>{setIndex(index-1);setAnswer("");setShow(false);setFeedback("");}}>Previous expression</button><button type="button" className="btn secondary" disabled={index===lesson.activities.length-1} onClick={()=>{setIndex(index+1);setAnswer("");setShow(false);setFeedback("");}}>Next expression</button></div></>}
 <DraftPdfLinks instruction={instruction} target={target} level={level}/>
 </article>;
}
