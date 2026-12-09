"use client";
import {useEffect,useRef,useState,type MouseEvent} from "react";
import {DRAFT_PDF_TYPES,type DraftPdfType} from "../../../packages/domain/src/pdf-resources";
const names:Record<DraftPdfType,string>={"phrase-guide":"Draft phrase guide PDF","workbook":"Draft workbook PDF","answer-key":"Separate draft answer key PDF","coursebook":"Draft foundations coursebook PDF","vocabulary-guide":"Draft vocabulary guide PDF","grammar-guide":"Draft grammar guide PDF","phonetics-guide":"Draft phonetics guide PDF","reading-collection":"Draft reading collection PDF","revision-guide":"Draft revision guide PDF","assessment-practice":"Draft practice assessment PDF","foundations-answer-key":"Separate foundations answer key PDF"};
const descriptions:Record<DraftPdfType,string>={"phrase-guide":"Contextual expressions and meanings","workbook":"Recall exercises without answers","answer-key":"Answers to the matching recall exercises","coursebook":"Structured foundations lessons and teaching","vocabulary-guide":"Contextual words and examples","grammar-guide":"Grammar contrasts and explanations","phonetics-guide":"Written sound observations","reading-collection":"Reading passages and comprehension","revision-guide":"Condensed lesson review","assessment-practice":"Uncalibrated practice tasks","foundations-answer-key":"Model responses for the corresponding tasks"};
function wait(ms:number,signal:AbortSignal){return new Promise<void>((resolve,reject)=>{if(signal.aborted){reject(new DOMException("Aborted","AbortError"));return;}const abort=()=>{clearTimeout(timer);reject(new DOMException("Aborted","AbortError"));};const timer=setTimeout(()=>{signal.removeEventListener("abort",abort);resolve();},ms);signal.addEventListener("abort",abort,{once:true});});}
export function DraftPdfLinks({instruction,target,level}:{instruction:string;target:string;level:string}){
 const query=new URLSearchParams({instruction,target,level}).toString();
 const [result,setResult]=useState<{query:string;types:DraftPdfType[];available:DraftPdfType[];error:boolean}|null>(null);
 const [reload,setReload]=useState(0),[busy,setBusy]=useState<DraftPdfType|null>(null),[notice,setNotice]=useState(""),[failed,setFailed]=useState<DraftPdfType|null>(null);
 const active=useRef<AbortController|null>(null);
 useEffect(()=>{const controller=new AbortController();active.current?.abort();active.current=null;setBusy(null);setNotice("");setFailed(null);setResult(null);
  fetch("/api/draft-pdf?"+query+"&type=list",{signal:controller.signal,cache:"no-store"}).then(async r=>{if(!r.ok)throw Error("Catalogue unavailable");return r.json();}).then(x=>{if(!controller.signal.aborted)setResult({query,types:DRAFT_PDF_TYPES.filter(t=>Array.isArray(x?.types)&&x.types.includes(t)),available:DRAFT_PDF_TYPES.filter(t=>Array.isArray(x?.available??x?.types)&&(x.available??x.types).includes(t)),error:false});}).catch(()=>{if(!controller.signal.aborted)setResult({query,types:[],available:[],error:true});});
  return()=>{controller.abort();active.current?.abort();active.current=null;};
 },[query,reload]);
 const current=result?.query===query?result:null,types=current?.types??[];
 const href=(type:DraftPdfType)=>"/api/draft-pdf?"+query+"&type="+type;
 const detailed=instruction==="en"&&target==="fr"&&["Pre-A1","A1"].includes(level);
 const label=(type:DraftPdfType)=>type==="foundations-answer-key"&&!detailed?"Reading practice answer key PDF":names[type];
 async function download(type:DraftPdfType,event?:MouseEvent<HTMLAnchorElement>){
  event?.preventDefault();if(active.current)return;
  const controller=new AbortController();active.current=controller;setBusy(type);setFailed(null);setNotice("Preparing "+label(type)+"…");
  const deadline=setTimeout(()=>controller.abort(),85000);
  try{
   let response:Response|undefined;
   for(let n=0;n<3;n++){
    response=await fetch(href(type),{cache:"no-store",signal:controller.signal,credentials:"same-origin"});
    if(response.ok)break;
    if(![429,503].includes(response.status)||n===2)break;
    setNotice("The PDF service is busy. Retrying automatically…");const seconds=Number(response.headers.get("Retry-After")??"3");await wait(Math.min(8,Math.max(1,Number.isFinite(seconds)?seconds:3))*1000,controller.signal);
   }
   if(!response?.ok){if(response?.status===401)throw Error("Sign in again before downloading.");if(response?.status===404)throw Error("This resource is not available for the selected course.");throw Error("The document could not be generated. Please retry.");}
   if(response.headers.get("content-type")?.split(";")[0]!=="application/pdf")throw Error("The server did not return a PDF.");
   const bytes=await response.arrayBuffer();if(bytes.byteLength<5||bytes.byteLength>4*1024*1024||new TextDecoder().decode(bytes.slice(0,5))!=="%PDF-")throw Error("The document was incomplete. Please retry.");
   if(controller.signal.aborted)return;
   const url=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"})),link=document.createElement("a");link.href=url;link.download="draft-"+instruction+"-"+target+"-"+level+"-"+type+".pdf";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);setNotice("PDF sent to your browser downloads.");
  }catch(e){if(active.current===controller){setFailed(type);setNotice(controller.signal.aborted?"Download timed out. Please retry.":e instanceof Error?e.message:"Download failed. Please retry.");}}
  finally{clearTimeout(deadline);if(active.current===controller){active.current=null;setBusy(null);}}
 }
 const missing=current&&!current.error?DRAFT_PDF_TYPES.filter(t=>!current.available.includes(t)):[];
 return <section className="pdf-resource-section" aria-label="Supplementary draft PDF resources"><h3>Supplementary draft PDF resources</h3><p>Private, unreviewed study materials. Limited extracts are not complete courses or proficiency evidence.</p>
  {!current?<p role="status">Loading resources…</p>:current.error?<div><p role="alert">Unable to load the resource catalogue.</p><button className="btn secondary" onClick={()=>setReload(v=>v+1)}>Retry catalogue</button></div>:types.length?<div className="pdf-resource-grid">{types.map(t=><p key={t}><a className="btn secondary" href={href(t)} download aria-disabled={busy!==null||undefined} aria-label={label(t)} onClick={e=>void download(t,e)}><svg className="pdf-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z"/><path d="M13 3v7h7M8 14h8m-8 3h6"/></svg><span><strong>{label(t)}</strong><small>{descriptions[t]}{!detailed?" · Study extract":""}</small></span></a></p>)}</div>:<p>No draft PDF is available for this selection.</p>}
  <p role="status" aria-live="polite" className="pdf-download-status">{notice}</p>{busy&&<progress aria-label="Generating PDF"/>}{failed&&<button type="button" className="btn secondary" disabled={!!busy} onClick={()=>void download(failed)}>Retry download</button>}
  {missing.length>0&&<details className="pdf-planned"><summary>Resources awaiting further authoring</summary><p>These categories are not available for the selected language and level. They remain within the curriculum expansion plan rather than being filled with duplicate documents.</p><ul>{missing.map(t=><li key={t}>{names[t].replace("Draft ","").replace(" PDF","")}</li>)}</ul></details>}
 </section>;
}
