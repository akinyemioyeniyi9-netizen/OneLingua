"use client";
// AI and Speech Intelligence Management (B4 PR #17). Administrator-only view of the hybrid AI
// orchestration: credential status (presence only), providers, models, routing and language
// overrides, quotas and cost protection, provider health, performance, quality, capability matrix
// and the operational audit trail. All changes are validated and audited on the server.
import {useEffect,useState} from "react";
import {LANGUAGES,LANGUAGE_NAMES,type Language} from "../../../packages/domain/src/preferences";
import {DEFAULT_ROUTES,ENGINES,type AiFunction,type EngineId,type RoutingConfig,type QuotaCap} from "../../../packages/domain/src/b4-ai-routing";

type Status={
 credentials:{groq:string;gemini:string};sponsorPreview:boolean;config:RoutingConfig;functions:AiFunction[];
 quota:{caps:Record<string,QuotaCap>;usage:{engine:string;model:string;requestsToday:number;unitsToday:number;lastMinute:number}[];day:string};
 circuits:{key:string;failures:number;open:boolean;openUntil:string|null}[];
 metrics:{engine:string;model:string;calls:number;ok:number;failed:number;rejected:number;p50Ms:number|null;p95Ms:number|null;lastError:string|null;lastOkAt:string|null;successRate:number|null;validationPassRate:number|null}[];
 capability:Record<string,Record<string,Record<string,string>>>;ttsCache:{entries:number;bytes:number};
 audit:{at:string;kind:string;fn?:string;language?:string;engine?:string;model?:string;outcome:string;ms?:number;actor?:string;detail?:string}[];
 probe?:Record<string,{state:string;model?:string;ms?:number}>;
};
const pct=(v:number|null)=>v===null?"—":Math.round(v*100)+"%";
const STATUS_MARK:Record<string,string>={qualified:"Q",provisional:"P",restricted:"R",unsupported:"–"};

