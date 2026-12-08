"use client";
import {useEffect,useState} from "react";
import {FIXTURE_ANSWERS,FIXTURE_VERSION,isLocale,preferredLocale,type Locale,type Learner,type Answer} from "../../../packages/domain/src/index.ts";
import {probeLocalStorage} from "../lib/browser-probe";
type Attempt={id:string;answer:string;correct:boolean;version:string};
const labels={
  en:{locale:"Interface language",intro:"Synthetic engineering fixture. Not an available language course.",objective:"Remember TOKEN-B.",question:"Choose the token you were shown",submit:"Record attempt",history:"Saved attempts",none:"No saved attempts.",saved:"Attempt saved.",signed:"Fixture session",signOut:"End fixture session",probe:"Test local storage and GPU",choose:"Choose synthetic identity"},
  fr:{locale:"Langue de l’interface",intro:"Test technique synthétique. Ce n’est pas un cours disponible.",objective:"Mémorisez TOKEN-B.",question:"Choisissez le jeton présenté",submit:"Enregistrer la réponse",history:"Réponses enregistrées",none:"Aucune réponse enregistrée.",saved:"Réponse enregistrée.",signed:"Session de test",signOut:"Terminer la session",probe:"Tester le stockage local et le GPU",choose:"Choisir une identité fictive"}
};
export default function Fixture(){
 const [locale,setLocale]=useState<Locale>("en"),[learner,setLearner]=useState<Learner|null>(null),[answer,setAnswer]=useState<Answer|null>(null),[attempts,setAttempts]=useState<Attempt[]>([]),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[probe,setProbe]=useState(""),[pending,setPending]=useState<{id:string;answer:Answer}|null>(null);
 const t=labels[locale];
 async function refresh(){const r=await fetch("/api/fixture/attempts",{cache:"no-store"});if(r.ok){const d=await r.json();setLearner(d.learner);setAttempts(d.attempts);}else{setLearner(null);setAttempts([]);}}
 useEffect(()=>{try{const saved=localStorage.getItem("ol-fixture-locale");setLocale(isLocale(saved)?saved:preferredLocale(navigator.languages));}catch{setLocale(preferredLocale(navigator.languages));}void refresh().catch(()=>setStatus("Fixture service unavailable."));},[]);
 useEffect(()=>{document.documentElement.lang=locale;},[locale]);
 function changeLocale(v:string){if(!isLocale(v))return;setLocale(v);try{localStorage.setItem("ol-fixture-locale",v);}catch{}}
 async function session(id:Learner|null){
  setBusy(true);setStatus("");setAttempts([]);setLearner(null);setPending(null);setAnswer(null);
  try{const r=await fetch("/api/fixture/session",{method:id?"POST":"DELETE",headers:{"Content-Type":"application/json"},...(id?{body:JSON.stringify({learner:id})}:{})});if(!r.ok)throw Error();if(id)await refresh();}catch{setStatus("Fixture session could not be changed. Retry.");}finally{setBusy(false);}
 }
 async function submit(){
  if(!answer&&!pending)return;
  const payload=pending??{id:crypto.randomUUID(),answer:answer!};setPending(payload);setBusy(true);setStatus("");
  try{const r=await fetch("/api/fixture/attempts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,version:FIXTURE_VERSION})});if(!r.ok)throw Error();setPending(null);setAnswer(null);await refresh();setStatus(t.saved);}catch{setStatus("Attempt not confirmed. Retry with the same ID; no completion is assumed.");}finally{setBusy(false);}
 }
 return <main><h1>OneLingua</h1><p className="notice">B1 · Local development only · {t.intro}</p>
 <label htmlFor="locale">{t.locale}</label><select id="locale" value={locale} onChange={e=>changeLocale(e.target.value)}><option value="en">English</option><option value="fr">Français</option></select>
 <section aria-label={t.signed}><h2>{t.signed}</h2>{learner?<><p>{learner}</p><button disabled={busy} onClick={()=>void session(null)}>{t.signOut}</button></>:<><p>{t.choose}</p><button disabled={busy} onClick={()=>void session("alpha")}>Alpha</button><button disabled={busy} onClick={()=>void session("beta")}>Beta</button></>}</section>
 {learner&&<><section><h2>{t.objective}</h2><fieldset disabled={busy||pending!==null}><legend>{t.question}</legend>{FIXTURE_ANSWERS.map(v=><label key={v}><input type="radio" name="answer" checked={answer===v} onChange={()=>setAnswer(v)}/>{v}</label>)}</fieldset><button disabled={busy||(!answer&&!pending)} onClick={()=>void submit()}>{t.submit}</button></section><section><h2>{t.history}</h2>{attempts.length?<ul>{attempts.map(a=><li key={a.id}>{a.answer} — {a.correct?"✓":"×"}</li>)}</ul>:<p>{t.none}</p>}</section></>}
 <p role="status" className="status">{status}</p><section><h2>Browser capability probe</h2><button disabled={busy} onClick={async()=>setProbe(await probeLocalStorage())}>{t.probe}</button><p role="status">{probe}</p><p className="notice">Local storage round-trip and graphics availability only; no offline synchronisation or 3D renderer is validated.</p></section>
 </main>;
}
