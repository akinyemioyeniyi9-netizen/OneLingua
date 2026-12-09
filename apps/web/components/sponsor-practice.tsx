"use client";
import {createContext,useContext,useState,type ReactNode,type FormEvent} from "react";
import {DRAFT_ITEMS,DRAFT_LESSONS,DRAFT_TRACK,scoreCourseAttempt} from "../../../packages/domain/src/course-draft";
const SponsorContext=createContext(false);
const HostedAccountContext=createContext(false);
export function SponsorPracticeProvider({enabled,hostedAccounts=false,children}:{enabled:boolean;hostedAccounts?:boolean;children:ReactNode}){return <SponsorContext.Provider value={enabled}><HostedAccountContext.Provider value={hostedAccounts}>{children}</HostedAccountContext.Provider></SponsorContext.Provider>;}
export function useHostedSponsorAccounts(){return useContext(HostedAccountContext);}
export function useSponsorPractice(){return useContext(SponsorContext);}
export function SponsorFoundations(){
 const [index,setIndex]=useState(0),[answer,setAnswer]=useState(""),[show,setShow]=useState(false),[assisted,setAssisted]=useState(false),[feedback,setFeedback]=useState(""),[completed,setCompleted]=useState<readonly string[]>([]);
 const item=DRAFT_ITEMS[index];
 function select(i:number){setIndex(i);setAnswer("");setShow(false);setAssisted(false);setFeedback("");}
 function submit(e:FormEvent){e.preventDefault();if(!answer.trim())return;const result=scoreCourseAttempt({action:"attempt",courseId:DRAFT_TRACK.id,version:DRAFT_TRACK.version,id:crypto.randomUUID(),itemId:item.id,answer,assisted:assisted||item.objective.skill==="listening"});setFeedback(result.feedback);if(result.status==="correct")setCompleted(prev=>prev.includes(item.id)?prev:[...prev,item.id]);}
 return <article className="card form" style={{marginTop:"1.5rem"}} aria-labelledby="sponsor-foundations-title">
 <p className="eyebrow">Private Sponsor practice · Version {DRAFT_TRACK.version}</p><h2 id="sponsor-foundations-title">French foundations — Pre-A1 and A1</h2>
 <p>Inspect the actual draft lessons and response feedback. This is an unpublished curriculum candidate, not a validated course or assessment. No personal data, server records or proficiency credit. Practice results last only while this component is open.</p>
 <p>{DRAFT_LESSONS.length} draft lessons · {DRAFT_ITEMS.length} activities · {completed.length} activities answered correctly in this session</p>
 <label className="field">Foundations activity<select value={index} onChange={e=>select(Number(e.target.value))}>{DRAFT_LESSONS.map(l=><optgroup key={l.id} label={l.level+" · "+l.title}>{DRAFT_ITEMS.map((a,i)=>a.lesson===l.id?<option key={a.id} value={i}>{a.title}</option>:null)}</optgroup>)}</select></label>
 <h3>{item.title}</h3><p>Skill: {item.objective.skill}</p>{item.audio&&<p>Accessible transcript (supported practice): <span lang="fr">{item.audio}</span></p>}
 <button type="button" className="btn secondary" aria-expanded={show} onClick={()=>{setShow(!show);setAssisted(true);}}>Study teaching example</button>{show&&<p>{item.teaching}</p>}
 <form className="form" onSubmit={submit}><label className="field">Foundations response<span>{item.activity.instruction}</span><input value={answer} maxLength={160} required autoComplete="off" onChange={e=>{setAnswer(e.target.value);setFeedback("");}}/></label><button type="submit" className="btn primary" disabled={!answer.trim()}>Check foundations response</button></form>
 <p role="status">{feedback}</p><div className="actions"><button type="button" className="btn secondary" disabled={index===0} onClick={()=>select(index-1)}>Previous activity</button><button type="button" className="btn secondary" disabled={index===DRAFT_ITEMS.length-1} onClick={()=>select(index+1)}>Next activity</button><button type="button" className="btn secondary" onClick={()=>{setCompleted([]);select(0);}}>Reset session</button></div>
 <p>Audio playback and recording, offline reopening, PDF downloads, accounts, synchronised records and curriculum administration remain unavailable in this protected interface.</p></article>;
}
