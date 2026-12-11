"use client";
// B4 restricted speech research: pronunciation (ASR intelligibility), prosody, articulation and an
// open voice conversation. All processing is on-device; models load only after explicit consent.
import {useCallback,useEffect,useReducer,useRef,useState,type FormEvent} from "react";
import {LANGUAGES,type Language} from "../../../packages/domain/src/learning";
import {STARTER_PHRASES} from "../../../packages/domain/src/multilingual-starters";
import {prosodyProfile,compareProsody,formantTrack,spectrogram,alignTranscript,isDegenerateTranscript,nearestVowel,VOWEL_LANDMARKS,ANALYSIS_LIMITS,type ProsodyProfile,type ProsodyComparison,type AlignedUnit} from "../../../packages/domain/src/b4-speech-analysis";
import {speechCapability,dialogueMessages,sanitiseModelReply,correctionMessages,selectVoice,voiceReducer,VOICE_LIMITS,DIALOGUE_LIMITS,type ChatTurn,type VoiceInfo} from "../../../packages/domain/src/b4-conversation";
import {contextualFeedback,type ContextualFeedback} from "../../../packages/domain/src/b4-grammar";
import {startRecording,decodeAudioFile,type ActiveRecording} from "../lib/b4-audio";
import {exchange,diagnoseWorkerFailure} from "../lib/b4-worker";

const INIT_TIMEOUT=600000,TASK_TIMEOUT=180000;

function useLocalWorker(url:string){
 const worker=useRef<Worker|null>(null),ready=useRef<Promise<Record<string,unknown>>|null>(null);
 const terminate=useCallback(()=>{worker.current?.terminate();worker.current=null;ready.current=null;},[]);
 useEffect(()=>terminate,[terminate]);
 const ensure=useCallback(async(signal:AbortSignal)=>{
  if(!worker.current){worker.current=new Worker(url,{type:"module"});ready.current=exchange(worker.current,{kind:"init"},signal);}
  try{const r=await ready.current!;if(r.kind!=="ready")throw Error("Model unavailable");return {worker:worker.current!,info:r};}catch(e){terminate();throw e;}
 },[url,terminate]);
 const diagnose=useCallback((error:unknown,timedOut=false)=>diagnoseWorkerFailure(url,error,timedOut),[url]);
 return {ensure,terminate,diagnose,get:()=>worker.current};
}

function deviceVoices():VoiceInfo[]{return typeof speechSynthesis==="undefined"?[]:speechSynthesis.getVoices().map(v=>({lang:v.lang,name:v.name,localService:v.localService,voiceURI:v.voiceURI}));}
function speak(text:string,language:Language,onEnd:()=>void):boolean{
 if(typeof speechSynthesis==="undefined")return false;
 const pick=selectVoice(deviceVoices(),language,false);if(!pick)return false;
 const voice=speechSynthesis.getVoices().find(v=>v.voiceURI===pick.voice.voiceURI);if(!voice)return false;
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.rate=0.9;u.onend=onEnd;u.onerror=onEnd;speechSynthesis.speak(u);return true;
}
function useVoiceAvailability(language:Language){
 const [available,setAvailable]=useState<boolean|null>(null);
 useEffect(()=>{if(typeof speechSynthesis==="undefined"){setAvailable(false);return;}const check=()=>setAvailable(!!selectVoice(deviceVoices(),language,false));check();speechSynthesis.addEventListener?.("voiceschanged",check);return()=>speechSynthesis.removeEventListener?.("voiceschanged",check);},[language]);
 return available;
}

