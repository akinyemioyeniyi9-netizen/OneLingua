import {NextRequest,NextResponse} from "next/server";
import {COOKIE,fixtureEnabled,requestAllowed,signSession} from "../../../../lib/fixture-session";
import {isLearner} from "../../../../../../packages/domain/src/index.ts";
export const runtime="nodejs";
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(req:NextRequest){
 if(!requestAllowed(req,true))return json({error:"fixture unavailable"},404);
 try{
  const text=await req.text();if(text.length>128)return json({error:"invalid request"},400);
  const body=JSON.parse(text);if(!body||Object.keys(body).join(",")!=="learner"||!isLearner(body.learner))return json({error:"invalid fixture identity"},400);
  const res=json({learner:body.learner});res.cookies.set(COOKIE,signSession(body.learner,process.env.FIXTURE_SECRET!),{httpOnly:true,sameSite:"strict",secure:false,path:"/",maxAge:3600});return res;
 }catch{return json({error:"invalid request"},400);}
}
export async function DELETE(req:NextRequest){
 if(!fixtureEnabled()||!requestAllowed(req,true))return json({error:"fixture unavailable"},404);
 const res=json({ended:true});res.cookies.set(COOKIE,"",{httpOnly:true,sameSite:"strict",path:"/",maxAge:0});return res;
}
