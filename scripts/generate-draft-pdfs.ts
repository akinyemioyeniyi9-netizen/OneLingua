// Restricted local/build-time generator; no public deployment or network service.
import {chromium} from "@playwright/test";
import {mkdir,writeFile,readFile,rename} from "node:fs/promises";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import {draftPdfSpec,draftPdfHtml,DRAFT_PDF_TYPES} from "../packages/domain/src/pdf-resources.ts";
import {parsePair} from "../packages/domain/src/learning.ts";
import {embedPdfAssets} from "./pdf-render-assets.mjs";
const args=process.argv.slice(2),at=(key:string)=>args[args.indexOf(key)+1];
if(!args.includes("--out")||!args.includes("--pair")||!args.includes("--level"))throw Error("Use --out DIRECTORY --pair en-fr --level Pre-A1|A1|A2|B1|B2|C1|C2");
const out=resolve(at("--out")),parts=at("--pair").split("-"),level=at("--level");
if(parts.length!==2||!parsePair(parts[0],parts[1])||!["Pre-A1","A1","A2","B1","B2","C1","C2"].includes(level))throw Error("Invalid pair/level");
const hash=(v:string|Buffer)=>createHash("sha256").update(v).digest("hex");
await mkdir(out,{recursive:true});
const manifestPath=resolve(out,"manifest.json");let manifest:Record<string,{file:string;hash:string;sourceHash:string}>={};
try{manifest=JSON.parse(await readFile(manifestPath,"utf8"));}catch(e){if((e as NodeJS.ErrnoException).code!=="ENOENT")throw e;}

const browser=await chromium.launch();
try{
 for(const type of DRAFT_PDF_TYPES){
  const spec=draftPdfSpec(parts[0],parts[1],level,type);if(!spec)continue;const html=draftPdfHtml(spec),page=await browser.newPage();
  try{await page.route("**/*",route=>route.abort());await page.setContent(await embedPdfAssets(html));await page.evaluate(async()=>{await document.fonts.ready;for(const img of document.images)await img.decode();});const bytes=await page.pdf({format:"A4",printBackground:true,tagged:true,outline:true,preferCSSPageSize:true});
   if(bytes.length>4*1024*1024||!bytes.subarray(0,5).equals(Buffer.from("%PDF-")))throw Error("Invalid PDF");
   const file=spec.key+".pdf";await writeFile(resolve(out,file),bytes);manifest[spec.key]={file,hash:hash(bytes),sourceHash:hash(html)};console.log(file,bytes.length,manifest[spec.key].hash);
  }finally{await page.close();}
 }
 await writeFile(manifestPath+".tmp",JSON.stringify(manifest,null,2));await rename(manifestPath+".tmp",manifestPath);
}finally{await browser.close();}
