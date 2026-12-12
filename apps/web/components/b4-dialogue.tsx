"use client";
import {useState,type FormEvent} from "react";
import {GroundedTutor} from "./b4-tutor";
import {B4Speech} from "./b4-speech";
import {CloudConsentProvider,CloudConsentPanel} from "./b4-cloud-consent";
import {contextualDialogue,contextualDialogueReply} from "../../../packages/domain/src/b4-dialogue";
import {ruleFindings} from "../../../packages/domain/src/b4-grammar";
import {LANGUAGES,type Language} from "../../../packages/domain/src/learning";
export function B4Dialogue({pair,level="Pre-A1"}:{pair:string;level?:string}){
 const turns=contextualDialogue(pair),target=pair.split("-")[1];
 const [step,setStep]=useState(0),[input,setInput]=useState(""),[feedback,setFeedback]=useState("");
 const [history,setHistory]=useState<{prompt:string;answer:string}[]>([]);
 function reset(){setStep(0);setInput("");setFeedback("");setHistory([]);}
 function submit(e:FormEvent){e.preventDefault();const result=contextualDialogueReply(pair,step,input);
 // Contextual feedback: the turn's curriculum reference plus deterministic grammar rules for the target language.
 const rules=result.kind==="retry"&&LANGUAGES.includes(target as Language)?ruleFindings(input,target as Language):[];
 setFeedback([result.feedback,...rules.map(r=>r.found+" → "+r.suggestion+": "+r.explanation)].join(" "));
 if(result.kind==="match"){setHistory(old=>[...old,{prompt:turns[step].prompt,answer:input}]);setStep(result.next);setInput("");}}
 return <CloudConsentProvider><CloudConsentPanel/><GroundedTutor key={pair} pair={pair}/><B4Speech pair={pair} level={level}/><article className="card form"><h2>Guided conversation research</h2><p>Curriculum-grounded four-turn starter conversation. Draft deterministic exercise, not an AI tutor or proficiency assessment. Text stays in this page session; no recording or upload. Open conversation, speech recognition and speech analysis are separate on-device research tools on this page.</p>
 {!turns.length?<p>No curriculum dialogue is available for this language pair.</p>:<>{history.length>0&&<ol aria-label="Session review">{history.map((turn,i)=><li key={i}><span lang={target}>{turn.prompt} / {turn.answer}</span></li>)}</ol>}
 {step<turns.length?<form onSubmit={submit}><p lang={target} dir="auto">{turns[step].prompt}</p><p>{["Return the greeting.","Ask the speaker to repeat.","The speaker repeated the greeting. Thank them.","Say goodbye."][step]}</p><p dir="auto">{turns[step].meaning}</p><label className="field">Your reply<input lang={target} value={input} maxLength={240} onChange={e=>setInput(e.target.value)} required autoComplete="off"/></label><button className="btn primary" type="submit">Check example reply</button></form>:<p>Draft conversation complete. No proficiency credit awarded.</p>}
 <p role="status">{feedback}</p><button className="btn secondary" type="button" onClick={reset}>Delete session and restart</button></>}
 </article></CloudConsentProvider>;
}
