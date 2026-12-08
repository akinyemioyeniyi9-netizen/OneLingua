import {NextRequest,NextResponse} from "next/server";
import {COOKIE,readSession,requestAllowed} from "../../../../lib/fixture-session";
import {parseAttempt} from "../../../../../../packages/domain/src/index.ts";
import {listAttempts,saveAttempt} from "../../../../lib/database";
export const runtime="nodejs";
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{"Cache-Control":"no-store"}});
function identity(req:NextRequest){return readSession(req.cookies.get(COOKIE)?.value,process.env.FIXTURE_SECRET??"");}
export async function GET(req:NextRequest){
 if(!requestAllowed(req,false))return json({error:"fixture unavailable"},404);
 const learner=identity(req);if(!learner)return json({error:"session required"},401);
 try{return json({learner,attempts:await listAttempts(learner)});}catch{return json({error:"fixture storage unavailable"},503);}
}
export async function POST(req:NextRequest){
 if(!requestAllowed(req,true))return json({error:"fixture unavailable"},404);
 const learner=identity(req);if(!learner)return json({error:"session required"},401);
 let input;try{const text=await req.text();if(text.length>512)return json({error:"invalid input"},400);input=parseAttempt(JSON.parse(text));}catch{return json({error:"invalid input"},400);}
 if(!input)return json({error:"invalid input"},400);
 try{const result=await saveAttempt(learner,input);return json({result},result==="conflict"?409:result==="saved"?201:200);}catch{return json({error:"fixture storage unavailable"},503);}
}
