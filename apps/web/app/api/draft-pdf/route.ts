import {NextRequest,NextResponse} from "next/server";
import {readFile,stat} from "node:fs/promises";
import {resolve,isAbsolute} from "node:path";
import {createHash} from "node:crypto";
import {ACCOUNT_COOKIE,accountRequestAllowed,getAccount} from "../../../lib/accounts";
import {draftPdfSpec,draftPdfHtml,DRAFT_PDF_TYPES} from "../../../../../packages/domain/src/pdf-resources";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const hash=(v:string|Buffer)=>createHash("sha256").update(v).digest("hex");
const response=(status:number)=>new NextResponse(null,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(req:NextRequest){
 if(!accountRequestAllowed(req,false))return response(404);
 const dir=process.env.ONELINGUA_DRAFT_PDF_DIR;if(!dir||!isAbsolute(dir))return response(404);
 try{
  if(!await getAccount(req.cookies.get(ACCOUNT_COOKIE)?.value))return response(401);
  const q=req.nextUrl.searchParams,keys=[...q.keys()].sort().join(",");
  if(keys!=="instruction,level,target,type")return response(400);
  const manifestPath=resolve(dir,"manifest.json");if((await stat(manifestPath)).size>1024*1024)return response(503);
  const manifest=JSON.parse(await readFile(manifestPath,"utf8"));
  const find=(type:string)=>{
   const spec=draftPdfSpec(q.get("instruction"),q.get("target"),q.get("level"),type);if(!spec)return null;
   const row=manifest[spec.key];if(!row||row.file!==spec.key+".pdf"||row.sourceHash!==hash(draftPdfHtml(spec))||!/^[a-f0-9]{64}$/.test(row.hash))return null;
   return {spec,row};
  };
  if(q.get("type")==="list")return NextResponse.json({types:DRAFT_PDF_TYPES.filter(t=>!!find(t))},{headers:{"Cache-Control":"no-store"}});
  const item=find(q.get("type")??"");if(!item)return response(404);
  const file=resolve(dir,item.row.file),info=await stat(file);if(!info.isFile()||info.size>4*1024*1024)return response(503);
  const bytes=await readFile(file);if(bytes.length>4*1024*1024||hash(bytes)!==item.row.hash||bytes.subarray(0,5).toString()!=="%PDF-")return response(503);
  return new NextResponse(new Uint8Array(bytes),{headers:{"Content-Type":"application/pdf","Content-Disposition":'attachment; filename="'+item.row.file+'"',"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow"}});
 }catch{return response(503);}
}