function ContourChart({learner,reference}:{learner:ProsodyProfile|null;reference:ProsodyProfile|null}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{const c=ref.current;const g=c?.getContext("2d");if(!c||!g)return;const w=c.width,h=c.height;g.clearRect(0,0,w,h);
  g.strokeStyle="rgba(127,127,127,.5)";g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();
  const draw=(p:ProsodyProfile|null,color:string,dash:number[])=>{if(!p||p.contour.length<2)return;const t0=p.contour[0].t,t1=p.contour[p.contour.length-1].t||t0+1;g.strokeStyle=color;g.lineWidth=2;g.setLineDash(dash);g.beginPath();p.contour.forEach((pt,i)=>{const x=(pt.t-t0)/Math.max(.01,t1-t0)*w,y=h/2-Math.max(-12,Math.min(12,pt.semitones))/12*(h/2-4);i?g.lineTo(x,y):g.moveTo(x,y);});g.stroke();g.setLineDash([]);};
  draw(reference,"#8a8a8a",[6,4]);draw(learner,"#1f6feb",[]);},[learner,reference]);
 return <canvas ref={ref} width={560} height={160} className="b4-chart" role="img" aria-label={"Pitch contour in semitones relative to each speaker's median. Solid line: your attempt"+(reference?"; dashed line: reference":"")+"."}/>;
}
function Spectrogram({audio}:{audio:Float32Array|null}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{const c=ref.current;const g=c?.getContext("2d");if(!c||!g||!audio)return;const s=spectrogram(audio,ANALYSIS_LIMITS.sampleRate);const w=c.width,h=c.height;g.clearRect(0,0,w,h);if(!s.frames.length)return;
  let max=-Infinity;for(const f of s.frames)for(const v of f)max=Math.max(max,v);const img=g.createImageData(w,h);
  for(let x=0;x<w;x++){const f=s.frames[Math.floor(x*s.frames.length/w)];for(let y=0;y<h;y++){const v=f[Math.floor((h-1-y)*f.length/h)];const k=Math.max(0,Math.min(1,(v-(max-60))/60));const o=(y*w+x)*4;img.data[o]=255*k*k;img.data[o+1]=200*k;img.data[o+2]=90+140*(1-k);img.data[o+3]=255;}}
  g.putImageData(img,0,0);},[audio]);
 return <canvas ref={ref} width={560} height={160} className="b4-chart" role="img" aria-label="Spectrogram of your attempt from 0 to 5 kHz: time runs left to right, frequency bottom to top, brighter means louder."/>;
}
function VowelChart({points,reference}:{points:{f1:number;f2:number}[];reference:{f1:number;f2:number}[]}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{const c=ref.current;const g=c?.getContext("2d");if(!c||!g)return;const w=c.width,h=c.height;g.clearRect(0,0,w,h);
  // Conventional vowel chart orientation: F2 decreasing left to right (front to back), F1 increasing downwards (close to open).
  const X=(f2:number)=>w-((Math.log(f2)-Math.log(600))/(Math.log(2600)-Math.log(600)))*w,Y=(f1:number)=>((Math.log(f1)-Math.log(220))/(Math.log(900)-Math.log(220)))*h;
  g.font="16px sans-serif";g.fillStyle="#8a8a8a";for(const v of VOWEL_LANDMARKS)g.fillText(v.symbol,X(v.f2)-4,Y(v.f1)+5);
  const plot=(pts:{f1:number;f2:number}[],color:string)=>{g.fillStyle=color;for(const p of pts.slice(0,400)){g.globalAlpha=.35;g.beginPath();g.arc(X(p.f2),Y(p.f1),3,0,7);g.fill();}g.globalAlpha=1;};
  plot(reference,"#8a8a8a");plot(points,"#1f6feb");},[points,reference]);
 return <canvas ref={ref} width={360} height={260} className="b4-chart" role="img" aria-label="Vowel chart: front vowels left, back vowels right, close vowels top, open vowels bottom. Blue dots: your voiced frames; grey dots: reference."/>;
}

type Analysis={audio:Float32Array;profile:ProsodyProfile;formants:ReturnType<typeof formantTrack>};
const analyse=(audio:Float32Array):Analysis=>({audio,profile:prosodyProfile(audio,ANALYSIS_LIMITS.sampleRate),formants:formantTrack(audio,ANALYSIS_LIMITS.sampleRate)});