export function AiAdministration(){
 const [s,setS]=useState<Status|null>(null),[error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const [fn,setFn]=useState<AiFunction>("conversation"),[lang,setLang]=useState<Language|"">("");
 async function load(){try{const r=await fetch("/api/ai-admin",{cache:"no-store",credentials:"same-origin"});const d=await r.json().catch(()=>({}));if(!r.ok){setS(null);setError(d.error??"AI administration unavailable");return;}setError("");setS(d);}catch{setError("AI administration unavailable");}}
 useEffect(()=>{void load();},[]);
 async function post(body:Record<string,unknown>,done:string){
  setBusy(true);setMessage("");
  try{const r=await fetch("/api/ai-admin",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));
   if(!r.ok){setMessage(d.error??"Change rejected.");return;}setS(d);setMessage(done);}
  catch{setMessage("AI administration unavailable.");}finally{setBusy(false);}
 }
 if(error)return <article className="card form ai-admin"><h2>AI and Speech Intelligence Management</h2><p role="status">{error}.</p></article>;
 if(!s)return <article className="card form ai-admin"><h2>AI and Speech Intelligence Management</h2><p role="status">Loading…</p></article>;
 const cfg=s.config;
 const save=(next:RoutingConfig,done:string)=>post({action:"config",config:next},done);
 const key=lang?fn+":"+lang:fn;
 const chain=(cfg.routes[key]??cfg.routes[fn]??DEFAULT_ROUTES[fn]) as EngineId[];
 function move(i:number,dir:-1|1){const next=[...chain];const j=i+dir;if(j<0||j>=next.length)return;[next[i],next[j]]=[next[j],next[i]];
  void save({...cfg,routes:{...cfg.routes,[key]:next}},"Route updated for "+key+".");}
 function resetRoute(){const routes={...cfg.routes};delete routes[key];void save({...cfg,routes},"Route for "+key+" restored to default.");}
 return <article className="card form ai-admin" aria-labelledby="ai-admin-title">
  <h2 id="ai-admin-title">AI and Speech Intelligence Management</h2>
  <p>Administrator controls for OneLingua's hybrid AI. Learners never choose providers or models. Credentials are held only in the server environment and are never displayed.</p>
  <p role="status" aria-live="polite">{message}</p>

  <section aria-label="Providers and credentials"><h3>Providers and credentials</h3>
   <table className="ai-admin-table"><thead><tr><th scope="col">Provider</th><th scope="col">Credential</th><th scope="col">Enabled</th><th scope="col">Terms</th><th scope="col">Probe</th></tr></thead><tbody>
    {(["groq","gemini"] as const).map(p=><tr key={p}><th scope="row">{p==="groq"?"Groq":"Google Gemini"}</th><td>{s.credentials[p]}</td>
     <td><label><input type="checkbox" checked={!cfg.disabledProviders.includes(p)} disabled={busy} onChange={e=>void save({...cfg,disabledProviders:e.target.checked?cfg.disabledProviders.filter(x=>x!==p):[...cfg.disabledProviders,p]},(p==="groq"?"Groq":"Gemini")+(e.target.checked?" enabled.":" disabled."))}/> <span className="ai-admin-hidden">{p} enabled</span></label></td>
     <td>{p==="gemini"?<label><input type="checkbox" checked={cfg.geminiPermitted} disabled={busy||!s.sponsorPreview} onChange={e=>void save({...cfg,geminiPermitted:e.target.checked},"Gemini terms setting updated.")}/> Restricted preview only</label>:"Free plan, no billing"}</td>
     <td>{s.probe?.[p]?s.probe[p].state+(s.probe[p].ms!==undefined?" · "+s.probe[p].ms+" ms":""):"—"}</td></tr>)}
   </tbody></table>
   <div className="actions"><button type="button" className="btn secondary" disabled={busy} onClick={()=>void post({action:"probe"},"Health probe complete.")}>Probe provider health</button>
    <button type="button" className="btn secondary" disabled={busy} onClick={()=>void post({action:"reset-circuits"},"Circuit breakers reset.")}>Reset circuit breakers</button>
    <button type="button" className="btn secondary" disabled={busy} onClick={()=>void load()}>Refresh</button></div>
   <label><input type="checkbox" checked={cfg.evaluationMode} disabled={busy} onChange={e=>void save({...cfg,evaluationMode:e.target.checked},"Evaluation mode "+(e.target.checked?"on":"off")+".")}/> Evaluation mode: allow engines not yet qualified for a language (shown to learners as not yet qualified). Unsupported languages are never routed.</label>
  </section>

  <section aria-label="Models"><h3>Models</h3><div className="ai-admin-grid">
   {(Object.keys(ENGINES) as EngineId[]).filter(e=>ENGINES[e].provider!=="local").map(e=><label key={e} className="field">{ENGINES[e].label}<select value={cfg.models[e]??ENGINES[e].models[0]} disabled={busy} onChange={ev=>void save({...cfg,models:{...cfg.models,[e]:ev.target.value}},ENGINES[e].label+" model updated.")}>{ENGINES[e].models.map(m=><option key={m}>{m}</option>)}</select></label>)}
  </div></section>

  <section aria-label="Routing"><h3>Primary and fallback routing</h3>
   <div className="ai-admin-grid"><label className="field">Function<select value={fn} onChange={e=>setFn(e.target.value as AiFunction)}>{s.functions.map(f=><option key={f}>{f}</option>)}</select></label>
    <label className="field">Language override<select value={lang} onChange={e=>setLang(e.target.value as Language|"")}><option value="">All languages</option>{LANGUAGES.map(l=><option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}</select></label></div>
   <ol>{chain.map((e,i)=><li key={e}>{ENGINES[e].label} <small>({ENGINES[e].provider==="local"?"local":cfg.models[e]??ENGINES[e].models[0]})</small> <button type="button" className="btn secondary small" disabled={busy||i===0} onClick={()=>move(i,-1)} aria-label={"Move "+ENGINES[e].label+" up"}>Up</button> <button type="button" className="btn secondary small" disabled={busy||i===chain.length-1} onClick={()=>move(i,1)} aria-label={"Move "+ENGINES[e].label+" down"}>Down</button></li>)}</ol>
   {cfg.routes[key]&&<button type="button" className="btn secondary" disabled={busy} onClick={resetRoute}>Restore default for {key}</button>}
  </section>

  <section aria-label="Quota and cost protection"><h3>Free-tier quota and cost protection (£0)</h3>
   <p>Requests stop at these caps, which cannot be raised above the providers' free limits. Both provider accounts must have no billing attached. Day: {s.quota.day} (UTC).</p>
   <table className="ai-admin-table"><thead><tr><th scope="col">Engine</th><th scope="col">Per minute</th><th scope="col">Per day</th><th scope="col">Daily units</th><th scope="col">Used today</th></tr></thead><tbody>
    {Object.entries(s.quota.caps).map(([e,c])=>{const used=s.quota.usage.filter(u=>u.engine===e);return <tr key={e}><th scope="row">{ENGINES[e as EngineId]?.label??e}</th><td>{c.rpm}</td>
     <td><input type="number" min={0} max={c.rpd} defaultValue={c.rpd} aria-label={"Daily request cap for "+e} disabled={busy} onBlur={ev=>{const v=Number(ev.target.value);if(v!==c.rpd)void post({action:"cap",engine:e,cap:{...c,rpd:v}},"Cap updated.");}}/></td>
     <td>{c.unitsPerDay} {c.unit}</td><td>{used.length?used.map(u=>u.requestsToday+" req, "+u.unitsToday+" "+c.unit+" ("+u.model+")").join("; "):"0"}</td></tr>;})}
   </tbody></table>
   <p>Synthesised curriculum audio cache: {s.ttsCache.entries} phrases, {Math.round(s.ttsCache.bytes/1024)} KB. <button type="button" className="btn secondary small" disabled={busy} onClick={()=>void post({action:"clear-cache"},"Audio cache cleared.")}>Clear</button></p>
  </section>

  <section aria-label="Health, performance and quality"><h3>Health, performance and quality</h3>
   {s.metrics.length?<table className="ai-admin-table"><thead><tr><th scope="col">Engine</th><th scope="col">Model</th><th scope="col">Calls</th><th scope="col">Success</th><th scope="col">Quality pass</th><th scope="col">p50 / p95</th><th scope="col">Last error</th></tr></thead><tbody>
    {s.metrics.map(m=><tr key={m.engine+m.model}><th scope="row">{ENGINES[m.engine as EngineId]?.label??m.engine}</th><td>{m.model}</td><td>{m.calls}</td><td>{pct(m.successRate)}</td><td>{pct(m.validationPassRate)}</td><td>{m.p50Ms??"—"} / {m.p95Ms??"—"} ms</td><td>{m.lastError??"none"}</td></tr>)}
   </tbody></table>:<p>No provider requests since the server started.</p>}
   {s.circuits.filter(c=>c.open).length>0&&<p>Temporarily paused: {s.circuits.filter(c=>c.open).map(c=>c.key+" until "+c.openUntil).join("; ")}.</p>}
  </section>

  <section aria-label="Language capability"><h3>Language capability for {fn}</h3>
   <p><small>Q qualified by live evidence · P provisional (evaluation mode only) · R restricted · – unsupported</small></p>
   <div className="ai-admin-scroll"><table className="ai-admin-table"><thead><tr><th scope="col">Engine</th>{LANGUAGES.map(l=><th key={l} scope="col" title={LANGUAGE_NAMES[l]}>{l}</th>)}</tr></thead><tbody>
    {Object.entries(s.capability[fn]??{}).map(([e,row])=><tr key={e}><th scope="row">{ENGINES[e as EngineId]?.label??e}</th>{LANGUAGES.map(l=><td key={l} title={row[l]}>{STATUS_MARK[row[l]]??"?"}</td>)}</tr>)}
   </tbody></table></div>
  </section>

  <section aria-label="Operational audit"><h3>Operational audit (latest 100, no learner content)</h3>
   <div className="ai-admin-scroll"><table className="ai-admin-table"><thead><tr><th scope="col">Time (UTC)</th><th scope="col">Type</th><th scope="col">Function</th><th scope="col">Language</th><th scope="col">Engine</th><th scope="col">Outcome</th><th scope="col">ms</th></tr></thead><tbody>
    {s.audit.map((a,i)=><tr key={i}><td>{a.at.slice(11,19)}</td><td>{a.kind}{a.actor?" · "+a.actor:""}</td><td>{a.fn??"—"}</td><td>{a.language??"—"}</td><td>{a.engine??"—"}</td><td>{a.outcome}</td><td>{a.ms??""}</td></tr>)}
   </tbody></table></div>
  </section>
 </article>;
}
