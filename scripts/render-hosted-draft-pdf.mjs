// Render only server-authored draft HTML supplied by the authenticated API.
// No database credentials, learner records, URLs or user HTML are accepted.
import {chromium} from "@playwright/test";
import {embedPdfAssets} from "./pdf-render-assets.mjs";
const maximum=512*1024;
let size=0;const chunks=[];
for await(const chunk of process.stdin){size+=chunk.length;if(size>maximum)throw Error("Draft source exceeds limit");chunks.push(chunk);}
const html=Buffer.concat(chunks).toString("utf8");
if(!html.startsWith("<!doctype html>")||!html.includes("</head>"))throw Error("Invalid draft source");
const source=await embedPdfAssets(html);
const browser=await chromium.launch({timeout:10000});
try{
 const context=await browser.newContext({javaScriptEnabled:false,serviceWorkers:"block"});
 try{
  await context.route("**/*",route=>route.abort());
  const page=await context.newPage();
  await page.setContent(source,{timeout:10000,waitUntil:"load"});
  await page.evaluate(async()=>{await document.fonts.ready;for(const img of document.images){await img.decode();if(!img.naturalWidth)throw Error("Missing PDF artwork");}});
  const bytes=await page.pdf({format:"A4",printBackground:true,tagged:true,outline:true,preferCSSPageSize:true});
  if(bytes.length>4*1024*1024||bytes.subarray(0,5).toString()!=="%PDF-")throw Error("Invalid draft PDF");
  await new Promise((resolve,reject)=>process.stdout.write(bytes,e=>e?reject(e):resolve()));
 }finally{await context.close();}
}finally{await browser.close();}
