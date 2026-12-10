"use client";
import {useState,type FormEvent} from "react";
import {GroundedTutor} from "./b4-tutor";
import {B4_FIXTURE,dialogueReply} from "../../../packages/domain/src/b4-dialogue";
export function B4Dialogue({pair}:{pair:string}){
 const [step,setStep]=useState(0),[input,setInput]=useState(""),[feedback,setFeedback]=useState("");
 const [history,setHistory]=useState<{prompt:string;answer:string}[]>([]);
 function reset(){setStep(0);setInput("");setFeedback("");setHistory([]);}
 function submit(e:FormEvent){e.preventDefault();const result=dialogueReply(pair,step,input);setFeedback(result.feedback);
 if(result.kind==="match"){setHistory(old=>[...old,{prompt:B4_FIXTURE[step].prompt,answer:input}]);setStep(result.next);setInput("");}}
 return <><GroundedTutor key={pair} pair={pair}/><article className="card form"><h2>Guided conversation research</h2><p>Draft deterministic exercise, not an AI tutor or proficiency assessment. Text stays in this page session; no recording or upload. Live AI, speech recognition and pronunciation scoring remain unavailable.</p>
 {pair!=="en-fr"?<p>Conversation research is currently limited to French through English.</p>:<>{history.length>0&&<ol aria-label="Session review">{history.map((turn,i)=><li key={i}><span lang="fr">{turn.prompt} / {turn.answer}</span></li>)}</ol>}
 {step<B4_FIXTURE.length?<form onSubmit={submit}><p lang="fr">{B4_FIXTURE[step].prompt}</p><label className="field">Your reply<input lang="fr" value={input} maxLength={240} onChange={e=>setInput(e.target.value)} required autoComplete="off"/></label><button className="btn primary" type="submit">Check example reply</button></form>:<p>Draft conversation complete. No proficiency credit awarded.</p>}
 <p role="status">{feedback}</p><button className="btn secondary" type="button" onClick={reset}>Delete session and restart</button></>}
 </article></>;
}
