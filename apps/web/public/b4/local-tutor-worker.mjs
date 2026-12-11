// Restricted research worker; no learner text is sent to model hosting servers.
// Runtime and model are loaded only after explicit consent. Production rights and immutable
// asset qualification remain open; this candidate must not be enabled for public release.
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
const model="Xenova/paraphrase-multilingual-MiniLM-L12-v2";
const revision="c5e3a85a2e1b4dbdf840cc84c2aa7442ee238cd2";
let engine=null,device=null;
// Bounded worker-local cache for immutable curriculum text only; never cache learner questions.
const curriculumCache=new Map();
const CACHE_LIMIT=512;
async function initialize(testBackend){
 if(engine)return;
 const {pipeline}=await loadRuntime();
 try{await loadModel(pipeline,testBackend);}catch(error){throw staged("model","Model "+model+"@"+revision.slice(0,7)+" failed to load: "+String(error?.message??error));}
}
async function loadModel(pipeline,testBackend){
 // WASM remains the restricted default until GPU numerical parity is qualified.
 if(testBackend==="webgpu"&&self.navigator.gpu){
  try{engine=await pipeline("feature-extraction",model,{device:"webgpu",dtype:"fp32",revision});device="webgpu";return;}catch(e){if(testBackend==="webgpu")throw e;}
 }
 if(testBackend==="webgpu")throw Error("WebGPU unavailable");
 engine=await pipeline("feature-extraction",model,{device:"wasm",dtype:"q8",revision});device="wasm";
}
self.onmessage=async({data})=>{
 const start=performance.now();
 try{
  if(data?.kind==="init"){await initialize(data.testBackend);self.postMessage({kind:"ready",device,loadMs:performance.now()-start});return;}
  if(data?.kind!=="infer"||!engine||typeof data.question!=="string"||data.question.length>500||!Array.isArray(data.sources)||data.sources.length<1||data.sources.length>32||data.sources.some(x=>typeof x!=="string"||x.length>2000))throw Error("Invalid inference request");
  // Encode separately to avoid padding-dependent backend divergence. For bilingual starter
  // entries retain the target-language example as an additional semantic view.
  const encode=async text=>{const result=await engine(text,{pooling:"mean",normalize:true});const v=result.tolist()[0];if(!Array.isArray(v)||!v.length||v.some(x=>!Number.isFinite(x)))throw Error("Invalid vector");return v;};
  const encodeSource=async text=>{if(curriculumCache.has(text))return curriculumCache.get(text);const v=await encode(text);if(curriculumCache.size>=CACHE_LIMIT)curriculumCache.delete(curriculumCache.keys().next().value);curriculumCache.set(text,v);return v;};
  // Optional focus term (see tutorQuestionFocus): learner text, so encoded once and never cached.
  if(data.focus!==undefined&&(typeof data.focus!=="string"||!data.focus.trim()||data.focus.length>120))throw Error("Invalid inference request");
  const q=await encode(data.question);
  const f=data.focus?await encode(data.focus):null;
  const vectors=[q];
  for(const source of data.sources){vectors.push(await encodeSource(source));}
if(vectors.length!==data.sources.length+1)throw Error("Invalid embeddings");
  const dotWith=(v,u)=>v.reduce((n,x,i)=>n+x*u[i],0);
  const dot=v=>f?Math.max(dotWith(v,q),dotWith(v,f)):dotWith(v,q);
  const scores=[];for(let i=0;i<data.sources.length;i++){const source=data.sources[i];const views=source.split(" — ");let score=dot(vectors[i+1]);if(views.length===2){for(const view of views)score=Math.max(score,dot(await encodeSource(view)));}scores.push(score);}
  // Reject collapsed embeddings rather than returning confident irrelevant evidence.
  if(scores.some(x=>!Number.isFinite(x)||Math.abs(x)>1.0001))throw Error("Invalid similarity");
  self.postMessage({kind:"result",scores,device,inferenceMs:performance.now()-start});
 }catch(error){self.postMessage(failure(error,data?.kind==="init"?"model":"inference"));}
};
