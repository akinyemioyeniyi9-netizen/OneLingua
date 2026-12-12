// Server-only access to the B4 hybrid AI orchestrator. Provider credentials are read from the
// server environment (GROQ_API_KEY, GEMINI_API_KEY) and are never sent to the browser, logged or
// returned. One orchestrator per server process, shared across route modules through globalThis.
import {AiOrchestrator} from "../../../packages/domain/src/b4-ai-service";
import {qualifiedCapability} from "../../../packages/domain/src/b4-ai-qualification";
import type {Fetch} from "../../../packages/domain/src/b4-ai-providers";
import {sponsorEnabled,SPONSOR_HANDLE} from "./sponsor-account-policy";
import {fixtureEnabled} from "./fixture-session";

const store=globalThis as typeof globalThis&{__onelinguaAi?:AiOrchestrator};
const key=(v:string|undefined)=>{const k=v?.trim();return k&&k.length>=20&&k.length<=200&&/^[A-Za-z0-9_\-.]+$/.test(k)?k:undefined;};
export function aiService():AiOrchestrator{
 // Gemini terms decision (Sponsor, 2026-12-11): Gemini runs only in the restricted Sponsor preview,
 // or in the disposable local engineering fixture when explicitly requested for validation.
 const sponsorPreview=sponsorEnabled()||(fixtureEnabled()&&process.env.ONELINGUA_AI_FIXTURE_GEMINI==="1");
 store.__onelinguaAi??=new AiOrchestrator({keys:{groq:key(process.env.GROQ_API_KEY),gemini:key(process.env.GEMINI_API_KEY)},fetch:fetch as unknown as Fetch,sponsorPreview,log:line=>console.log(line),capability:qualifiedCapability,
  voices:{gemini:process.env.ONELINGUA_GEMINI_VOICE||undefined,groqEnglish:process.env.ONELINGUA_GROQ_VOICE_EN||undefined,groqArabic:process.env.ONELINGUA_GROQ_VOICE_AR||undefined}});
 return store.__onelinguaAi;
}
/** AI administration is limited to named account handles (default: the Sponsor account in Sponsor mode). */
export function aiAdministrator(handle:string):boolean{
 const list=(process.env.ONELINGUA_AI_ADMIN_HANDLES??(sponsorEnabled()?SPONSOR_HANDLE:"")).split(",").map(s=>s.trim()).filter(Boolean);
 return list.includes(handle);
}
/** Bounded JSON body reader (UTF-8, size-limited). */
export async function readJson(req:Request,limit:number):Promise<unknown|undefined>{
 if(req.headers.get("content-type")?.split(";")[0]!=="application/json")return undefined;
 const declared=req.headers.get("content-length");if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>limit))return undefined;
 const reader=req.body?.getReader();if(!reader)return undefined;
 const decoder=new TextDecoder("utf-8",{fatal:true});let total=0,raw="";
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel().catch(()=>{});return undefined;}raw+=decoder.decode(value,{stream:true});}
  raw+=decoder.decode();const data:unknown=JSON.parse(raw);return data&&typeof data==="object"&&!Array.isArray(data)?data:undefined;}
 catch{return undefined;}finally{reader.releaseLock();}
}
