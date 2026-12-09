import {NextRequest,NextResponse} from "next/server";
import {ACCOUNT_COOKIE,accountRequestAllowed,curriculumDesk,curriculumChange} from "../../../lib/accounts";
export const runtime="nodejs";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(req:NextRequest){
 if(!accountRequestAllowed(req,false))return reply({error:"Unavailable"},404);
 try{const result=await curriculumDesk(req.cookies.get(ACCOUNT_COOKIE)?.value,req.headers.get("x-learning-account"));return result?reply(result):reply({error:"Curriculum role required"},403);}catch{return reply({error:"Storage unavailable"},503);}
}
export async function POST(req:NextRequest){
 if(!accountRequestAllowed(req,true))return reply({error:"Unavailable"},404);
 if(req.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({error:"Invalid request"},400);
 const reader=req.body?.getReader();if(!reader)return reply({error:"Invalid request"},400);
 try{
  let bytes=0,raw="";const decoder=new TextDecoder("utf-8",{fatal:true});
  for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>4096){await reader.cancel().catch(()=>{});return reply({error:"Too large"},413);}raw+=decoder.decode(value,{stream:true});}
  const result=await curriculumChange(req.cookies.get(ACCOUNT_COOKIE)?.value,req.headers.get("x-learning-account"),JSON.parse(raw+decoder.decode()));
  return reply(result,{ok:200,invalid:400,denied:403,conflict:409,quota:429,unapproved:409}[result.status]);
 }catch(e){return reply({error:"Request or storage unavailable"},e instanceof SyntaxError||e instanceof TypeError?400:503);}finally{reader.releaseLock();}
}
