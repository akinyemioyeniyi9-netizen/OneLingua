import {chromium} from "@playwright/test";
import {execFileSync} from "node:child_process";
import {createServer} from "node:http";
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync,statSync,rmSync} from "node:fs";
import {join,resolve,extname,sep} from "node:path";
import {tmpdir} from "node:os";
import {createHash} from "node:crypto";
const root=mkdtempSync(join(tmpdir(),"ol-b1-research-"));
const report={scope:"isolated CI research; no product activation",renderer:{status:"NOT TESTED"},speech:{status:"NOT TESTED"},packages:[],model:[]};
let browser,server;
const sha=p=>createHash("sha256").update(readFileSync(p)).digest("hex");
function pack(name,version,dir,licence){
 const dest=join(root,dir);mkdirSync(dest,{recursive:true});
 const raw=execFileSync("npm",["pack",name+"@"+version,"--ignore-scripts","--json","--pack-destination",dest],{encoding:"utf8",timeout:90000});
 const [item]=JSON.parse(raw);
 const tar=join(dest,item.filename);
 const integrity="sha512-"+createHash("sha512").update(readFileSync(tar)).digest("base64");
 if(item.integrity!==integrity)throw Error("npm integrity mismatch");
 execFileSync("tar",["-xzf",tar,"-C",dest],{timeout:30000});
 const pkg=JSON.parse(readFileSync(join(dest,"package/package.json"),"utf8"));
 if(pkg.name!==name||pkg.version!==version||pkg.license!==licence)throw Error("package identity or licence mismatch: "+name+" "+pkg.license);
 report.packages.push({name,version,licence,integrity,bytes:statSync(tar).size});
}
const revision="2652e278597dfbdcae0e1fb71608abc7b39a991b";
const model="Xenova/whisper-tiny.en";
async function download(file,required=true){
 const out=join(root,"models",model,file);mkdirSync(resolve(out,".."),{recursive:true});
 try{
  execFileSync("curl",["--fail","--silent","--show-error","--location","--proto","=https","--max-time","80","--max-filesize","55000000","--retry","1","--output",out,"https://huggingface.co/"+model+"/resolve/"+revision+"/"+file],{timeout:170000,stdio:"pipe"});
  if(!statSync(out).size)throw Error("empty model file");
  report.model.push({file,bytes:statSync(out).size,sha256:sha(out)});
 }catch(e){if(required)throw Error("Pinned model download failed: "+file+"; "+String(e.message).slice(0,300));}
}
const mime={".js":"text/javascript",".mjs":"text/javascript",".wasm":"application/wasm",".json":"application/json",".onnx":"application/octet-stream",".wav":"audio/wav",".html":"text/html"};
try{
 writeFileSync(join(root,"index.html"),"<!doctype html><html lang='en'><title>Restricted research</title><canvas id='scene' width='640' height='360'></canvas></html>");
 server=createServer((req,res)=>{
  const path=resolve(root,"."+decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname));
  if(!path.startsWith(root+sep)||!existsSync(path)||!statSync(path).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{"Content-Type":mime[extname(path)]??"application/octet-stream","Cache-Control":"no-store"});res.end(readFileSync(path));
 });
 await new Promise((ok,fail)=>{server.once("error",fail);server.listen(0,"127.0.0.1",ok);});
 const origin="http://127.0.0.1:"+server.address().port;
 browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 const page=await browser.newPage({viewport:{width:800,height:480}});
 let blocked=0;
 await page.route("**/*",r=>r.request().url().startsWith(origin+"/")?r.continue():(blocked++,r.abort()));
 await page.goto(origin+"/index.html");
 try{
  pack("babylonjs","9.38.1","babylon","Apache-2.0");
  await page.addScriptTag({url:origin+"/babylon/package/babylon.js"});
  const result=await page.evaluate(async()=>{
   const B=window.BABYLON,canvas=document.querySelector("canvas");
   const engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true,disableWebGL2Support:false});
   const scene=new B.Scene(engine);scene.clearColor=new B.Color4(.02,.02,.02,1);
   const camera=new B.ArcRotateCamera("camera",Math.PI/3,Math.PI/3,9,new B.Vector3(0,0,0),scene);
   new B.HemisphericLight("light",new B.Vector3(0,1,0),scene);
   const mat=new B.StandardMaterial("material",scene);mat.diffuseColor=new B.Color3(.2,.6,.9);
   const meshes=Array.from({length:16},(_,i)=>{const m=B.MeshBuilder.CreateBox("box"+i,{size:.55},scene);m.position.set((i%4-1.5)*1.25,0,(Math.floor(i/4)-1.5)*1.25);m.material=mat;return m;});
   await scene.whenReadyAsync();
   for(let i=0;i<10;i++)scene.render();
   const gl=engine._gl;const before=new Uint8Array(640*360*4);gl.readPixels(0,0,640,360,gl.RGBA,gl.UNSIGNED_BYTE,before);
   const start=performance.now();
   for(let i=0;i<120;i++){meshes.forEach((m,j)=>m.rotation.y=i*.03+j*.1);scene.render();}
   gl.finish();
   const elapsedMs=performance.now()-start;
   const pixels=new Uint8Array(640*360*4);gl.readPixels(0,0,640,360,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   let colored=0,changed=0;for(let i=0;i<pixels.length;i+=4){if(pixels[i+2]>pixels[i]+15&&pixels[i+2]>pixels[i+1]+5)colored++;if(Math.abs(pixels[i]-before[i])+Math.abs(pixels[i+1]-before[i+1])+Math.abs(pixels[i+2]-before[i+2])>24)changed++;}
   const info={version:B.Engine.Version,webGL:engine.webGLVersion,meshes:scene.meshes.length,frames:120,elapsedMs,framesPerSecond:120000/elapsedMs,coloredPixels:colored,changedPixels:changed,renderer:gl.getParameter(gl.RENDERER),resolution:[640,360]};
   scene.dispose();engine.dispose();return info;
  });
  if(result.version!=="9.38.1"||result.meshes!==16||result.coloredPixels<50||result.coloredPixels>640*360*.9||result.changedPixels<50||!(result.elapsedMs>0))throw Error("renderer verification failed "+JSON.stringify(result));
  report.renderer={status:"PASS",...result,limit:"headless software-rendered benchmark only; not target-device FPS"};
 }catch(e){report.renderer={status:"FAIL",reason:String(e.message).slice(0,1200)};}
 try{
  pack("@huggingface/transformers","3.7.2","transformers","Apache-2.0");
  const base=join(root,"transformers/package/dist");
  if(!existsSync(join(base,"transformers.web.min.js")))throw Error("expected browser bundle unavailable");
  // Keep all inputs synthetic and block external requests inside the browser.
  await download("README.md");
  const card=readFileSync(join(root,"models",model,"README.md"),"utf8");
  if(!/license:\s*apache-2\.0/i.test(card))throw Error("pinned model card licence not verified");
  for(const f of ["config.json","generation_config.json","preprocessor_config.json","tokenizer.json","tokenizer_config.json","onnx/encoder_model_quantized.onnx","onnx/decoder_model_merged_quantized.onnx"])await download(f,f!=="generation_config.json");
  // Generate an original synthetic utterance using the runner's eSpeak engine.
  execFileSync("espeak-ng",["-v","en","-s","125","-w",join(root,"sample.wav"),"Hello world. I would like a cup of coffee."],{timeout:15000});
  const result=await page.evaluate(async({model})=>{
   const {pipeline,env}=await import("/transformers/package/dist/transformers.web.min.js");
   env.allowLocalModels=true;env.allowRemoteModels=false;env.localModelPath="/models/";
   env.useBrowserCache=false;env.backends.onnx.wasm.numThreads=1;env.backends.onnx.wasm.wasmPaths="/transformers/package/dist/";
   const audio=new AudioContext({sampleRate:16000});
   const decoded=await audio.decodeAudioData(await (await fetch("/sample.wav")).arrayBuffer());
   const data=decoded.getChannelData(0).slice();await audio.close();
   const t0=performance.now();
   const transcribe=await pipeline("automatic-speech-recognition",model,{device:"wasm",dtype:"q8"});
   const initMs=performance.now()-t0,t1=performance.now();
   const output=await transcribe(data,{max_new_tokens:32});
   const inferenceMs=performance.now()-t1;
   await transcribe.dispose();
   return {text:output.text,initMs,inferenceMs,sampleSeconds:data.length/16000};
  },{model});
  if(typeof result.text!=="string"||!result.text.trim()||!Number.isFinite(result.inferenceMs))throw Error("no valid ASR output");
  const normalized=result.text.toLowerCase().replace(/[^a-z ]/g,"");
  report.speech={status:"PASS",...result,expected:"hello world i would like a cup of coffee",containsCoffee:normalized.includes("coffee"),model,revision,licence:"Apache-2.0",limit:"English-only feasibility candidate; one synthetic sample, no multilingual accuracy, pronunciation, or deployment approval"};
 }catch(e){report.speech={status:"NOT VALIDATED",reason:String(e.message).slice(0,1200),model,revision};}
 report.blockedExternalBrowserRequests=blocked;
}finally{
 if(browser)await browser.close();
 if(server)await new Promise(ok=>server.close(ok));
 rmSync(root,{recursive:true,force:true});
 mkdirSync("b1-evidence",{recursive:true});writeFileSync("b1-evidence/b1-candidate-benchmarks.json",JSON.stringify(report,null,2)+"\n");
 console.log("B1_CANDIDATE_BENCHMARKS "+JSON.stringify(report));
}
if(report.renderer.status!=="PASS")process.exitCode=1;
// ASR may be blocked by public download/runtime availability; report explicitly, never fabricate a pass.
// No release capability is enabled by any result; B1 scope disposition retains unresolved research.

// B4 runs through the existing CI entry point, retaining the B1 renderer and ASR checks.
try { execFileSync(process.execPath, ["--experimental-strip-types","scripts/benchmark-b4-minilm.mjs"], {stdio:"inherit",timeout:900000}); } catch(error) { console.error("B4_MINILM_VALIDATION_FAILED",String(error.message)); process.exitCode=1; }
