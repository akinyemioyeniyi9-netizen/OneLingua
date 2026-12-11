// Restricted research worker: on-device speech recognition with Whisper base (multilingual).
// Loaded only after explicit consent. Audio never leaves this worker; only pinned model/runtime
// assets are downloaded. Igbo is not a Whisper language and is rejected before inference.
// B4-DEF-001: the runtime is imported dynamically so a CDN or network failure is reported to the page
// as a staged diagnostic instead of an opaque worker load error.
const RUNTIME_URL="https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2";
let runtime=null;
const staged=(stage,error)=>Object.assign(Error(String(error?.message??error)),{stage});
async function loadRuntime(){
 if(runtime)return runtime;
 try{runtime=await import(RUNTIME_URL);}catch(error){throw staged("runtime","Runtime import failed from "+RUNTIME_URL+": "+String(error?.message??error));}
 runtime.env.allowLocalModels=false;
 runtime.env.useBrowserCache=true;
 runtime.env.backends.onnx.wasm.numThreads=1;
 return runtime;
}
const failure=(error,fallback)=>({kind:"error",stage:error?.stage??fallback,reason:String(error?.message??error).slice(0,300)});
const model="Xenova/whisper-base";
const revision="64da57285918e20ea79ea5c88eed7197933abaa8";
const SUPPORTED=new Set(["en","fr","es","de","pt","it","zh","ja","ko","ar","hi","yo","sw","ha","ru","tr","nl","pl","ro"]);
const MAX_SAMPLES=16000*20;
let asr=null,device=null;
async function initialize(testBackend){
 if(asr)return;
 const {pipeline}=await loadRuntime();
 try{await loadModel(pipeline,testBackend);}catch(error){throw staged("model","Model "+model+"@"+revision.slice(0,7)+" failed to load: "+String(error?.message??error));}
}
async function loadModel(pipeline,testBackend){
 if(testBackend==="webgpu"){if(!self.navigator.gpu)throw Error("WebGPU unavailable");asr=await pipeline("automatic-speech-recognition",model,{device:"webgpu",dtype:"fp32",revision});device="webgpu";return;}
 asr=await pipeline("automatic-speech-recognition",model,{device:"wasm",dtype:"q8",revision});device="wasm";
}
self.onmessage=async({data})=>{
 const start=performance.now();
 try{
  if(data?.kind==="init"){await initialize(data.testBackend);self.postMessage({kind:"ready",device,loadMs:performance.now()-start,model,revision});return;}
  if(data?.kind!=="transcribe"||!asr)throw Error("Invalid request");
  const audio=data.audio;
  if(!(audio instanceof Float32Array)||audio.length<1600||audio.length>MAX_SAMPLES||!audio.every(Number.isFinite))throw Error("Invalid audio");
  if(!SUPPORTED.has(data.language))throw Error("Language not supported by recognition model");
  // Bound decoding by audio length and block repeated trigrams: CI run 48665463693 showed hallucination loops.
  const maxTokens=Math.min(96,Math.ceil(audio.length/16000*12)+12);
  const out=await asr(audio,{language:data.language,task:"transcribe",max_new_tokens:maxTokens,no_repeat_ngram_size:3,return_timestamps:false});
  const text=String(out?.text??"").replace(/[\u0000-\u001F\u007F]/gu," ").trim().slice(0,500);
  self.postMessage({kind:"transcript",text,device,inferenceMs:performance.now()-start,audioSeconds:audio.length/16000});
 }catch(error){self.postMessage(failure(error,data?.kind==="init"?"model":"inference"));}
};
