// B4 AI and Speech Intelligence Management (administration). Signed-in AI administrators only.
// Shows credential presence (never values), routing, quotas, health, performance, quality and the
// operational audit trail; changes are validated, bounded by free-tier ceilings and audited.
import {NextRequest,NextResponse} from "next/server";
import {ACCOUNT_COOKIE,accountRequestAllowed,getAccount} from "../../../lib/accounts";
import {aiService,aiAdministrator,readJson} from "../../../lib/ai-service";
import {ENGINES,type EngineId,type QuotaCap} from "../../../../../packages/domain/src/b4-ai-routing";
import {groqChat,geminiChat,ProviderError,type Fetch} from "../../../../../packages/domain/src/b4-ai-providers";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});

async function administrator(req:NextRequest,mutation:boolean){
 if(!accountRequestAllowed(req,mutation))return {error:reply({error:"Unavailable"},404)};
 let account;try{account=await getAccount(req.cookies.get(ACCOUNT_COOKIE)?.value);}catch{return {error:reply({error:"Account storage unavailable"},503)};}
 if(!account)return {error:reply({error:"Sign in required"},401)};
 if(!aiAdministrator(account.handle))return {error:reply({error:"AI administration requires an administrator account"},403)};
 return {account};
}
export async function GET(req:NextRequest){
 const a=await administrator(req,false);if(a.error)return a.error;
 return reply(aiService().status());
}
export async function POST(req:NextRequest){
 const a=await administrator(req,true);if(a.error)return a.error;
 const body=await readJson(req,32768) as Record<string,unknown>|undefined;const ai=aiService(),actor=a.account.handle;
 if(!body)return reply({error:"Invalid request"},400);
 if(body.action==="config")return ai.updateConfig(body.config,actor)?reply(ai.status()):reply({error:"Configuration rejected"},400);
 if(body.action==="cap"&&typeof body.engine==="string"&&body.engine in ENGINES&&body.cap&&typeof body.cap==="object")return ai.updateCap(body.engine as EngineId,body.cap as QuotaCap,actor)?reply(ai.status()):reply({error:"Cap rejected: caps cannot exceed the free-tier ceilings"},400);
 if(body.action==="reset-circuits"){ai.resetCircuits(actor);return reply(ai.status());}
 if(body.action==="clear-cache"){ai.clearCache(actor);return reply(ai.status());}
 if(body.action==="probe"){
  // Health probe: one minimal non-learner request per configured chat provider, counted against quota.
  const results:Record<string,unknown>={};const status=ai.status();
  for(const provider of ["groq","gemini"] as const){
   const engine:EngineId=provider==="groq"?"groq-chat":"gemini-chat",model=ai.config.models[engine]??ENGINES[engine].models[0];
   const key=provider==="groq"?process.env.GROQ_API_KEY?.trim():process.env.GEMINI_API_KEY?.trim();
   if(!key){results[provider]={state:"missing-credential"};continue;}
   if(provider==="gemini"&&!status.config.geminiPermitted){results[provider]={state:"not-permitted"};continue;}
   if(!ai.ledger.reserve(engine,model,40)){results[provider]={state:"quota-protected"};continue;}
   const t0=Date.now();
   try{const messages=[{role:"system" as const,content:"Reply with the single word OK."},{role:"user" as const,content:"Health check"}];
    const r=provider==="groq"?await groqChat(fetch as unknown as Fetch,key,model,messages,{maxTokens:8,timeoutMs:10000}):await geminiChat(fetch as unknown as Fetch,key,model,messages,{maxTokens:8,timeoutMs:10000});
    results[provider]={state:"healthy",model,ms:Date.now()-t0,reply:r.text.trim().slice(0,12)};}
   catch(e){results[provider]={state:e instanceof ProviderError?e.kind:"unavailable",model,ms:Date.now()-t0};}
  }
  console.log("B4_AI_AUDIT "+JSON.stringify({at:new Date().toISOString(),kind:"admin",actor,outcome:"probe",detail:JSON.stringify(results)}));
  return reply({probe:results,...ai.status()});
 }
 return reply({error:"Invalid request"},400);
}
