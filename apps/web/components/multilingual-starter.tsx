"use client";
import {useState,type FormEvent} from "react";
import {LANGUAGES,LANGUAGE_NAMES,type Language} from "../../../packages/domain/src/preferences";
import {starterLesson} from "../../../packages/domain/src/multilingual-starters";
import {everydayLesson} from "../../../packages/domain/src/everyday-production";
import {readingLesson,isReadingLevel,type ReadingLevel,READING_LEVELS} from "../../../packages/domain/src/context-reading";
import {DraftPdfLinks} from "./draft-pdf-links";
import {studyExtract} from "../../../packages/domain/src/resource-extracts";
export function MultilingualStarter({initialInstruction,initialTarget}:{initialInstruction:Language;initialTarget:Language}){
 const [instruction,setInstruction]=useState(initialInstruction),[target,setTarget]=useState(initialTarget),[index,setIndex]=useState(0),[show,setShow]=useState(false),[answer,setAnswer]=useState(""),[feedback,setFeedback]=useState("");
 const [level,setLevel]=useState<"Pre-A1"|"A1"|ReadingLevel>("Pre-A1");
 const lesson=level==="Pre-A1"?starterLesson(instruction,target):level==="A1"?everydayLesson(instruction,target):null,item=lesson?.activities[index];const reading=isReadingLevel(level)?readingLesson(instruction,target,level):null,passage=reading?.items[index];
 function reset(){setIndex(0);setAnswer("");setShow(false);setFeedback("");}
 function submit(e:FormEvent){e.preventDefault();if(!lesson||!item)return;const matches=answer.normalize("NFC")===item.example.normalize("NFC");setFeedback(matches?"Matches this draft example.":"Does not match this example. Review the example; other valid forms may exist.");}
 return <article className="card form" style={{marginTop:"1.5rem"}} aria-labelledby="multilingual-starter-title"><h2 id="multilingual-starter-title">Multilingual starter practice</h2><p>Local Pre-A1 and A1 draft expressions and A2 to C2 contextual reading for all supported language pairs. These are context-specific examples, not complete courses, validated translations or proficiency evidence. Interface controls are in English; no course credit is awarded.</p>
 <label className="field">Starter instruction language<select value={instruction} onChange={e=>{setInstruction(e.target.value as Language);reset();}}>{LANGUAGES.map(l=><option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}</select></label>
 <label className="field">Starter target language<select value={target} onChange={e=>{setTarget(e.target.value as Language);reset();}}>{LANGUAGES.map(l=><option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}</select></label>
 <label className="field">Starter level<select value={level} onChange={e=>{setLevel(e.target.value as "Pre-A1"|"A1"|ReadingLevel);reset();}}><option value="Pre-A1">Pre-A1</option><option value="A1">A1</option>{READING_LEVELS.map(l=><option key={l} value={l}>{l}</option>)}</select></label>
 {isReadingLevel(level)?(passage&&reading?<><p>Contextual reading {index+1} of {reading.items.length}. Read the target-language passage and answer the question. No course credit.</p><p lang={target} dir="auto">{passage.passage}</p><p lang={instruction} dir="auto">{passage.question}</p><label className="field">Your reading response<textarea lang={instruction} dir="auto" rows={4} maxLength={2000} value={answer} onChange={e=>setAnswer(e.target.value)}/></label><button type="button" className="btn secondary" aria-expanded={show} onClick={()=>setShow(!show)}>Show draft model answer and translation</button>{show&&<><p lang={instruction} dir="auto">{passage.modelAnswer}</p><p lang={instruction} dir="auto">{passage.translation}</p></>}<div className="actions"><button type="button" className="btn secondary" disabled={index===0} onClick={()=>{setIndex(index-1);setShow(false);setAnswer("");}}>Previous passage</button><button type="button" className="btn secondary" disabled={index===reading.items.length-1} onClick={()=>{setIndex(index+1);setShow(false);setAnswer("");}}>Next passage</button></div></>:<p role="status">Choose different instruction and target languages.</p>):!lesson?<p role="status">Choose different instruction and target languages.</p>:item&&<><p>Instruction example variety: {lesson.sourceVariety}. Target example variety: {lesson.targetVariety}.</p><p>Expression {index+1} of {lesson.activities.length}</p><p lang={instruction} dir="auto">{item.meaning}</p><button className="btn secondary" type="button" aria-expanded={show} onClick={()=>setShow(!show)}>Show target example</button>{show&&<p lang={target} dir="auto">{item.example}</p>}
 <form className="form" onSubmit={submit}><label className="field">Starter response<input lang={target} dir="auto" value={answer} maxLength={160} required autoComplete="off" onChange={e=>{setAnswer(e.target.value);setFeedback("");}}/></label><button type="submit" className="btn primary" disabled={!answer}>Check draft example</button></form><p role="status">{feedback}</p><div className="actions"><button type="button" className="btn secondary" disabled={index===0} onClick={()=>{setIndex(index-1);setAnswer("");setShow(false);setFeedback("");}}>Previous expression</button><button type="button" className="btn secondary" disabled={index===lesson.activities.length-1} onClick={()=>{setIndex(index+1);setAnswer("");setShow(false);setFeedback("");}}>Next expression</button></div></>}
 <SupplementaryStudy instruction={instruction} target={target} level={level}/>
 <DraftPdfLinks instruction={instruction} target={target} level={level}/>
 </article>;
}

function SupplementaryStudy({instruction,target,level}:{instruction:Language;target:Language;level:"Pre-A1"|"A1"|ReadingLevel}){
 const e=studyExtract(instruction,target,level);if(!e)return null;
 return <details><summary>Supplementary draft study extract</summary><p>No proficiency credit. Grammar and sound notes are in English and await qualified review.</p>
 <h3>Contextual expressions</h3><p lang={target} dir="auto">{e.first.target}</p><p lang={instruction} dir="auto">{e.first.meaning}</p><p lang={target} dir="auto">{e.second.target}</p><p lang={instruction} dir="auto">{e.second.meaning}</p>
 <h3>Vocabulary</h3><p lang={target} dir="auto">{e.word.target}</p><p lang={instruction} dir="auto">{e.word.meaning}</p>
 <h3>Grammar contrast</h3><p lang="en">{e.grammarNote}</p><h3>Written sound observation</h3><p lang={target} dir="auto">{e.sound.target}</p><p lang="en">{e.sound.note}</p>
 {e.reading&&<><h3>Foundation reading</h3><p lang={target} dir="auto">{e.reading.passage}</p><p lang={instruction} dir="auto">{e.reading.question}</p><details><summary>Show draft model answer</summary><p lang={instruction} dir="auto">{e.reading.answer}</p><p lang={instruction} dir="auto">{e.reading.translation}</p></details></>}
 </details>;
}
