"use client";
import {useEffect,useState} from "react";
import {DRAFT_PDF_TYPES,type DraftPdfType} from "../../../packages/domain/src/pdf-resources";
export function DraftPdfLinks({instruction,target,level}:{instruction:string;target:string;level:string}){
 const query=new URLSearchParams({instruction,target,level}).toString();
 const [result,setResult]=useState<{query:string;types:DraftPdfType[]}|null>(null);
 useEffect(()=>{const controller=new AbortController();fetch("/api/draft-pdf?"+query+"&type=list",{signal:controller.signal,cache:"no-store"}).then(async r=>r.ok?await r.json():null).then(x=>{if(!controller.signal.aborted)setResult({query,types:DRAFT_PDF_TYPES.filter(t=>Array.isArray(x?.types)&&x.types.includes(t))});}).catch(()=>{if(!controller.signal.aborted)setResult({query,types:[]});});return()=>controller.abort();},[query]);
 const types=result?.query===query?result.types:[];
 const names:Record<DraftPdfType,string>={"phrase-guide":"Draft phrase guide PDF","workbook":"Draft workbook PDF","answer-key":"Separate draft answer key PDF","coursebook":"Draft foundations coursebook PDF","vocabulary-guide":"Draft vocabulary guide PDF","grammar-guide":"Draft grammar guide PDF","phonetics-guide":"Draft phonetics guide PDF","reading-collection":"Draft reading collection PDF","revision-guide":"Draft revision guide PDF","assessment-practice":"Draft practice assessment PDF","foundations-answer-key":"Separate foundations answer key PDF"};
 return <section aria-label="Supplementary draft PDF resources"><h3>Supplementary draft PDF resources</h3><p>Local engineering files only. Not reviewed, not published; no learning credit.</p>{types.length?types.map(t=><p key={t}><a className="btn secondary" href={"/api/draft-pdf?"+query+"&type="+t} download>{names[t]}</a></p>):<p>No generated PDF is available for this draft selection.</p>}</section>;
}
