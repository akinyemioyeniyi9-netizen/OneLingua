import {NextRequest,NextResponse} from "next/server";
import {ACCOUNT_COOKIE,accountRequestAllowed,getDraftCourse,changeDraftCourse} from "../../../lib/accounts";
export const runtime="nodejs";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(req:NextRequest){
 if(!accountRequestAllowed(req,false))return reply({error:"Unavailable"},404);
 try{const state=await getDraftCourse(req.cookies.get(ACCOUNT_COOKIE)?.value,req.headers.get("x-learning-account"));return state?reply(state):reply({error:"Sign in to matching local account"},401);}catch{return reply({error:"Storage unavailable"},503);}
}
export async function POST(req:NextRequest){
 if(!accountRequestAllowed(req,true))return reply({error:"Unavailable"},404);
 if(req.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({error:"Invalid content type"},400);
 const reader=req.body?.getReader();if(!reader)return reply({error:"Invalid request"},400);
 try{
 let total=0,raw="";const decoder=new TextDecoder("utf-8",{fatal:true});
 for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>2048){await reader.cancel().catch(()=>{});return reply({error:"Too large"},413);}raw+=decoder.decode(value,{stream:true});}
 const result=await changeDraftCourse(req.cookies.get(ACCOUNT_COOKIE)?.value,req.headers.get("x-learning-account"),JSON.parse(raw+decoder.decode()));
 return reply(result,{enrolled:200,added:201,duplicate:200,invalid:400,unauthorized:401,"not-enrolled":409,conflict:409,quota:429}[result.status]);
 }catch(e){return reply({error:"Request or storage unavailable"},e instanceof SyntaxError||e instanceof TypeError?400:503);}finally{reader.releaseLock();}
}
