// Render an explicit all-language sample matrix; not exhaustive pair/PDF-UA validation.
import {chromium} from "@playwright/test";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {LANGUAGES} from "../packages/domain/src/learning.ts";
import {draftPdfSpec,draftPdfHtml,DRAFT_PDF_TYPES} from "../packages/domain/src/pdf-resources.ts";
import {embedPdfAssets} from "./pdf-render-assets.mjs";
const dir=await mkdtemp(join(tmpdir(),"ol-pdf-audit-"));
const records:{key:string;sha256:string;pages:number;structureChecked:boolean}[]=[];
const coverage=new Set<string>();
const browser=await chromium.launch();
try {
 const page=await browser.newPage();
 await page.route("**/*",r=>r.abort());
 // Each language appears once as instruction and once as target at every authored level.
 const pairs=LANGUAGES.map((instruction,index)=>({instruction,target:LANGUAGES[(index+1)%LANGUAGES.length]}));
 // Explicitly retain the detailed French foundations resources even if ordering changes.
 if(!pairs.some(p=>p.instruction==="en"&&p.target==="fr"))pairs.push({instruction:"en",target:"fr"});
 if(!pairs.some(p=>p.instruction==="en"&&p.target==="pl"))pairs.push({instruction:"en",target:"pl"});
 for(const pair of pairs)for(const level of ["Pre-A1","A1","A2","B1","B2","C1","C2"] as const)for(const type of DRAFT_PDF_TYPES){
  const spec=draftPdfSpec(pair.instruction,pair.target,level,type);if(!spec)continue;
  // Keep the all-language/level cycle, plus one actual render for every available level/type and all detailed French categories.
  const baselineType=level==="Pre-A1"||level==="A1"?["phrase-guide","workbook","answer-key"]:["reading-collection","foundations-answer-key"];
  const categoryKey=level+":"+type;
  if(!baselineType.includes(type)&&coverage.has(categoryKey)&&!(pair.instruction==="en"&&pair.target==="fr"))continue;
  coverage.add(categoryKey);
  await page.setContent(await embedPdfAssets(draftPdfHtml(spec)));
  await page.evaluate(async()=>{await document.fonts.ready;for(const img of document.images){await img.decode();if(!img.naturalWidth)throw Error("Missing approved artwork");}});
  const semantics=await page.evaluate(()=>({lang:document.documentElement.lang,main:document.querySelectorAll("main").length,h1:document.querySelectorAll("h1").length,sections:document.querySelectorAll("main section").length,heads:document.querySelectorAll("main section h2").length,empty:[...document.querySelectorAll("[lang]")].some(x=>!x.getAttribute("lang")),blank:[...document.querySelectorAll(".response-space")].every(x=>x.getAttribute("aria-hidden")==="true")}));
  if(semantics.lang!=="en"||semantics.main!==1||semantics.h1!==1||semantics.sections!==spec.items.length||semantics.heads!==spec.items.length||semantics.empty||!semantics.blank)throw Error("Source semantic structure "+spec.key);
  const bytes=await page.pdf({format:"A4",printBackground:true,tagged:true,outline:true,preferCSSPageSize:true});
  if(bytes.length>4*1024*1024||!bytes.subarray(0,5).equals(Buffer.from("%PDF-")))throw Error("Invalid PDF "+spec.key);
  const file=join(dir,spec.key+".pdf");await writeFile(file,bytes);
  const info=execFileSync("pdfinfo",[file],{encoding:"utf8"});
  const pages=Number(info.match(/^Pages:\s+(\d+)/m)?.[1]);
  if(!/^Tagged:\s+yes/m.test(info)||!Number.isInteger(pages)||pages<1)throw Error("Invalid PDF tags/pages "+spec.key);
  if(pair.instruction==="en"&&pair.target==="pl"&&level==="Pre-A1"&&["phrase-guide","workbook"].includes(type)&&pages!==1)throw Error("Polish starter pagination regression "+spec.key+" pages="+pages);
  const fonts=execFileSync("pdffonts",[file],{encoding:"utf8"});if(!/SourceSans3/.test(fonts))throw Error("Missing approved PDF font "+spec.key);
  const extracted=execFileSync("pdftotext",[file,"-"],{encoding:"utf8"});
  if(pages>1){const final=execFileSync("pdftotext",["-f",String(pages),"-l",String(pages),file,"-"],{encoding:"utf8"});if(!final.replace(/Supplementary text practice only[\s\S]*?No Council of Europe descriptor text reproduced\./,"").replace(/OneLingua\s*\/\s*Private draft/g,"").replace(/^\s*\d+\s*$/gm,"").trim())throw Error("Disclaimer-only trailing page "+spec.key);}
  if(!extracted.includes("OneLingua")||!extracted.includes("NOT REVIEWED")||extracted.includes("\uFFFD"))throw Error("Extraction failure "+spec.key);
  const bbox=execFileSync("pdftotext",["-bbox",file,"-"],{encoding:"utf8"});
  const pageMatches=[...bbox.matchAll(/<page width="([\d.]+)" height="([\d.]+)">([\s\S]*?)<\/page>/g)];
  if(pageMatches.length!==pages)throw Error("Page geometry unavailable "+spec.key);
  for(const match of pageMatches){
   const width=Number(match[1]),height=Number(match[2]);
   const words=[...match[3].matchAll(/<word xMin="(-?[\d.]+)" yMin="(-?[\d.]+)" xMax="(-?[\d.]+)" yMax="(-?[\d.]+)"/g)];
   if(!words.length)throw Error("Empty rendered page "+spec.key);
   for(const word of words){const [x1,y1,x2,y2]=word.slice(1).map(Number);if(x1< -1||y1< -1||x2>width+1||y2>height+1||x2<x1||y2<y1)throw Error("Text outside physical page "+spec.key);}
  }
  const structure=execFileSync("pdfinfo",["-struct",file],{encoding:"utf8"});
  if(!/\bH1\b/.test(structure)||!/\bH2\b/.test(structure))throw Error("Rendered heading structure missing "+spec.key);
  records.push({key:spec.key,sha256:createHash("sha256").update(bytes).digest("hex"),pages,structureChecked:true});
 }
 for(const language of LANGUAGES)for(const level of ["Pre-A1","A1","A2","B1","B2","C1","C2"]){
  if(!records.some(r=>r.key.startsWith("draft-"+language+"-")&&r.key.includes("-"+level+"-"))||
     !records.some(r=>r.key.split("-")[2]===language&&r.key.includes("-"+level+"-")))throw Error("Missing matrix language/level "+language+" "+level);
 }
 const unavailable:string[]=[];for(const level of ["Pre-A1","A1","A2","B1","B2","C1","C2"])for(const type of DRAFT_PDF_TYPES){if(draftPdfSpec("en","fr",level,type)){if(!coverage.has(level+":"+type))throw Error("Missing rendered category "+level+":"+type);}else unavailable.push(level+":"+type);}
 if(coverage.size!==52||unavailable.length!==25)throw Error("Resource availability matrix mismatch");
 console.log(JSON.stringify({status:"sample-rendered-structural-and-heading-checks",categoryLevelCombinations:coverage.size,unavailableCategoryLevels:unavailable,languages:LANGUAGES.length,pairs:pairs.length,pdfs:records.length,records,limitations:["Not all directed pairs","No visual or assistive-technology sign-off","Not PDF/UA certification","Draft content only"]},null,2));
} finally {await browser.close();await rm(dir,{recursive:true,force:true});}