export function SpeechStudio({pair,asr}:{pair:string;asr:ReturnType<typeof useLocalWorker>}){
 const target=pair.split("-")[1] as Language;const valid=LANGUAGES.includes(target);
 const cap=valid?speechCapability(target):null;const phrases=valid?STARTER_PHRASES[target]:[];
 const [phrase,setPhrase]=useState(0),[stream,setStream]=useState<MediaStream|null>(null),[slot,setSlot]=useState<"reference"|"attempt"|null>(null);
 const [reference,setReference]=useState<Analysis|null>(null),[attempt,setAttempt]=useState<Analysis|null>(null),[comparison,setComparison]=useState<ProsodyComparison|null>(null);
 const [asrConsent,setAsrConsent]=useState(false),[aligned,setAligned]=useState<{heard:string;units:AlignedUnit[];score:number|null;unreliable:boolean}|null>(null),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 const recording=useRef<ActiveRecording|null>(null),active=useRef<AbortController|null>(null);
 const voice=useVoiceAvailability(target);
 const release=useCallback(()=>{recording.current?.cancel();recording.current=null;stream?.getTracks().forEach(t=>t.stop());},[stream]);
 useEffect(()=>()=>{recording.current?.cancel();active.current?.abort();},[]);
 useEffect(()=>()=>stream?.getTracks().forEach(t=>t.stop()),[stream]);
 function clear(){active.current?.abort();active.current=null;release();setStream(null);setSlot(null);setReference(null);setAttempt(null);setComparison(null);setAligned(null);setBusy(false);asr.terminate();setStatus("Recordings, analyses and transcripts deleted from this page.");}
 async function allowMic(){
  if(!navigator.mediaDevices?.getUserMedia){setStatus("This browser cannot record audio.");return;}
  try{setStream(await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}}));setStatus("Microphone ready. Audio stays on this device.");}
  catch(e){setStatus((e as DOMException)?.name==="NotAllowedError"?"Microphone permission was declined. You can still upload a recording.":"No microphone is available.");}
 }
 function finish(which:"reference"|"attempt",audio:Float32Array){
  if(audio.length<ANALYSIS_LIMITS.minSeconds*ANALYSIS_LIMITS.sampleRate){setStatus("Recording too short to analyse.");return;}
  const a=analyse(audio);
  if(a.profile.speechSeconds<0.2){setStatus("No speech detected in the recording.");return;}
  if(which==="reference"){setReference(a);setComparison(attempt?compareProsody(attempt.profile,a.profile):null);}
  else{setAttempt(a);setAligned(null);setComparison(reference?compareProsody(a.profile,reference.profile):null);}
  setStatus((which==="reference"?"Reference":"Attempt")+" analysed on this device.");
 }
 async function stop(){const r=recording.current;recording.current=null;const which=slot;setSlot(null);if(!r||!which)return;try{finish(which,await r.stop());}catch{setStatus("Recording failed.");}}
 function record(which:"reference"|"attempt"){if(!stream||recording.current)return;setSlot(which);setStatus("Recording… speak now (stops automatically after "+VOICE_LIMITS.maxRecordMs/1000+" s).");recording.current=startRecording(stream,VOICE_LIMITS.maxRecordMs,()=>{void stop();});}
 async function upload(file:File|undefined){if(!file)return;try{finish("reference",await decodeAudioFile(file));}catch(e){setStatus("Could not decode that audio file. "+String((e as Error).message??""));}}
 async function transcribe(){
  if(!attempt||!cap||cap.recognition!=="whisper"||active.current)return;
  const controller=new AbortController();active.current=controller;setBusy(true);setStatus("Loading on-device speech recognition (first use downloads about 80 MB)…");
  const timer=setTimeout(()=>controller.abort(),INIT_TIMEOUT);
  try{const {worker}=await asr.ensure(controller.signal);setStatus("Recognising on this device…");
   const r=await exchange(worker,{kind:"transcribe",audio:attempt.audio.slice(),language:target},controller.signal);
   const heard=String(r.text??"");const a=alignTranscript(phrases[phrase],heard,target);setAligned({heard,units:a.aligned,score:a.intelligibility,unreliable:isDegenerateTranscript(heard)});
   setStatus("Recognition complete in "+Math.round(Number(r.inferenceMs))+" ms ("+String(r.device)+").");
  }catch(error){if(active.current===controller){asr.terminate();const aborted=controller.signal.aborted;const diagnostic=await asr.diagnose(error,aborted);setStatus((aborted?"Recognition stopped or timed out.":"Speech recognition unavailable. No result produced.")+" "+diagnostic);}}
  finally{clearTimeout(timer);if(active.current===controller){active.current=null;setBusy(false);}}
 }
 if(!valid||!cap)return null;
 const vowel=attempt?.formants.medianF1&&attempt.formants.medianF2?nearestVowel(attempt.formants.medianF1,attempt.formants.medianF2):null;
 return <article className="card form b4-speech" aria-labelledby="b4-speech-title">
  <h2 id="b4-speech-title">Pronunciation, prosody and articulation research</h2>
  <p>Record yourself saying a starter phrase. Pitch, timing and vowel measurements are calculated in this page; recordings are never uploaded or saved. Optional on-device speech recognition checks whether your words were recognised as intended. These are acoustic measurements, not a pronunciation grade, accent judgement or proficiency credit.</p>
  {cap.limitations.length>0&&<details><summary>Known limitations for {cap.name}</summary><ul>{cap.limitations.map(l=><li key={l}>{l}</li>)}</ul></details>}
  <label className="field">Phrase<select value={phrase} disabled={!!slot||busy} onChange={e=>{setPhrase(Number(e.target.value));setAttempt(null);setAligned(null);setComparison(null);}}>{phrases.map((p,i)=><option key={i} value={i} lang={target}>{p}</option>)}</select></label>
  <p lang={target} dir="auto" className="b4-phrase">{phrases[phrase]}</p>
  <div className="actions">
   <button type="button" className="btn secondary" disabled={!voice} onClick={()=>{if(!speak(phrases[phrase],target,()=>{}))setStatus("No on-device voice for this language.");}}>Play device voice</button>
   {voice===false&&<small>No on-device {cap.name} voice is installed, so reference playback is unavailable. A different language's voice is never substituted.</small>}
  </div>
  {!stream?<button type="button" className="btn primary" onClick={allowMic}>Allow microphone for this session</button>:<div className="actions">
   {slot?<button type="button" className="btn primary" onClick={()=>void stop()}>Stop recording</button>:<>
    <button type="button" className="btn primary" disabled={busy} onClick={()=>record("attempt")}>Record my attempt</button>
    <button type="button" className="btn secondary" disabled={busy} onClick={()=>record("reference")}>Record a reference speaker</button></>}
  </div>}
  <label className="field">Or load a reference recording (stays on this device)<input type="file" accept="audio/*" disabled={!!slot||busy} onChange={e=>void upload(e.target.files?.[0])}/></label>
  <p role="status" aria-live="polite">{status}</p>
  {attempt&&<section aria-label="Prosody analysis"><h3>Prosody</h3><ContourChart learner={attempt.profile} reference={reference?.profile??null}/>
   <ul>
    <li>Median pitch: {attempt.profile.medianF0Hz?Math.round(attempt.profile.medianF0Hz)+" Hz":"not measurable"}; pitch range {attempt.profile.rangeSemitones!==null?attempt.profile.rangeSemitones.toFixed(1)+" semitones":"not measurable"}.</li>
    <li>Ending: {attempt.profile.finalContour==="unknown"?"not measurable":attempt.profile.finalContour}{attempt.profile.finalMovementSemitones!==null?" ("+attempt.profile.finalMovementSemitones.toFixed(1)+" semitones)":""}.</li>
    <li>Speaking time {attempt.profile.speechSeconds.toFixed(2)} s; {attempt.profile.pauses.length} pause{attempt.profile.pauses.length===1?"":"s"}; {attempt.profile.syllableRate?attempt.profile.syllableRate.toFixed(1)+" syllable-like peaks per second":"rate not measurable"}.</li>
   </ul>
   {comparison?<><h4>Compared with the reference</h4><ul>{comparison.notes.map(n=><li key={n}>{n}</li>)}{comparison.contourCorrelation!==null&&<li>Contour shape correlation {comparison.contourCorrelation.toFixed(2)} (1 = same shape).</li>}</ul></>:<p>Record or load a reference speaker to compare intonation and timing.</p>}
  </section>}
  {attempt&&<section aria-label="Articulation visualisation"><h3>Articulation</h3><Spectrogram audio={attempt.audio}/><VowelChart points={attempt.formants.points} reference={reference?.formants.points??[]}/>
   <p>{vowel?"Median vowel position: F1 "+Math.round(attempt.formants.medianF1!)+" Hz, F2 "+Math.round(attempt.formants.medianF2!)+" Hz, nearest to the "+vowel.description+" vowel ["+vowel.symbol+"]. F1 rises as the jaw opens; F2 rises as the tongue moves forward.":"Not enough steady voiced sound to estimate vowel formants."}</p></section>}
  {attempt&&<section aria-label="Pronunciation recognition"><h3>Recognised as intended?</h3>
   {cap.recognition==="whisper"?<>
    <label><input type="checkbox" checked={asrConsent} disabled={busy} onChange={e=>{setAsrConsent(e.target.checked);if(!e.target.checked)asr.terminate();}}/> Allow download of the open speech-recognition model (Whisper base, about 80 MB) from public model hosts. Audio is processed on this device.</label>
    <button type="button" className="btn primary" disabled={!asrConsent||busy} onClick={()=>void transcribe()}>Check with on-device recognition</button>
    {aligned&&<><p>Heard: <span lang={target} dir="auto">{aligned.heard||"(nothing recognised)"}</span></p>
     <p lang={target} dir="auto" className="b4-aligned">{aligned.units.map((u,i)=><span key={i} className={"b4-unit b4-"+u.op} title={u.op}>{u.op==="insert"?"+"+u.heard:u.expected}{u.op==="substitute"?" → "+u.heard:u.op==="diacritic"?" (marks: "+u.heard+")":u.op==="delete"?" (missed)":""} </span>)}</p>
     {aligned.unreliable&&<p>The recogniser produced a repetitive, unreliable transcript; treat this result as invalid and try again.</p>}<p>Characters recognised as intended: {aligned.score===null||aligned.unreliable?"not measurable":Math.round(aligned.score*100)+"%"}. This reflects one automatic recogniser's output and can be wrong, especially for {cap.resource==="low"?"this low-resource language":"accented, quiet or noisy speech"}.</p></>}
   </>:<p>Speech recognition is unavailable for {cap.name}. Pitch, timing and vowel analysis above remain available.</p>}
  </section>}
  <button type="button" className="btn secondary" onClick={clear}>Delete recordings and analyses</button>
 </article>;
}

export function VoiceConversation({pair,level,asr}:{pair:string;level:string;asr:ReturnType<typeof useLocalWorker>}){
 const [instruction,target]=pair.split("-") as [Language,Language];const valid=LANGUAGES.includes(target)&&LANGUAGES.includes(instruction)&&target!==instruction;
 const cap=valid?speechCapability(target):null;
 const llm=useLocalWorker("/b4/dialogue-worker.mjs");
 const [consent,setConsent]=useState(false),[scenario,setScenario]=useState("everyday conversation"),[input,setInput]=useState(""),[history,setHistory]=useState<ChatTurn[]>([]);
 const [feedback,setFeedback]=useState<Record<number,ContextualFeedback>>({}),[speakReplies,setSpeakReplies]=useState(true),[metrics,setMetrics]=useState("");
 const [voiceState,dispatch]=useReducer(voiceReducer,{phase:"idle",turn:0,message:""});
 const [stream,setStream]=useState<MediaStream|null>(null);const recording=useRef<ActiveRecording|null>(null),active=useRef<AbortController|null>(null);
 const voice=useVoiceAvailability(target);
 useEffect(()=>()=>{active.current?.abort();recording.current?.cancel();if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();},[]);
 useEffect(()=>()=>stream?.getTracks().forEach(t=>t.stop()),[stream]);
 useEffect(()=>{if(voiceState.phase!=="listening")return;const id=setInterval(()=>dispatch({type:"tick",at:Date.now()}),250);return()=>clearInterval(id);},[voiceState.phase]);
 const busy=["transcribing","thinking"].includes(voiceState.phase);
 function interrupt(){active.current?.abort();active.current=null;llm.get()?.postMessage({kind:"interrupt"});recording.current?.cancel();recording.current=null;if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();dispatch({type:"interrupt"});}
 function reset(){interrupt();llm.terminate();stream?.getTracks().forEach(t=>t.stop());setStream(null);setHistory([]);setFeedback({});setInput("");setMetrics("");dispatch({type:"reset"});}
 async function run<T>(fn:(signal:AbortSignal)=>Promise<T>):Promise<T|null>{
  if(active.current)return null;const controller=new AbortController();active.current=controller;const timer=setTimeout(()=>controller.abort(),INIT_TIMEOUT);
  try{return await fn(controller.signal);}finally{clearTimeout(timer);if(active.current===controller)active.current=null;}
 }
 async function send(text:string){
  if(!valid||!consent)return;const messages=dialogueMessages(target,instruction,level,scenario,history,text);if(!messages){dispatch({type:"fail",message:"Enter a reply of up to "+DIALOGUE_LIMITS.maxInput+" characters."});return;}
  const learnerIndex=history.length;if(voiceState.phase!=="thinking")dispatch({type:"typed"});
  setHistory(h=>[...h,{role:"learner",text}]);setFeedback(f=>({...f,[learnerIndex]:contextualFeedback({language:target,text})}));setInput("");
  try{const result=await run(async signal=>{const {worker,info}=await llm.ensure(signal);const r=await exchange(worker,{kind:"chat",messages,maxNewTokens:DIALOGUE_LIMITS.maxNewTokens},signal);return {r,info};});
   if(!result)return;const clean=sanitiseModelReply(result.r.text,target);
   setMetrics(String(result.r.device)+" · "+String(result.r.tokens)+" tokens · "+Math.round(Number(result.r.inferenceMs))+" ms");
   if(!clean.ok){dispatch({type:"replied",speak:false});dispatch({type:"fail",message:clean.reason==="wrong-language"?"The model did not reply in "+cap!.name+", so its reply was withheld.":"The model reply was withheld by the safety boundary."});return;}
   setHistory(h=>[...h,{role:"partner",text:clean.text}]);
   const spoken=speakReplies&&voice&&speak(clean.text,target,()=>dispatch({type:"spoken"}));dispatch({type:"replied",speak:!!spoken});
  }catch(error){llm.terminate();dispatch({type:"fail",message:"Conversation model unavailable or interrupted. No reply generated. "+await llm.diagnose(error)});}
 }
 async function correct(index:number){
  const turn=history[index];if(!turn||turn.role!=="learner")return;const context=[...history.slice(0,index)].reverse().find(t=>t.role==="partner")?.text??"";
  const messages=correctionMessages(target,turn.text,context);if(!messages)return;
  try{const r=await run(async signal=>{const {worker}=await llm.ensure(signal);return exchange(worker,{kind:"chat",messages,maxNewTokens:64},signal);});
   if(!r)return;const clean=sanitiseModelReply(r.text,target);setFeedback(f=>({...f,[index]:contextualFeedback({language:target,text:turn.text,modelCorrection:clean.ok?clean.text:null})}));
  }catch(error){llm.terminate();dispatch({type:"fail",message:"Correction model unavailable. "+await llm.diagnose(error)});}
 }
 function submit(e:FormEvent){e.preventDefault();if(input.trim()&&!busy)void send(input.trim());}
 async function talk(){
  if(!cap||cap.recognition!=="whisper")return;
  let s=stream;if(!s){try{s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true}});setStream(s);}catch{dispatch({type:"fail",message:"Microphone permission was declined or unavailable."});return;}}
  if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();
  dispatch({type:"start",at:Date.now()});recording.current=startRecording(s,VOICE_LIMITS.maxRecordMs,()=>void finishTalk());
 }
 async function finishTalk(){
  const r=recording.current;recording.current=null;if(!r)return;dispatch({type:"stop"});
  try{const audio=await r.stop();const result=await run(async signal=>{const {worker}=await asr.ensure(signal);return exchange(worker,{kind:"transcribe",audio,language:target},signal);});
   if(!result)return;const raw=String(result.text??"").trim().slice(0,DIALOGUE_LIMITS.maxInput);const text=isDegenerateTranscript(raw)?"":raw;dispatch({type:"transcribed",text});if(text)await send(text);
  }catch(error){asr.terminate();dispatch({type:"fail",message:"Speech recognition unavailable or interrupted. "+await asr.diagnose(error)});}
 }
 if(!valid||!cap)return null;
 return <article className="card form b4-conversation" aria-labelledby="b4-conversation-title">
  <h2 id="b4-conversation-title">Open conversation research</h2>
  <p>Converse freely in {cap.name} with a small on-device language model (Qwen3 0.6B). Replies are generated locally and are unverified: they can contain mistakes, unnatural phrasing or wrong facts, particularly in lower-resource languages. Nothing you type or say is sent to a server. No proficiency credit is awarded.</p>
  <label><input type="checkbox" checked={consent} disabled={busy} onChange={e=>{if(!e.target.checked)reset();setConsent(e.target.checked);}}/> Allow download of the open conversation model (about 620 MB) and runtime from public model hosts</label>
  <label className="field">Topic<input value={scenario} maxLength={80} onChange={e=>setScenario(e.target.value)} disabled={busy}/></label>
  {history.length>0&&<ol className="b4-transcript" aria-label="Conversation transcript">{history.map((t,i)=><li key={i} className={"b4-"+t.role}><strong>{t.role==="learner"?"You":"Partner"}:</strong> <span lang={target} dir="auto">{t.text}</span>
   {t.role==="learner"&&feedback[i]&&<div className="b4-feedback">{feedback[i].findings.map((f,k)=><p key={k}><span lang={target}>{f.found}</span> → <span lang={target}>{f.suggestion}</span>: {f.explanation} <small>({f.source==="rule"?"rule check":f.source==="reference"?"curriculum reference":f.source==="context"?"context check":"model"})</small></p>)}
    {feedback[i].modelEdits&&<p>Model suggestion (unverified): <span lang={target}>{feedback[i].modelEdits!.map((e,k)=>e.op==="keep"?e.from+" ":e.op==="replace"?"["+e.from+" → "+e.to+"] ":e.op==="insert"?"[+"+e.to+"] ":"[−"+e.from+"] ").join("")}</span></p>}
    {feedback[i].summary.map(s=><p key={s}><small>{s}</small></p>)}
    {consent&&<button type="button" className="btn secondary" disabled={busy} onClick={()=>void correct(i)}>Ask the model for a correction</button>}</div>}</li>)}</ol>}
  <form onSubmit={submit}><label className="field">Your message<input lang={target} dir="auto" value={input} maxLength={DIALOGUE_LIMITS.maxInput} disabled={!consent||busy||voiceState.phase==="listening"} onChange={e=>setInput(e.target.value)} autoComplete="off"/></label>
   <div className="actions"><button className="btn primary" type="submit" disabled={!consent||busy||!input.trim()}>Send</button>
    {cap.recognition==="whisper"?(voiceState.phase==="listening"?<button type="button" className="btn primary" onClick={()=>void finishTalk()}>Stop and send</button>:<button type="button" className="btn secondary" disabled={!consent||busy} onClick={()=>void talk()}>Speak instead</button>):<small>Voice input is unavailable for {cap.name}.</small>}
    {(busy||voiceState.phase==="speaking")&&<button type="button" className="btn secondary" onClick={interrupt}>Interrupt</button>}</div></form>
  <label><input type="checkbox" checked={speakReplies} disabled={!voice} onChange={e=>setSpeakReplies(e.target.checked)}/> Read replies aloud with an on-device {cap.name} voice{voice===false?" (none installed)":""}</label>
  <p role="status" aria-live="polite">{voiceState.message}</p>{metrics&&<p><small>{metrics}</small></p>}
  <button type="button" className="btn secondary" onClick={reset}>Delete conversation</button>
 </article>;
}

export function B4Speech({pair,level}:{pair:string;level:string}){
 const asr=useLocalWorker("/b4/speech-worker.mjs");
 return <><SpeechStudio key={"s"+pair} pair={pair} asr={asr}/><VoiceConversation key={"c"+pair} pair={pair} level={level} asr={asr}/></>;
}
