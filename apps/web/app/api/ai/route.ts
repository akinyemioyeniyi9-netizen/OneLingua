// B4 learner AI endpoint. Signed-in learners send a task; the server chooses providers and models.
// Learner text and audio are forwarded to Groq or Gemini only with explicit consent, are never
// stored or logged, and responses carry only the result and which engine produced it.
import {NextRequest,NextResponse} from "next/server";
import {ACCOUNT_COOKIE,accountRequestAllowed,getAccount} from "../../../lib/accounts";
import {aiService,readJson} from "../../../lib/ai-service";
import {parseConsent,validLevel,type RunResult} from "../../../../../packages/domain/src/b4-ai-service";
import {fromBase64,toBase64} from "../../../../../packages/domain/src/b4-ai-providers";
import {LANGUAGES,type Language} from "../../../../../packages/domain/src/learning";
import {ENGINES} from "../../../../../packages/domain/src/b4-ai-routing";
import type {ChatTurn} from "../../../../../packages/domain/src/b4-conversation";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
const lang=(v:unknown):v is Language=>typeof v==="string"&&LANGUAGES.includes(v as Language);
const str=(v:unknown,max:number):v is string=>typeof v==="string"&&v.length<=max;
const windows=new Map<string,number[]>();
function allow(account:string){const now=Date.now(),list=(windows.get(account)??[]).filter(t=>t>now-60000);if(list.length>=30){windows.set(account,list);return false;}list.push(now);windows.set(account,list);return true;}
function history(v:unknown):ChatTurn[]|null{if(!Array.isArray(v)||v.length>40)return null;const out:ChatTurn[]=[];for(const t of v){if(!t||typeof t!=="object"||(t.role!=="learner"&&t.role!=="partner")||!str(t.text,400))return null;out.push({role:t.role,text:t.text});}return out;}

function respond<T>(r:RunResult<T>|null,map:(v:T)=>unknown=v=>v){
 if(!r)return reply({error:"Invalid request"},400);
 const trace=r.attempts.map(a=>({engine:a.engine,outcome:a.outcome,ms:Math.round(a.ms)}));
 if(!r.ok)return reply({ok:false,local:r.local,trace,latencyMs:Math.round(r.latencyMs)});
 return reply({ok:true,result:map(r.value),engine:r.engine,label:ENGINES[r.engine].label,model:r.model,qualified:r.status==="qualified",latencyMs:Math.round(r.latencyMs),trace});
}

export async function POST(req:NextRequest){
 if(!accountRequestAllowed(req,true))return reply({error:"Unavailable"},404);
 let account;try{account=await getAccount(req.cookies.get(ACCOUNT_COOKIE)?.value);}catch{return reply({error:"Account storage unavailable"},503);}
 if(!account)return reply({error:"Sign in required"},401);
 const body=await readJson(req,1_000_000) as Record<string,unknown>|undefined;
 if(!body||typeof body.action!=="string")return reply({error:"Invalid request"},400);
 if(!allow(account.id))return reply({error:"Too many requests. Wait a minute and try again."},429);
 const consent=parseConsent(body.consent),ai=aiService();
 try{
  switch(body.action){
   case "converse":{const h=history(body.history);if(!lang(body.target)||!lang(body.instruction)||!validLevel(body.level)||!str(body.topic,80)||!h||!str(body.text,300))break;
    return respond(await ai.conversation({target:body.target,instruction:body.instruction,level:body.level,topic:body.topic,history:h,text:body.text},consent));}
   case "grammar":{if(!lang(body.target)||!lang(body.instruction)||!validLevel(body.level)||!str(body.text,300)||!str(body.context,400))break;
    return respond(await ai.grammar({target:body.target,instruction:body.instruction,level:body.level,text:body.text,context:body.context},consent));}
   case "understand":{const ctx=Array.isArray(body.context)&&body.context.length<=6&&body.context.every(c=>str(c,400))?body.context as string[]:null;if(!lang(body.target)||!lang(body.instruction)||!validLevel(body.level)||!str(body.line,400)||!ctx)break;
    return respond(await ai.understanding({target:body.target,instruction:body.instruction,level:body.level,line:body.line,context:ctx},consent));}
   case "tutor":{const h=Array.isArray(body.history)&&body.history.length<=4&&body.history.every(x=>str(x,500))?body.history as string[]:null;if(!str(body.pair,5)||!str(body.level,6)||!str(body.lesson,60)||!str(body.question,500)||!h)break;
    return respond(await ai.tutor({pair:body.pair,level:body.level,lesson:body.lesson,question:body.question,history:h},consent),v=>v.map(s=>s.id));}
   case "transcribe":{const wav=fromBase64(body.audio as string);if(!lang(body.language)||!wav)break;
    return respond(await ai.transcribe({wav,language:body.language},consent));}
   case "speak":{if(!lang(body.language)||!str(body.text,400)||typeof body.curriculum!=="boolean")break;
    return respond(await ai.synthesize({text:body.text,language:body.language,curriculum:body.curriculum},consent),v=>({audio:toBase64(v.wav),mime:"audio/wav",cached:v.cached}));}
   case "pronounce":{const wav=fromBase64(body.audio as string);if(!lang(body.target)||!lang(body.instruction)||!str(body.phrase,200)||!wav)break;
    return respond(await ai.pronunciation({wav,target:body.target,instruction:body.instruction,phrase:body.phrase},consent));}
  }
  return reply({error:"Invalid request"},400);
 }catch{
  // Never echo provider errors or learner content; the audit trail records the engine-level outcome.
  return reply({error:"AI service unavailable"},503);
 }
}
