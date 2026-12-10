// Restricted research worker; no learner text is sent to model hosting servers.
// Runtime and model are loaded only after explicit consent. Production rights and immutable
// asset qualification remain open; this candidate must not be enabled for public release.
import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2";
env.allowLocalModels=false;
env.useBrowserCache=true;
env.backends.onnx.wasm.numThreads=1;
const model="Xenova/paraphrase-multilingual-MiniLM-L12-v2";
const revision="c5e3a85a2e1b4dbdf840cc84c2aa7442ee238cd2";
let engine=null,device=null;
async function initialize(testBackend){
 if(engine)return;
 if(testBackend!=="wasm"&&self.navigator.gpu){
  try{engine=await pipeline("feature-extraction",model,{device:"webgpu",dtype:"q8",revision});device="webgpu";return;}catch(e){if(testBackend==="webgpu")throw e;}
 }
 if(testBackend==="webgpu")throw Error("WebGPU unavailable");
 engine=await pipeline("feature-extraction",model,{device:"wasm",dtype:"q8",revision});device="wasm";
}
self.onmessage=async({data})=>{
 const start=performance.now();
 try{
  if(data.kind==="init"){await initialize(data.testBackend);self.postMessage({kind:"ready",device,loadMs:performance.now()-start});return;}
  if(data.kind!=="infer"||!engine||typeof data.question!=="string"||data.question.length>500||!Array.isArray(data.sources)||data.sources.length<1||data.sources.length>32||data.sources.some(x=>typeof x!=="string"||x.length>2000))throw Error("Invalid inference request");
  const result=await engine([data.question,...data.sources],{pooling:"mean",normalize:true});
  const vectors=result.tolist();if(vectors.length!==data.sources.length+1)throw Error("Invalid embeddings");
  const q=vectors[0];const scores=vectors.slice(1).map(v=>v.reduce((n,x,i)=>n+x*q[i],0));
  self.postMessage({kind:"result",scores,device,inferenceMs:performance.now()-start});
 }catch{self.postMessage({kind:"error"});}
};
