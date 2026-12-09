// Render only server-authored draft HTML supplied by the authenticated API.
// No database credentials, learner records, URLs or user HTML are accepted.
import {chromium} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
const maximum=512*1024;
let size=0;const chunks=[];
for await(const chunk of process.stdin){size+=chunk.length;if(size>maximum)throw Error("Draft source exceeds limit");chunks.push(chunk);}
const html=Buffer.concat(chunks).toString("utf8");
if(!html.startsWith("<!doctype html>")||!html.includes("</head>"))throw Error("Invalid draft source");
const families=[["Noto Sans","noto-sans.ttf"],["Noto Sans Arabic","noto-arabic.ttf"],["Noto Sans Devanagari","noto-devanagari.ttf"]];
let styles="";
for(const [family,file] of families){const data=await readFile(new URL("../apps/web/public/fonts/"+file,import.meta.url));styles+='@font-face{font-family:"'+family+'";font-weight:100 900;src:url(data:font/ttf;base64,'+data.toString("base64")+') format("truetype")}';}
const browser=await chromium.launch({timeout:10000});
try{
 const context=await browser.newContext({javaScriptEnabled:false,serviceWorkers:"block"});
 try{
  await context.route("**/*",route=>route.abort());
  const page=await context.newPage();
  await page.setContent(html.replace("</head>","<style>"+styles+"</style></head>"),{timeout:10000,waitUntil:"load"});
  await page.evaluate(()=>document.fonts.ready);
  const bytes=await page.pdf({format:"A4",printBackground:true,tagged:true,outline:true,preferCSSPageSize:true});
  if(bytes.length>4*1024*1024||bytes.subarray(0,5).toString()!=="%PDF-")throw Error("Invalid draft PDF");
  await new Promise((resolve,reject)=>process.stdout.write(bytes,e=>e?reject(e):resolve()));
 }finally{await context.close();}
}finally{await browser.close();}
