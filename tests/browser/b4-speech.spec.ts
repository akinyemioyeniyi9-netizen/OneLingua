import {test,expect} from "@playwright/test";import AxeBuilder from "@axe-core/playwright";
import {writeFileSync,mkdirSync} from "node:fs";import {join} from "node:path";import {tmpdir} from "node:os";
import {synthVowel,encodeWav} from "../../packages/domain/src/b4-speech-analysis.ts";

// Genuine browser audio path: Chromium's fake capture device plays a deterministic source-filter
// vowel recording (rising 140→220 Hz, /a/ formants) into getUserMedia. The page records it through
// Web Audio, resamples it and runs the real prosody/formant analysis. No model is loaded and no
// external request is permitted. This is a synthetic signal, not human speech.
const dir=join(tmpdir(),"onelingua-b4");mkdirSync(dir,{recursive:true});
const wav=join(dir,"fake-mic.wav");
{const sr=16000,gap=new Float32Array(sr*0.25),v=synthVowel({sampleRate:sr,seconds:1.2,f0Start:140,f0End:220,formants:[750,1300,2600,3400]});
 const x=new Float32Array(gap.length*2+v.length);x.set(gap,0);x.set(v,gap.length);writeFileSync(wav,encodeWav(x,sr));}
test.use({permissions:["microphone"],launchOptions:{args:["--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream","--use-file-for-fake-audio-capture="+wav]}});

test("B4 speech research: consent-gated, on-device prosody and articulation analysis with grammar feedback",async({page,baseURL})=>{
 test.setTimeout(120000);
 let external=0;const workers:string[]=[];
 await page.route("**/*",r=>r.request().url().startsWith(baseURL!)?r.continue():(external++,r.abort()));
 page.on("worker",w=>workers.push(w.url()));
 await page.emulateMedia({reducedMotion:"reduce",colorScheme:"dark"});await page.setViewportSize({width:1440,height:1000});
 await page.goto("/engineering/b4-speech?instruction=en&target=fr");
 await expect(page.getByRole("heading",{name:"Pronunciation, prosody and articulation research"})).toBeVisible();
 await expect(page.getByRole("heading",{name:"Open conversation research"})).toBeVisible();
 // Models stay unloaded and controls stay disabled until explicit consent.
 await expect(page.getByRole("button",{name:"Send"})).toBeDisabled();await expect(page.getByRole("button",{name:"Speak instead"})).toBeDisabled();
 const axe=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa","wcag22aa"]).analyze();
 expect(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);

 // Contextual grammar feedback in the guided conversation (rule + curriculum reference, French target).
 const guided=page.locator("article",{has:page.getByRole("heading",{name:"Guided conversation research"})});
 await guided.getByLabel("Your reply").fill("je ai bonjour");await guided.getByRole("button",{name:"Check example reply"}).click();
 await expect(guided.getByRole("status")).toContainText("j'ai");await expect(guided.getByRole("status")).toContainText("elide");

 const studio=page.locator("article.b4-speech");
 await studio.getByRole("button",{name:"Allow microphone for this session"}).click();
 await expect(studio.getByRole("status")).toContainText("Microphone ready");
 for(const which of ["Record my attempt","Record a reference speaker"]){
  await studio.getByRole("button",{name:which}).click();await page.waitForTimeout(2600);await studio.getByRole("button",{name:"Stop recording"}).click();
  await expect(studio.getByRole("status")).toContainText("analysed on this device");
 }
 const prosody=studio.getByRole("region",{name:"Prosody analysis"});
 const median=Number((await prosody.textContent())!.match(/Median pitch: (\d+) Hz/)![1]);
 expect(median).toBeGreaterThan(130);expect(median).toBeLessThan(235);
 await expect(prosody).toContainText("Compared with the reference");await expect(prosody).toContainText("Contour shape correlation");
 const art=studio.getByRole("region",{name:"Articulation visualisation"});
 await expect(art).toContainText("Median vowel position");
 const f1=Number((await art.textContent())!.match(/F1 (\d+) Hz/)![1]),f2=Number((await art.textContent())!.match(/F2 (\d+) Hz/)![1]);
 expect(f1).toBeGreaterThan(550);expect(f1).toBeLessThan(950);expect(f2).toBeGreaterThan(1050);expect(f2).toBeLessThan(1600);
 await expect(art).toContainText("[a]");
 const painted=await page.evaluate(()=>[...document.querySelectorAll<HTMLCanvasElement>(".b4-chart")].map(c=>{const d=c.getContext("2d")!.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n;}));
 expect(painted.length).toBe(3);expect(painted.every(n=>n>50)).toBeTruthy();
 await expect(studio.getByRole("button",{name:"Check with on-device recognition"})).toBeDisabled();
 for(const [size,w,h] of [["desktop",1440,1000],["mobile",390,844]] as const){await page.setViewportSize({width:w,height:h});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:"test-results/b4-speak-"+size+".png",fullPage:true});}
 const axe2=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa","wcag22aa"]).analyze();
 expect(axe2.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
 await studio.getByRole("button",{name:"Delete recordings and analyses"}).click();
 await expect(studio.getByRole("status")).toContainText("deleted");await expect(prosody).toHaveCount(0);
 // No model worker was started and nothing left the device.
 expect(workers.filter(u=>u.includes("/b4/"))).toEqual([]);expect(external).toBe(0);
});

test("B4 speech research states per-language limits instead of substituting support",async({page,baseURL})=>{
 let external=0;await page.route("**/*",r=>r.request().url().startsWith(baseURL!)?r.continue():(external++,r.abort()));
 await page.goto("/engineering/b4-speech?instruction=en&target=ig");
 const studio=page.locator("article.b4-speech");await expect(studio).toBeVisible();
 await studio.getByText("Known limitations for Igbo").click();await expect(studio).toContainText("Igbo is not among Whisper's trained languages");
 await expect(page.locator("article.b4-conversation")).toContainText("Voice input is unavailable for Igbo");
 await studio.getByRole("button",{name:"Allow microphone for this session"}).click();
 await studio.getByRole("button",{name:"Record my attempt"}).click();await page.waitForTimeout(2000);await studio.getByRole("button",{name:"Stop recording"}).click();
 await expect(studio.getByRole("region",{name:"Pronunciation recognition"})).toContainText("Speech recognition is unavailable for Igbo");
 await expect(studio.getByRole("region",{name:"Prosody analysis"})).toContainText("Median pitch");
 await page.goto("/engineering/b4-speech?instruction=en&target=ja");await expect(page.locator("article.b4-speech .b4-phrase")).toHaveText("こんにちは");
 await page.goto("/engineering/b4-speech?instruction=fr&target=fr");await expect(page.getByText("Unsupported language pair.")).toBeVisible();
 expect(external).toBe(0);
});
