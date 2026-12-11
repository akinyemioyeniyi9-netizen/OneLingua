// Browser client for the B4 hybrid AI service. The browser never sees provider names as choices,
// models or credentials: it sends a task with the learner's consent and receives a result, or an
// instruction to use a local engine. Nothing is stored; requests are same-origin only.
import {floatToWav,toBase64} from "../../../packages/domain/src/b4-ai-providers";
import {CONSENT_VERSION,type EngineId} from "../../../packages/domain/src/b4-ai-routing";

export type CloudConsent={text:boolean;audio:boolean};
export type CloudOk<T>={ok:true;result:T;engine:EngineId;label:string;model:string;qualified:boolean;latencyMs:number};
export type CloudFallback={ok:false;local:EngineId|null;reason:string;latencyMs:number};
export type CloudResult<T>=CloudOk<T>|CloudFallback;

const OUTCOME_TEXT:Record<string,string>={"no-consent":"consent not given","no-credential":"provider not configured","disabled":"provider switched off by an administrator","unsupported-language":"language not supported","unqualified":"not yet qualified for this language","quota":"free quota protection","circuit-open":"provider temporarily unhealthy","provider-terms":"not permitted by provider terms","rate-limit":"provider busy","timeout":"provider too slow","unavailable":"provider unavailable","auth":"provider credential rejected","invalid-request":"provider refused the request","blocked":"provider safety block","bad-output":"provider returned no usable output","rejected":"reply failed quality checks"};
export function describeTrace(trace:{engine:string;outcome:string}[]|undefined):string{
 if(!trace?.length)return "";
 return trace.filter(t=>t.outcome!=="ok").map(t=>OUTCOME_TEXT[t.outcome]??t.outcome).filter((v,i,a)=>a.indexOf(v)===i).join("; ");
}

export async function cloud<T>(action:string,payload:Record<string,unknown>,consent:CloudConsent,signal?:AbortSignal):Promise<CloudResult<T>>{
 const started=performance.now();
 try{
  const res=await fetch("/api/ai",{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({action,...payload,consent:{version:CONSENT_VERSION,...consent}}),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(40000)]):AbortSignal.timeout(40000)});
  const data=await res.json().catch(()=>null) as Record<string,unknown>|null;
  if(!res.ok||!data)return {ok:false,local:null,reason:res.status===401?"sign-in required for cloud AI":res.status===404?"cloud AI unavailable in this preview":res.status===429?"too many requests; wait a minute":"cloud AI unavailable",latencyMs:performance.now()-started};
  if(data.ok===true)return data as unknown as CloudOk<T>;
  return {ok:false,local:(data.local as EngineId|null)??null,reason:describeTrace(data.trace as {engine:string;outcome:string}[])||"no cloud engine available",latencyMs:Number(data.latencyMs)||performance.now()-started};
 }catch(e){return {ok:false,local:null,reason:(e as Error)?.name==="AbortError"?"stopped":"network error",latencyMs:performance.now()-started};}
}
/** 16 kHz float samples → base64 16-bit PCM WAV for upload. */
export function wavBase64(samples:Float32Array,rate=16000){return toBase64(floatToWav(samples,rate));}

let current:HTMLAudioElement|null=null;
export function stopPlayback(){if(current){current.pause();current.src="";current=null;}}
/** Plays provider-synthesised WAV audio. Resolves when playback ends; rejects if the browser cannot play it. */
export function playWav(base64:string):Promise<void>{
 stopPlayback();
 return new Promise((resolve,reject)=>{const a=new Audio("data:audio/wav;base64,"+base64);current=a;a.onended=()=>{if(current===a)current=null;resolve();};a.onerror=()=>{if(current===a)current=null;reject(Error("Audio playback failed"));};a.play().catch(reject);});
}
