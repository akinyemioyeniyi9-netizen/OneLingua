// B4 model licensing and redistribution qualification. Reads authoritative metadata for every pinned
// model revision (conversion and upstream) and every runtime package, and records what is established
// and what still requires human/legal review. It never asserts legal approval.
import {writeFileSync,mkdirSync,readFileSync} from "node:fs";
const PERMISSIVE=new Set(["apache-2.0","mit"]);
const MODELS=[
 {use:"Semantic retrieval (MiniLM)",conversion:"Xenova/paraphrase-multilingual-MiniLM-L12-v2",revision:"c5e3a85a2e1b4dbdf840cc84c2aa7442ee238cd2",upstream:"sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",worker:"apps/web/public/b4/local-tutor-worker.mjs"},
 {use:"Speech recognition (Whisper base)",conversion:"Xenova/whisper-base",revision:"64da57285918e20ea79ea5c88eed7197933abaa8",upstream:"openai/whisper-base",worker:"apps/web/public/b4/speech-worker.mjs"},
 {use:"Open dialogue and correction (Qwen3 0.6B)",conversion:"onnx-community/Qwen3-0.6B-ONNX",revision:"da1453100cf3ff33ef56d17983fc7a8648706db6",upstream:"Qwen/Qwen3-0.6B",worker:"apps/web/public/b4/dialogue-worker.mjs"},
];
const PACKAGES=[["@huggingface/transformers","3.7.2"],["onnxruntime-web","1.22.0-dev.20250409-89f8206ba4"]];
const get=async url=>{const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(r.status+" "+url);return r.json();};
const licenceOf=j=>{const t=(j.tags??[]).find(x=>x.startsWith("license:"));return (j.cardData?.license??t?.slice(8)??null);};
const report={generatedFor:"B4 restricted research",legalApproval:"NOT GRANTED: requires Sponsor/legal review",models:[],packages:[],deviceVoices:"Browser speechSynthesis uses voices installed on the learner's device; no voice is redistributed by OneLingua.",testTools:"espeak-ng (GPL-3.0) is installed only on CI runners to synthesise test audio; it is not distributed with the application."};
let failed=false;
for(const m of MODELS){
 const entry={...m};
 try{
  if(!readFileSync(m.worker,"utf8").includes(m.revision))throw Error("worker does not pin the qualified revision");
  const conv=await get("https://huggingface.co/api/models/"+m.conversion+"/revision/"+m.revision);
  if(conv.sha!==m.revision)throw Error("pinned conversion revision not found");
  const up=await get("https://huggingface.co/api/models/"+m.upstream);
  entry.conversionLicence=licenceOf(conv);entry.upstreamLicence=licenceOf(up);entry.upstreamRevisionObserved=up.sha;
  entry.gated=Boolean(conv.gated)||Boolean(up.gated);
  entry.baseModelTag=(conv.tags??[]).find(t=>t.startsWith("base_model:"))??null;
  if(!PERMISSIVE.has(entry.upstreamLicence))throw Error("upstream licence not permissive: "+entry.upstreamLicence);
  if(entry.gated)throw Error("gated model: redistribution terms require acceptance");
  entry.status=entry.conversionLicence&&PERMISSIVE.has(entry.conversionLicence)?"QUALIFIED FOR RESTRICTED RESEARCH: permissive licence declared by conversion and upstream":"CONDITIONAL: upstream "+entry.upstreamLicence+"; conversion repository declares "+(entry.conversionLicence??"no licence")+", derivative status assumed under upstream terms pending review";
  entry.redistribution="Weights are fetched by the learner's browser from the model host, not redistributed by OneLingua. Self-hosting would require shipping the upstream licence and NOTICE files.";
 }catch(e){entry.status="FAILED";entry.reason=String(e.message);failed=true;}
 report.models.push(entry);
}
for(const [name,version] of PACKAGES){
 try{const j=await get("https://registry.npmjs.org/"+name+"/"+version);report.packages.push({name,version,licence:j.license,integrity:j.dist?.integrity,status:PERMISSIVE.has(String(j.license).toLowerCase())?"PERMISSIVE":"REVIEW"});if(!PERMISSIVE.has(String(j.license).toLowerCase()))failed=true;}
 catch(e){report.packages.push({name,version,status:"FAILED",reason:String(e.message)});failed=true;}
}
mkdirSync("b1-evidence",{recursive:true});writeFileSync("b1-evidence/b4-model-licences.json",JSON.stringify(report,null,2));
console.log("B4_MODEL_LICENCE_QUALIFICATION "+JSON.stringify(report,null,1));
if(failed)process.exitCode=1;
