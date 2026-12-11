// Restricted research worker: on-device generative conversation with Qwen3-0.6B (Apache-2.0 upstream).
// Loaded only after explicit consent. Learner text stays in this worker; replies are unverified and
// are sanitised again on the main thread before display. Thinking mode is disabled.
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
const model="onnx-community/Qwen3-0.6B-ONNX";
const revision="da1453100cf3ff33ef56d17983fc7a8648706db6";
let tokenizer=null,llm=null,device=null,stopper=null;
async function initialize(testBackend){
 if(llm)return;
 const {AutoTokenizer,AutoModelForCausalLM,InterruptableStoppingCriteria}=await loadRuntime();
 stopper??=new InterruptableStoppingCriteria();
 try{await loadModel(AutoTokenizer,AutoModelForCausalLM,testBackend);}catch(error){tokenizer=null;llm=null;throw staged("model","Model "+model+"@"+revision.slice(0,7)+" failed to load: "+String(error?.message??error));}
}
async function loadModel(AutoTokenizer,AutoModelForCausalLM,testBackend){
 tokenizer=await AutoTokenizer.from_pretrained(model,{revision});
 if(testBackend==="webgpu"){if(!self.navigator.gpu)throw Error("WebGPU unavailable");llm=await AutoModelForCausalLM.from_pretrained(model,{device:"webgpu",dtype:"q4f16",revision});device="webgpu";return;}
 // WASM uses 8-bit weights (617 MB): the 4-bit export (919 MB, unquantised embeddings) aborted the WASM runtime in CI run 48665463693.
 llm=await AutoModelForCausalLM.from_pretrained(model,{device:"wasm",dtype:"q8",revision});device="wasm";
}
const ROLES=new Set(["system","user","assistant"]);
function valid(messages){return Array.isArray(messages)&&messages.length>=2&&messages.length<=10&&messages[0]?.role==="system"&&messages.every(m=>m&&ROLES.has(m.role)&&typeof m.content==="string"&&m.content.length<=2000);}
self.onmessage=async({data})=>{
 if(data?.kind==="interrupt"){stopper?.interrupt();return;}
 const start=performance.now();
 try{
  if(data?.kind==="init"){await initialize(data.testBackend);self.postMessage({kind:"ready",device,loadMs:performance.now()-start,model,revision});return;}
  if(data?.kind!=="chat"||!llm||!valid(data.messages))throw Error("Invalid request");
  const maxNewTokens=Math.min(96,Math.max(8,Number(data.maxNewTokens)||72));
  stopper.reset();
  const inputs=tokenizer.apply_chat_template(data.messages,{add_generation_prompt:true,return_dict:true,enable_thinking:false});
  const output=await llm.generate({...inputs,max_new_tokens:maxNewTokens,do_sample:false,repetition_penalty:1.1,stopping_criteria:stopper});
  const promptLength=inputs.input_ids.dims[1];
  const generated=output.slice(null,[promptLength,null]);
  const text=tokenizer.batch_decode(generated,{skip_special_tokens:true})[0]??"";
  self.postMessage({kind:"reply",text:text.slice(0,2000),device,tokens:generated.dims[1],inferenceMs:performance.now()-start});
 }catch(error){self.postMessage(failure(error,data?.kind==="init"?"model":"inference"));}
};
