import {NextRequest,NextResponse} from "next/server";
import {readFile,stat} from "node:fs/promises";
import {resolve,isAbsolute} from "node:path";
import {createHash} from "node:crypto";
import {spawn} from "node:child_process";
import {ACCOUNT_COOKIE,accountRequestAllowed,getAccount} from "../../../lib/accounts";
import {sponsorEnabled} from "../../../lib/sponsor-account-policy";
import {draftPdfSpec,draftPdfHtml,DRAFT_PDF_TYPES} from "../../../../../packages/domain/src/pdf-resources";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const hash=(v:string|Buffer)=>createHash("sha256").update(v).digest("hex");
const response=(status:number)=>NextResponse.json({error:status===401?"Sign in required":status===404?"Resource unavailable":status===400?"Invalid resource request":"PDF generation unavailable"},{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",...(status===503?{"Retry-After":"3"}:{})}});
// Only original shared-curriculum documents are cached, never account/session data.
const cache=new Map<string,Buffer>();let cachedBytes=0;
const pending=new Map<string,Promise<Buffer>>();
function remember(key:string,bytes:Buffer){while(cache.size>=4||cachedBytes+bytes.length>8*1024*1024){const first=cache.keys().next().value;if(first===undefined)break;cachedBytes-=cache.get(first)!.length;cache.delete(first);}cache.set(key,bytes);cachedBytes+=bytes.length;}
function busyResponse(){return NextResponse.json({error:"PDF renderer busy"},{status:429,headers:{"Retry-After":"3","Cache-Control":"private, no-store"}});}
let generating=false;
async function renderDraft(html:string):Promise<Buffer>{
 if(generating)throw new Error("PDF renderer busy");
 if(Buffer.byteLength(html)>512*1024)throw new Error("PDF source exceeds limit");
 generating=true;
 try{return await new Promise<Buffer>((resolveBytes,reject)=>{
  const child=spawn(process.execPath,[resolve(process.cwd(),"scripts/render-hosted-draft-pdf.mjs")],{stdio:["pipe","pipe","ignore"],env:{NODE_ENV:"production",...Object.fromEntries(["PATH","HOME","TMPDIR","PLAYWRIGHT_BROWSERS_PATH","LD_LIBRARY_PATH","FONTCONFIG_FILE","FONTCONFIG_PATH","LANG","LC_ALL"].flatMap(k=>process.env[k]===undefined?[]:[[k,process.env[k]]]))}});
  let size=0;const chunks:Buffer[]=[];let failed=false;
  let killTimer:ReturnType<typeof setTimeout>|undefined;
  const timer=setTimeout(()=>{failed=true;child.kill("SIGTERM");killTimer=setTimeout(()=>child.kill("SIGKILL"),1500);},25000);
  child.on("error",e=>{clearTimeout(timer);reject(e);});
  child.stdout.on("data",(chunk:Buffer)=>{size+=chunk.length;if(size>4*1024*1024){failed=true;child.kill("SIGTERM");}else chunks.push(chunk);});
  child.stdin.on("error",()=>{failed=true;});
  child.on("close",code=>{clearTimeout(timer);if(killTimer)clearTimeout(killTimer);const bytes=Buffer.concat(chunks);if(failed||code!==0||bytes.subarray(0,5).toString()!=="%PDF-")reject(new Error("Draft PDF unavailable"));else resolveBytes(bytes);});
  child.stdin.end(html);
 });}finally{generating=false;}
}
function pdfResponse(bytes:Buffer,file:string){return new NextResponse(new Uint8Array(bytes),{headers:{"Content-Type":"application/pdf","Content-Disposition":'attachment; filename="'+file+'"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow"}});}
export async function GET(req:NextRequest){
 if(!accountRequestAllowed(req,false))return response(404);
 const hosted=sponsorEnabled();
 const dir=process.env.ONELINGUA_DRAFT_PDF_DIR;if(!hosted&&(!dir||!isAbsolute(dir)))return response(404);
 try{
  if(!await getAccount(req.cookies.get(ACCOUNT_COOKIE)?.value))return response(401);
  const q=req.nextUrl.searchParams,keys=[...q.keys()].sort().join(",");
  const specFor=(type:string)=>draftPdfSpec(q.get("instruction"),q.get("target"),q.get("level"),type);
  if(hosted&&keys==="format,instruction,level,target,type"&&q.get("format")==="print"){
   const spec=specFor(q.get("type")??"");if(!spec)return response(404);
   const fonts='<style>@font-face{font-family:"Noto Sans";src:url("/fonts/noto-sans.ttf")}@font-face{font-family:"Noto Sans Arabic";src:url("/fonts/noto-arabic.ttf")}@font-face{font-family:"Noto Sans Devanagari";src:url("/fonts/noto-devanagari.ttf")}</style>';
   return new NextResponse(draftPdfHtml(spec).replace("</head>",fonts+"</head>"),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
  }
  if(keys!=="instruction,level,target,type")return response(400);
  let manifest:Record<string,{file:string;hash:string;sourceHash:string}>={};
  if(dir&&isAbsolute(dir)){try{const manifestPath=resolve(dir,"manifest.json");if((await stat(manifestPath)).size>1024*1024)return response(503);manifest=JSON.parse(await readFile(manifestPath,"utf8"));}catch(e){if(!hosted)return response(503);}}
  const printable=hosted?DRAFT_PDF_TYPES.filter(t=>!!specFor(t)):[];
  const find=(type:string)=>{
   const spec=draftPdfSpec(q.get("instruction"),q.get("target"),q.get("level"),type);if(!spec)return null;
   const row=manifest[spec.key];if(!row||row.file!==spec.key+".pdf"||row.sourceHash!==hash(draftPdfHtml(spec))||!/^[a-f0-9]{64}$/.test(row.hash))return null;
   return {spec,row};
  };
  if(q.get("type")==="list")return NextResponse.json({types:hosted?printable:DRAFT_PDF_TYPES.filter(t=>!!find(t)),available:DRAFT_PDF_TYPES.filter(t=>!!specFor(t)),...(hosted?{printable}: {})},{headers:{"Cache-Control":"no-store"}});
  const item=find(q.get("type")??"");
  if(!item&&hosted){
   const spec=specFor(q.get("type")??"");if(!spec)return response(404);
   const html=draftPdfHtml(spec),key=hash(html),hit=cache.get(key);if(hit)return pdfResponse(hit,spec.key+".pdf");
   const existing=pending.get(key);if(existing)return pdfResponse(await existing,spec.key+".pdf");
   if(generating)return busyResponse();
   const task=renderDraft(html).then(bytes=>{remember(key,bytes);return bytes;}).finally(()=>pending.delete(key));pending.set(key,task);
   return pdfResponse(await task,spec.key+".pdf");
  }
  if(!item||!dir||!isAbsolute(dir))return response(404);
  const file=resolve(dir,item.row.file),info=await stat(file);if(!info.isFile()||info.size>4*1024*1024)return response(503);
  const bytes=await readFile(file);if(bytes.length>4*1024*1024||hash(bytes)!==item.row.hash||bytes.subarray(0,5).toString()!=="%PDF-")return response(503);
  return pdfResponse(bytes,item.row.file);
 }catch{console.warn("DRAFT_PDF_UNAVAILABLE: resource generation or storage failed");return response(503);}
}
