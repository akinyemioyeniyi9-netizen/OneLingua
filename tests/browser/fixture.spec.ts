import {test,expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("fixture session, locale override, persistent attempt and account isolation",async({page})=>{
 await page.goto("/engineering/fixture");await expect(page.getByRole("heading",{name:"OneLingua"})).toBeVisible();
 await page.getByRole("combobox").selectOption("fr");await expect(page.locator("html")).toHaveAttribute("lang","fr");
 await page.reload();await expect(page.getByRole("combobox")).toHaveValue("fr");
 await page.getByRole("combobox").selectOption("en");
 await page.getByRole("button",{name:"Alpha",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Saved attempts"})).toBeVisible();
 const before=await page.locator("li").count();
 await page.getByRole("radio",{name:"TOKEN-B"}).check();
 await page.getByRole("button",{name:"Record attempt"}).click();await expect(page.getByText("Attempt saved.")).toBeVisible();
 await expect(page.locator("li")).toHaveCount(before+1);
 await page.reload();await expect(page.locator("li")).toHaveCount(before+1);
 await page.getByRole("button",{name:"End fixture session"}).click();await page.getByRole("button",{name:"Beta",exact:true}).click();
 await expect(page.getByText("No saved attempts.")).toBeVisible();
 await page.getByRole("button",{name:"Test local storage and GPU"}).click();await expect(page.getByText(/IndexedDB round-trip passed/)).toBeVisible();
 const results=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();expect(results.violations).toEqual([]);
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.screenshot({path:"test-results/b1-mobile.png",fullPage:true});
});
test("mutation without local origin is refused",async({request})=>{
 const response=await request.post("/api/fixture/session",{data:{learner:"alpha"},headers:{Origin:"https://foreign.example"}});
 expect(response.status()).toBe(404);
});

test("network interruption preserves retry identifier and never claims unsaved completion",async({page})=>{
 await page.goto("/engineering/fixture");
 await page.getByRole("combobox").selectOption("en");
 await page.getByRole("button",{name:"Alpha",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Saved attempts"})).toBeVisible();
 const before=await page.locator("li").count();
 let firstId="";
 await page.route("**/api/fixture/attempts",async route=>{
   if(route.request().method()==="POST"){firstId=route.request().postDataJSON().id;await route.abort("internetdisconnected");}
   else await route.continue();
 });
 await page.getByRole("radio",{name:"TOKEN-C"}).check();
 await page.getByRole("button",{name:"Record attempt"}).click();
 await expect(page.getByText(/Attempt not confirmed/)).toBeVisible();
 expect(firstId).toMatch(/^[a-f0-9-]{36}$/);
 await expect(page.locator("li")).toHaveCount(before);
 await page.unroute("**/api/fixture/attempts");
 const response=page.waitForResponse(r=>r.url().endsWith("/api/fixture/attempts")&&r.request().method()==="POST");
 await page.getByRole("button",{name:"Record attempt"}).click();
 const saved=await response;expect(saved.status()).toBe(201);expect(saved.request().postDataJSON().id).toBe(firstId);
 await expect(page.locator("li")).toHaveCount(before+1);
 await expect(page.getByText("Attempt saved.")).toBeVisible();
});
test("restricted browser research: actual local numeric, audio and rendering probes",async({page})=>{
 await page.goto("/engineering/fixture");
 const result=await page.evaluate(async()=>{
   const wasm=new Uint8Array([0,97,115,109,1,0,0,0,1,7,1,96,2,127,127,1,127,3,2,1,0,7,7,1,3,97,100,100,0,0,10,9,1,7,0,32,0,32,1,106,11]);
   const {instance}=await WebAssembly.instantiate(wasm);
   const add=instance.exports.add as (a:number,b:number)=>number;
   let total=0;const start=performance.now();
   for(let i=0;i<100000;i++)total=add(total,1);
   const wasmMs=performance.now()-start;
   const audio=new OfflineAudioContext(1,16000,16000);
   const oscillator=audio.createOscillator();oscillator.frequency.value=440;oscillator.connect(audio.destination);oscillator.start();
   const audioStart=performance.now();const buffer=await audio.startRendering();const audioMs=performance.now()-audioStart;
   const samples=buffer.getChannelData(0);let peak=0;for(const v of samples)peak=Math.max(peak,Math.abs(v));
   const canvas=document.createElement("canvas");canvas.width=256;canvas.height=256;
   const gl=canvas.getContext("webgl2");let gpu:null|{ms:number;pixel:number[]} =null;
   if(gl){
     const t=performance.now();for(let i=0;i<30;i++){gl.clearColor(1,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);}gl.finish();
     const pixel=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     gpu={ms:performance.now()-t,pixel:Array.from(pixel)};
     gl.getExtension("WEBGL_lose_context")?.loseContext();
   }
   return {wasm:{iterations:100000,total,ms:wasmMs},audio:{sampleRate:buffer.sampleRate,frames:buffer.length,peak,ms:audioMs},graphics:gpu,webGPUAvailable:"gpu" in navigator,speechRecognitionAPI:"SpeechRecognition" in window||"webkitSpeechRecognition" in window,userAgent:navigator.userAgent,limitations:"Synthetic browser primitives only; no language model, ASR, Babylon renderer or physical-device performance validated."};
 });
 expect(result.wasm.total).toBe(100000);
 expect(result.audio.frames).toBe(16000);
 expect(result.audio.peak).toBeGreaterThan(.5);
 if(result.graphics)expect(result.graphics.pixel).toEqual([255,0,0,255]);
 const fs=await import("node:fs/promises");await fs.mkdir("test-results",{recursive:true});await fs.writeFile("test-results/b1-research.json",JSON.stringify(result,null,2)+"\n");
 console.log("B1_RESEARCH "+JSON.stringify(result));
});
