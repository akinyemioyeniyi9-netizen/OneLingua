"use client";
// B4 restricted speech research: pronunciation (ASR intelligibility), prosody, articulation and an
// open voice conversation. All processing is on-device; models load only after explicit consent.
import {useCallback,useEffect,useReducer,useRef,useState,type FormEvent} from "react";
import {LANGUAGES,type Language} from "../../../packages/domain/src/learning";
import {STARTER_PHRASES} from "../../../packages/domain/src/multilingual-starters";
import {diagnoseCapture,normaliseLevel,prosodyProfile,compareProsody,formantTrack,spectrogram,alignTranscript,isDegenerateTranscript,nearestVowel,VOWEL_LANDMARKS,ANALYSIS_LIMITS,type ProsodyProfile,type ProsodyComparison,type AlignedUnit} from "../../../packages/domain/src/b4-speech-analysis";
import {speechCapability,dialogueMessages,sanitiseModelReply,correctionMessages,selectVoice,voiceReducer,VOICE_LIMITS,DIALOGUE_LIMITS,type ChatTurn,type VoiceInfo} from "../../../packages/domain/src/b4-conversation";
import {contextualFeedback,type ContextualFeedback} from "../../../packages/domain/src/b4-grammar";
import {startRecording,decodeAudioFile,CaptureError,MIC_CONSTRAINTS,type ActiveRecording} from "../lib/b4-audio";
import {cloud,wavBase64,playWav,stopPlayback,type CloudConsent} from "../lib/b4-cloud";
import {useCloudConsent} from "./b4-cloud-consent";
import type {GrammarResult,Understanding,PronunciationFeedback} from "../../../packages/domain/src/b4-ai-prompts";
import {exchange,diagnoseWorkerFailure} from "../lib/b4-worker";

const INIT_TIMEOUT=600000;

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
const RATE=ANALYSIS_LIMITS.sampleRate;

/** B4-DEF-004: explains exactly why a recording cannot be used, instead of a generic "no speech". */
function captureProblem(audio:Float32Array):string|null{
 if(audio.length<ANALYSIS_LIMITS.minSeconds*RATE)return "Recording too short to analyse.";
 const d=diagnoseCapture(audio,RATE);
 if(d.state==="no-signal")return "No sound reached this page from the microphone (digital silence). Check that the correct input device is selected and not muted in your system or browser settings, then try again.";
 if(d.state==="too-quiet")return "The recording was too quiet to separate speech from background noise (loudest level "+Math.round(d.peakDb)+" dBFS). Move closer to the microphone or raise its input level, then try again.";
 return null;
}
function micError(e:unknown):string{
 const name=(e as DOMException)?.name;
 if(name==="NotAllowedError")return "Microphone access was blocked by the browser or this page. Allow the microphone for this site in the browser's address bar, then reload the page.";
 if(name==="NotFoundError"||name==="OverconstrainedError")return "No microphone was found. Connect or enable a microphone and try again.";
 if(name==="NotReadableError")return "The microphone is in use by another application or could not be started.";
 return "The microphone could not be started.";
}
function LevelMeter({recording}:{recording:ActiveRecording|null}){
 const [level,setLevel]=useState(0);
 useEffect(()=>{if(!recording)return;const id=setInterval(()=>setLevel(Math.min(1,recording.level()*8)),100);return()=>clearInterval(id);},[recording]);
 if(!recording)return null;
 return <label className="field">Input level<meter min={0} max={1} low={0.05} high={0.9} optimum={0.5} value={level} aria-label="Microphone input level"/></label>;
}

/** Plays a phrase: OneLingua cloud voice first (with text consent), then an on-device voice of the same language. */
async function playPhrase(text:string,language:Language,consent:CloudConsent,curriculum:boolean,deviceVoice:boolean,onDone:()=>void):Promise<string>{
 if(consent.text){
  const r=await cloud<{audio:string}>("speak",{language,text,curriculum},consent);
  if(r.ok){try{await playWav(r.result.audio);onDone();return "Played with "+r.label+(r.qualified?"":" (not yet qualified for this language)")+".";}catch{/* fall through to device voice */}}
  if(deviceVoice&&speak(text,language,onDone))return "Cloud voice unavailable ("+(r.ok?"playback failed":r.reason)+"); played with an on-device voice.";
  onDone();return "No voice available: cloud voice unavailable ("+(r.ok?"playback failed":r.reason)+") and no on-device voice for this language.";
 }
 if(deviceVoice&&speak(text,language,onDone))return "Played with an on-device voice.";
 onDone();return "No on-device voice for this language. Allow cloud AI above to hear a natural voice.";
}

export function SpeechStudio({pair,asr}:{pair:string;asr:ReturnType<typeof useLocalWorker>}){
 const [instruction,target]=pair.split("-") as [Language,Language];const valid=LANGUAGES.includes(target);
 const consent=useCloudConsent();
 const cap=valid?speechCapability(target):null;const phrases=valid?STARTER_PHRASES[target]:[];
 const [phrase,setPhrase]=useState(0),[stream,setStream]=useState<MediaStream|null>(null),[slot,setSlot]=useState<"reference"|"attempt"|null>(null);
 const [reference,setReference]=useState<Analysis|null>(null),[attempt,setAttempt]=useState<Analysis|null>(null),[comparison,setComparison]=useState<ProsodyComparison|null>(null);
 const [asrConsent,setAsrConsent]=useState(false),[aligned,setAligned]=useState<{heard:string;units:AlignedUnit[];score:number|null;unreliable:boolean;source:string}|null>(null),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 const [aiFeedback,setAiFeedback]=useState<{feedback:PronunciationFeedback;label:string;qualified:boolean}|null>(null);
 const [active,setActiveRecording]=useState<ActiveRecording|null>(null);
 const recording=useRef<ActiveRecording|null>(null),task=useRef<AbortController|null>(null);
 const voice=useVoiceAvailability(target);
 const release=useCallback(()=>{recording.current?.cancel();recording.current=null;setActiveRecording(null);stream?.getTracks().forEach(t=>t.stop());},[stream]);
 useEffect(()=>()=>{recording.current?.cancel();task.current?.abort();stopPlayback();},[]);
 useEffect(()=>()=>stream?.getTracks().forEach(t=>t.stop()),[stream]);
 function clear(){task.current?.abort();task.current=null;release();setStream(null);setSlot(null);setReference(null);setAttempt(null);setComparison(null);setAligned(null);setAiFeedback(null);setBusy(false);asr.terminate();stopPlayback();setStatus("Recordings, analyses and transcripts deleted from this page.");}
 async function allowMic(){
  if(!navigator.mediaDevices?.getUserMedia){setStatus("This browser cannot record audio.");return;}
  // Noise suppression stays off here so pitch and formant measurements are not altered; gain is on (B4-DEF-004).
  try{setStream(await navigator.mediaDevices.getUserMedia({audio:{...MIC_CONSTRAINTS,noiseSuppression:false}}));setStatus("Microphone ready. Recordings stay on this device unless you ask for cloud feedback.");}
  catch(e){setStatus(micError(e)+" You can still upload a recording.");}
 }
 function finish(which:"reference"|"attempt",raw:Float32Array){
  const problem=captureProblem(raw);if(problem){setStatus(problem);return;}
  const a=analyse(normaliseLevel(raw,RATE));
  if(a.profile.speechSeconds<0.2){setStatus("No clear speech was found in the recording. Speak the phrase within the recording time and try again.");return;}
  if(which==="reference"){setReference(a);setComparison(attempt?compareProsody(attempt.profile,a.profile):null);}
  else{setAttempt(a);setAligned(null);setAiFeedback(null);setComparison(reference?compareProsody(a.profile,reference.profile):null);}
  setStatus((which==="reference"?"Reference":"Attempt")+" analysed on this device.");
 }
 async function stop(){const r=recording.current;recording.current=null;setActiveRecording(null);const which=slot;setSlot(null);if(!r||!which)return;
  try{finish(which,await r.stop());}catch(e){setStatus(e instanceof CaptureError?"The microphone stream delivered no audio to the page. Check the selected input device, then select “Allow microphone” again.":"Recording failed.");}}
 function record(which:"reference"|"attempt"){if(!stream||recording.current)return;if(stream.getAudioTracks().every(t=>t.readyState==="ended"||!t.enabled)){setStream(null);setStatus("The microphone was disconnected. Allow the microphone again.");return;}
  setSlot(which);setStatus("Recording… speak now (stops automatically after "+VOICE_LIMITS.maxRecordMs/1000+" s).");const r=startRecording(stream,VOICE_LIMITS.maxRecordMs,()=>{void stop();});recording.current=r;setActiveRecording(r);}
 async function upload(file:File|undefined){if(!file)return;try{finish("reference",await decodeAudioFile(file));}catch(e){setStatus("Could not decode that audio file. "+String((e as Error).message??""));}}
 function showTranscript(heard:string,source:string){const a=alignTranscript(phrases[phrase],heard,target);setAligned({heard,units:a.aligned,score:a.intelligibility,unreliable:isDegenerateTranscript(heard),source});}
 async function cloudFeedback(){
  if(!attempt||task.current)return;const controller=new AbortController();task.current=controller;setBusy(true);setStatus("Getting pronunciation feedback from OneLingua cloud AI…");
  try{const r=await cloud<{kind:"feedback";feedback:PronunciationFeedback}|{kind:"transcript";text:string}>("pronounce",{target,instruction,phrase:phrases[phrase],audio:wavBase64(attempt.audio)},consent,controller.signal);
   if(!r.ok){setStatus("Cloud pronunciation feedback unavailable ("+r.reason+")."+(cap?.recognition==="whisper"?" You can use on-device recognition below.":""));return;}
   if(r.result.kind==="feedback"){setAiFeedback({feedback:r.result.feedback,label:r.label,qualified:r.qualified});showTranscript(r.result.feedback.heard,r.label);}
   else showTranscript(r.result.text,r.label+" transcription");
   setStatus("Feedback from "+r.label+" in "+Math.round(r.latencyMs)+" ms"+(r.qualified?".":" (not yet qualified for this language)."));
  }finally{if(task.current===controller){task.current=null;setBusy(false);}}
 }
 async function transcribe(){
  if(!attempt||!cap||cap.recognition!=="whisper"||task.current)return;
  const controller=new AbortController();task.current=controller;setBusy(true);setStatus("Loading on-device speech recognition (first use downloads about 80 MB)…");
  const timer=setTimeout(()=>controller.abort(),INIT_TIMEOUT);
  try{const {worker}=await asr.ensure(controller.signal);setStatus("Recognising on this device…");
   const r=await exchange(worker,{kind:"transcribe",audio:attempt.audio.slice(),language:target},controller.signal);
   showTranscript(String(r.text??""),"on-device Whisper");
   setStatus("Recognition complete in "+Math.round(Number(r.inferenceMs))+" ms ("+String(r.device)+").");
  }catch(error){if(task.current===controller){asr.terminate();const aborted=controller.signal.aborted;const diagnostic=await asr.diagnose(error,aborted);setStatus((aborted?"Recognition stopped or timed out.":"Speech recognition unavailable. No result produced.")+" "+diagnostic);}}
  finally{clearTimeout(timer);if(task.current===controller){task.current=null;setBusy(false);}}
 }
 if(!valid||!cap)return null;
 const vowel=attempt?.formants.medianF1&&attempt.formants.medianF2?nearestVowel(attempt.formants.medianF1,attempt.formants.medianF2):null;
 return <article className="card form b4-speech" aria-labelledby="b4-speech-title">
  <h2 id="b4-speech-title">Pronunciation, prosody and articulation research</h2>
  <p>Record yourself saying a starter phrase. Pitch, timing and vowel measurements are calculated in this page. Recordings are never saved, and are sent to OneLingua's cloud AI only when you allow it above and ask for feedback. These are acoustic measurements and AI suggestions, not a pronunciation grade, accent judgement or proficiency credit.</p>
  {cap.limitations.length>0&&<details><summary>Known limitations for {cap.name}</summary><ul>{cap.limitations.map(l=><li key={l}>{l}</li>)}</ul></details>}
  <label className="field">Phrase<select value={phrase} disabled={!!slot||busy} onChange={e=>{setPhrase(Number(e.target.value));setAttempt(null);setAligned(null);setAiFeedback(null);setComparison(null);}}>{phrases.map((p,i)=><option key={i} value={i} lang={target}>{p}</option>)}</select></label>
  <p lang={target} dir="auto" className="b4-phrase">{phrases[phrase]}</p>
  <div className="actions">
   <button type="button" className="btn secondary" disabled={(!voice&&!consent.text)||busy} onClick={()=>{setStatus("Preparing voice…");void playPhrase(phrases[phrase],target,consent,true,!!voice,()=>{}).then(setStatus);}}>{consent.text?"Play natural voice":"Play device voice"}</button>
   {voice===false&&!consent.text&&<small>No on-device {cap.name} voice is installed, so reference playback is unavailable unless you allow cloud AI above. A different language's voice is never substituted.</small>}
  </div>
  {!stream?<button type="button" className="btn primary" onClick={allowMic}>Allow microphone for this session</button>:<div className="actions">
   {slot?<button type="button" className="btn primary" onClick={()=>void stop()}>Stop recording</button>:<>
    <button type="button" className="btn primary" disabled={busy} onClick={()=>record("attempt")}>Record my attempt</button>
    <button type="button" className="btn secondary" disabled={busy} onClick={()=>record("reference")}>Record a reference speaker</button></>}
  </div>}
  <LevelMeter recording={active}/>
  <label className="field">Or load a reference recording (stays on this device)<input type="file" accept="audio/*" disabled={!!slot||busy} onChange={e=>void upload(e.target.files?.[0])}/></label>
  <p role="status" aria-live="polite">{status}</p>
  {attempt&&<section aria-label="Prosody analysis"><h3>Prosody</h3><ContourChart learner={attempt.profile} reference={reference?.profile??null}/>
   <ul>
    <li>Median pitch: {attempt.profile.medianF0Hz?Math.round(attempt.profile.medianF0Hz)+" Hz":"not measurable"}; pitch range {attempt.profile.rangeSemitones!==null?attempt.profile.rangeSemitones.toFixed(1)+" semitones":"not measurable"}.</li>
    <li>Ending: {attempt.profile.finalContour==="unknown"?"not measurable":attempt.profile.finalContour}{attempt.profile.finalMovementSemitones!==null?" ("+attempt.profile.finalMovementSemitones.toFixed(1)+" semitones)":""}.</li>
    <li>Speaking time {attempt.profile.speechSeconds.toFixed(2)} s; {attempt.profile.pauses.length} pause{attempt.profile.pauses.length===1?"":"s"}; {attempt.profile.syllableRate?attempt.profile.syllableRate.toFixed(1)+" syllable-like peaks per second":"rate not measurable"}.</li>
   </ul>
   {comparison?<><h4>Compared with the reference</h4><ul>{comparison.notes.map(n=><li key={n}>{n}</li>)}{comparison.contourCorrelation!==null&&<li>Contour shape correlation {comparison.contourCorrelation.toFixed(2)} (1 = same shape).</li>}</ul></>:<p>Record or load a reference speaker to compare intonation and timing.</p>}
   {aiFeedback?.feedback.prosody&&<p>AI listener note on rhythm and intonation: <span dir="auto">{aiFeedback.feedback.prosody}</span> <small>({aiFeedback.label}, unverified)</small></p>}
  </section>}
  {attempt&&<section aria-label="Articulation visualisation"><h3>Articulation</h3><Spectrogram audio={attempt.audio}/><VowelChart points={attempt.formants.points} reference={reference?.formants.points??[]}/>
   <p>{vowel?"Median vowel position: F1 "+Math.round(attempt.formants.medianF1!)+" Hz, F2 "+Math.round(attempt.formants.medianF2!)+" Hz, nearest to the "+vowel.description+" vowel ["+vowel.symbol+"]. F1 rises as the jaw opens; F2 rises as the tongue moves forward.":"Not enough steady voiced sound to estimate vowel formants."}</p></section>}
  {attempt&&<section aria-label="Pronunciation recognition"><h3>Recognised as intended?</h3>
   {consent.audio&&<button type="button" className="btn primary" disabled={busy} onClick={()=>void cloudFeedback()}>Get pronunciation feedback</button>}
   {cap.recognition==="whisper"?<>
    <label><input type="checkbox" checked={asrConsent} disabled={busy} onChange={e=>{setAsrConsent(e.target.checked);if(!e.target.checked)asr.terminate();}}/> Allow download of the open speech-recognition model (Whisper base, about 80 MB) from public model hosts. Audio is processed on this device.</label>
    <button type="button" className="btn secondary" disabled={!asrConsent||busy} onClick={()=>void transcribe()}>Check with on-device recognition</button>
   </>:!consent.audio&&<p>Speech recognition is unavailable for {cap.name} on this device. Allow cloud AI for recordings above to try cloud recognition. Pitch, timing and vowel analysis above remain available.</p>}
   {aiFeedback&&<div className="b4-feedback"><p>{aiFeedback.feedback.intelligible?"A listener would probably understand the intended phrase.":"The intended phrase may not be understood yet."} <small>({aiFeedback.label}{aiFeedback.qualified?"":", not yet qualified for this language"}; AI feedback is unverified)</small></p>
    {aiFeedback.feedback.issues.length>0&&<ul>{aiFeedback.feedback.issues.map((i,k)=><li key={k}><span lang={target}>{i.word}</span>: <span dir="auto">{i.tip}</span></li>)}</ul>}</div>}
   {aligned&&<><p>Heard ({aligned.source}): <span lang={target} dir="auto">{aligned.heard||"(nothing recognised)"}</span></p>
    <p lang={target} dir="auto" className="b4-aligned">{aligned.units.map((u,i)=><span key={i} className={"b4-unit b4-"+u.op} title={u.op}>{u.op==="insert"?"+"+u.heard:u.expected}{u.op==="substitute"?" → "+u.heard:u.op==="diacritic"?" (marks: "+u.heard+")":u.op==="delete"?" (missed)":""} </span>)}</p>
    {aligned.unreliable&&<p>The recogniser produced a repetitive, unreliable transcript; treat this result as invalid and try again.</p>}<p>Characters recognised as intended: {aligned.score===null||aligned.unreliable?"not measurable":Math.round(aligned.score*100)+"%"}. This reflects one automatic recogniser's output and can be wrong, especially for {cap.resource==="low"?"this low-resource language":"accented, quiet or noisy speech"}.</p></>}
  </section>}
  <button type="button" className="btn secondary" onClick={clear}>Delete recordings and analyses</button>
 </article>;
}

type CloudGrammar={result:GrammarResult;label:string;qualified:boolean};
export function VoiceConversation({pair,level,asr}:{pair:string;level:string;asr:ReturnType<typeof useLocalWorker>}){
 const [instruction,target]=pair.split("-") as [Language,Language];const valid=LANGUAGES.includes(target)&&LANGUAGES.includes(instruction)&&target!==instruction;
 const cap=valid?speechCapability(target):null;
 const cloudConsent=useCloudConsent();
 const llm=useLocalWorker("/b4/dialogue-worker.mjs");
 const [consent,setConsent]=useState(false),[scenario,setScenario]=useState("everyday conversation"),[input,setInput]=useState(""),[history,setHistory]=useState<ChatTurn[]>([]);
 const [feedback,setFeedback]=useState<Record<number,ContextualFeedback>>({}),[cloudGrammar,setCloudGrammar]=useState<Record<number,CloudGrammar>>({}),[explained,setExplained]=useState<Record<number,Understanding&{label:string}>>({});
 const [sources,setSources]=useState<Record<number,string>>({}),[speakReplies,setSpeakReplies]=useState(true),[metrics,setMetrics]=useState("");
 const [voiceState,dispatch]=useReducer(voiceReducer,{phase:"idle",turn:0,message:""});
 const [stream,setStream]=useState<MediaStream|null>(null);const recording=useRef<ActiveRecording|null>(null),active=useRef<AbortController|null>(null);
 const [meter,setMeter]=useState<ActiveRecording|null>(null);
 const voice=useVoiceAvailability(target);
 const lvl=["Pre-A1","A1","A2","B1","B2","C1","C2"].includes(level)?level:"A1";
 const canConverse=consent||cloudConsent.text,canListen=(cloudConsent.audio&&!!cap)||(consent&&cap?.recognition==="whisper");
 useEffect(()=>()=>{active.current?.abort();recording.current?.cancel();stopPlayback();if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();},[]);
 useEffect(()=>()=>stream?.getTracks().forEach(t=>t.stop()),[stream]);
 useEffect(()=>{if(voiceState.phase!=="listening")return;const id=setInterval(()=>dispatch({type:"tick",at:Date.now()}),250);return()=>clearInterval(id);},[voiceState.phase]);
 const busy=["transcribing","thinking"].includes(voiceState.phase);
 function interrupt(){active.current?.abort();active.current=null;llm.get()?.postMessage({kind:"interrupt"});recording.current?.cancel();recording.current=null;setMeter(null);stopPlayback();if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();dispatch({type:"interrupt"});}
 function reset(){interrupt();llm.terminate();stream?.getTracks().forEach(t=>t.stop());setStream(null);setHistory([]);setFeedback({});setCloudGrammar({});setExplained({});setSources({});setInput("");setMetrics("");dispatch({type:"reset"});}
 async function run<T>(fn:(signal:AbortSignal)=>Promise<T>):Promise<T|null>{
  if(active.current)return null;const controller=new AbortController();active.current=controller;const timer=setTimeout(()=>controller.abort(),INIT_TIMEOUT);
  try{return await fn(controller.signal);}finally{clearTimeout(timer);if(active.current===controller)active.current=null;}
 }
 function voiceReply(text:string){
  if(!speakReplies){dispatch({type:"replied",speak:false});return;}
  if(!cloudConsent.text&&!voice){dispatch({type:"replied",speak:false});return;}
  dispatch({type:"replied",speak:true});
  void playPhrase(text,target,cloudConsent,false,!!voice,()=>dispatch({type:"spoken"})).then(note=>{if(note.startsWith("No voice")||note.startsWith("Cloud voice unavailable"))setMetrics(m=>m+" · "+note);});
 }
 async function localReply(text:string,learnerIndex:number){
  const messages=dialogueMessages(target,instruction,lvl,scenario,history,text);if(!messages){dispatch({type:"fail",message:"Enter a reply of up to "+DIALOGUE_LIMITS.maxInput+" characters."});return;}
  try{const result=await run(async signal=>{const {worker,info}=await llm.ensure(signal);const r=await exchange(worker,{kind:"chat",messages,maxNewTokens:DIALOGUE_LIMITS.maxNewTokens},signal);return {r,info};});
   if(!result)return;const clean=sanitiseModelReply(result.r.text,target);
   setMetrics("On-device Qwen3 · "+String(result.r.device)+" · "+String(result.r.tokens)+" tokens · "+Math.round(Number(result.r.inferenceMs))+" ms");
   if(!clean.ok){dispatch({type:"replied",speak:false});dispatch({type:"fail",message:clean.reason==="wrong-language"?"The model did not reply in "+cap!.name+", so its reply was withheld.":"The model reply was withheld by the safety boundary."});return;}
   setHistory(h=>[...h,{role:"partner",text:clean.text}]);setSources(s=>({...s,[learnerIndex+1]:"On-device Qwen3 (unverified)"}));voiceReply(clean.text);
  }catch(error){llm.terminate();dispatch({type:"fail",message:"Conversation model unavailable or interrupted. No reply generated. "+await llm.diagnose(error)});}
 }
 async function checkGrammar(index:number,text:string,context:string){
  const r=await cloud<GrammarResult>("grammar",{target,instruction,level:lvl,text,context},cloudConsent);
  if(r.ok)setCloudGrammar(g=>({...g,[index]:{result:r.result,label:r.label,qualified:r.qualified}}));
 }
 async function send(text:string){
  if(!valid||!canConverse)return;
  if(!text.trim()||text.length>DIALOGUE_LIMITS.maxInput){dispatch({type:"fail",message:"Enter a reply of up to "+DIALOGUE_LIMITS.maxInput+" characters."});return;}
  const learnerIndex=history.length;if(voiceState.phase!=="thinking")dispatch({type:"typed"});
  const context=[...history].reverse().find(t=>t.role==="partner")?.text??"";
  setHistory(h=>[...h,{role:"learner",text}]);setFeedback(f=>({...f,[learnerIndex]:contextualFeedback({language:target,text})}));setInput("");
  if(cloudConsent.text){
   void checkGrammar(learnerIndex,text,context);
   const r=await run(signal=>cloud<string>("converse",{target,instruction,level:lvl,topic:scenario,history,text},cloudConsent,signal));
   if(!r)return;
   if(r.ok){setHistory(h=>[...h,{role:"partner",text:r.result}]);setSources(s=>({...s,[learnerIndex+1]:r.label+(r.qualified?"":" (not yet qualified for "+cap!.name+")")}));setMetrics(r.label+" · reply in "+Math.round(r.latencyMs)+" ms");voiceReply(r.result);return;}
   if(!consent){dispatch({type:"replied",speak:false});dispatch({type:"fail",message:"Cloud conversation unavailable ("+r.reason+"). Allow the on-device model below to continue without the cloud."});return;}
   setMetrics("Cloud conversation unavailable ("+r.reason+"); using the on-device model.");
  }
  await localReply(text,learnerIndex);
 }
 async function correct(index:number){
  const turn=history[index];if(!turn||turn.role!=="learner")return;const context=[...history.slice(0,index)].reverse().find(t=>t.role==="partner")?.text??"";
  if(cloudConsent.text){await checkGrammar(index,turn.text,context);return;}
  const messages=correctionMessages(target,turn.text,context);if(!messages)return;
  try{const r=await run(async signal=>{const {worker}=await llm.ensure(signal);return exchange(worker,{kind:"chat",messages,maxNewTokens:64},signal);});
   if(!r)return;const clean=sanitiseModelReply(r.text,target);setFeedback(f=>({...f,[index]:contextualFeedback({language:target,text:turn.text,modelCorrection:clean.ok?clean.text:null})}));
  }catch(error){llm.terminate();dispatch({type:"fail",message:"Correction model unavailable. "+await llm.diagnose(error)});}
 }
 async function explain(index:number){
  const turn=history[index];if(!turn||turn.role!=="partner")return;
  const r=await cloud<Understanding>("understand",{target,instruction,level:lvl,line:turn.text,context:history.slice(Math.max(0,index-4),index).map(t=>t.text)},cloudConsent);
  if(r.ok)setExplained(e=>({...e,[index]:{...r.result,label:r.label}}));else dispatch({type:"fail",message:"Explanation unavailable ("+r.reason+")."});
 }
 function submit(e:FormEvent){e.preventDefault();if(input.trim()&&!busy)void send(input.trim());}
 async function talk(){
  if(!cap||!canListen)return;
  let s=stream;if(!s||s.getAudioTracks().every(t=>t.readyState==="ended")){try{s=await navigator.mediaDevices.getUserMedia({audio:MIC_CONSTRAINTS});setStream(s);}catch(e){dispatch({type:"fail",message:micError(e)});return;}}
  stopPlayback();if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();
  dispatch({type:"start",at:Date.now()});const r=startRecording(s,VOICE_LIMITS.maxRecordMs,()=>void finishTalk());recording.current=r;setMeter(r);
 }
 async function finishTalk(){
  const r=recording.current;recording.current=null;setMeter(null);if(!r)return;dispatch({type:"stop"});
  let raw:Float32Array;
  try{raw=await r.stop();}catch(e){dispatch({type:"fail",message:e instanceof CaptureError?"The microphone stream delivered no audio to the page. Check the selected input device and try again.":"Recording failed."});return;}
  const problem=captureProblem(raw);if(problem){dispatch({type:"fail",message:problem});return;}
  const audio=normaliseLevel(raw,RATE);
  if(cloudConsent.audio){
   const t=await run(signal=>cloud<{text:string;noSpeech:number|null}>("transcribe",{language:target,audio:wavBase64(audio)},cloudConsent,signal));
   if(!t)return;
   if(t.ok){const text=t.result.text.trim().slice(0,DIALOGUE_LIMITS.maxInput);setMetrics("Recognised by "+t.label+" in "+Math.round(t.latencyMs)+" ms");dispatch({type:"transcribed",text});if(text)await send(text);return;}
   if(!(consent&&cap?.recognition==="whisper")){dispatch({type:"fail",message:"Cloud speech recognition unavailable ("+t.reason+")."+(cap?.recognition==="whisper"?" Allow the on-device models below to recognise speech without the cloud.":"")});return;}
  }
  try{const result=await run(async signal=>{const {worker}=await asr.ensure(signal);return exchange(worker,{kind:"transcribe",audio,language:target},signal);});
   if(!result)return;const raw2=String(result.text??"").trim().slice(0,DIALOGUE_LIMITS.maxInput);const text=isDegenerateTranscript(raw2)?"":raw2;dispatch({type:"transcribed",text});if(text)await send(text);
  }catch(error){asr.terminate();dispatch({type:"fail",message:"Speech recognition unavailable or interrupted. "+await asr.diagnose(error)});}
 }
 if(!valid||!cap)return null;
 return <article className="card form b4-conversation" aria-labelledby="b4-conversation-title">
  <h2 id="b4-conversation-title">Open conversation research</h2>
  <p>Converse freely in {cap.name}. With cloud AI allowed above, OneLingua automatically chooses a fast cloud model and checks every reply (language, repetition and safety) before showing it. Without it, a small on-device model (Qwen3 0.6B) can be used after a large download; its replies are slower and weaker. Replies are unverified and award no proficiency credit.</p>
  <label><input type="checkbox" checked={consent} disabled={busy} onChange={e=>{if(!e.target.checked){llm.terminate();}setConsent(e.target.checked);}}/> Allow download of the on-device conversation and speech-recognition models (about 700 MB) from public model hosts, for use when cloud AI is not allowed or unavailable</label>
  <label className="field">Topic<input value={scenario} maxLength={80} onChange={e=>setScenario(e.target.value)} disabled={busy}/></label>
  {history.length>0&&<ol className="b4-transcript" aria-label="Conversation transcript">{history.map((t,i)=><li key={i} className={"b4-"+t.role}><strong>{t.role==="learner"?"You":"Partner"}:</strong> <span lang={target} dir="auto">{t.text}</span>
   {t.role==="partner"&&<>{sources[i]&&<small> · {sources[i]}</small>}{cloudConsent.text&&!explained[i]&&<> <button type="button" className="btn secondary small" disabled={busy} onClick={()=>void explain(i)}>Explain</button></>}
    {explained[i]&&<div className="b4-feedback"><p dir="auto">{explained[i].meaning}</p>{explained[i].notes&&<p dir="auto"><small>{explained[i].notes}</small></p>}<p><small>({explained[i].label}, unverified)</small></p></div>}</>}
   {t.role==="learner"&&feedback[i]&&<div className="b4-feedback">{feedback[i].findings.map((f,k)=><p key={k}><span lang={target}>{f.found}</span> → <span lang={target}>{f.suggestion}</span>: {f.explanation} <small>({f.source==="rule"?"rule check":f.source==="reference"?"curriculum reference":f.source==="context"?"context check":"model"})</small></p>)}
    {cloudGrammar[i]&&(cloudGrammar[i].result.issues.length?<><p>Suggested correction: <span lang={target} dir="auto">{cloudGrammar[i].result.corrected}</span></p><ul>{cloudGrammar[i].result.issues.map((x,k)=><li key={k}><span lang={target}>{x.original}</span> → <span lang={target}>{x.correction}</span>: <span dir="auto">{x.explanation}</span></li>)}</ul><p><small>({cloudGrammar[i].label}{cloudGrammar[i].qualified?"":", not yet qualified for this language"}; unverified)</small></p></>:<p><small>No errors found by {cloudGrammar[i].label} (unverified).</small></p>)}
    {feedback[i].modelEdits&&<p>Model suggestion (unverified): <span lang={target}>{feedback[i].modelEdits!.map((e,k)=>e.op==="keep"?e.from+" ":e.op==="replace"?"["+e.from+" → "+e.to+"] ":e.op==="insert"?"[+"+e.to+"] ":"[−"+e.from+"] ").join("")}</span></p>}
    {feedback[i].summary.map(s=><p key={s}><small>{s}</small></p>)}
    {canConverse&&!cloudGrammar[i]&&<button type="button" className="btn secondary" disabled={busy} onClick={()=>void correct(i)}>Ask the model for a correction</button>}</div>}</li>)}</ol>}
  <form onSubmit={submit}><label className="field">Your message<input lang={target} dir="auto" value={input} maxLength={DIALOGUE_LIMITS.maxInput} disabled={!canConverse||busy||voiceState.phase==="listening"} onChange={e=>setInput(e.target.value)} autoComplete="off"/></label>
   <div className="actions"><button className="btn primary" type="submit" disabled={!canConverse||busy||!input.trim()}>Send</button>
    {cap.recognition==="whisper"||cloudConsent.audio?(voiceState.phase==="listening"?<button type="button" className="btn primary" onClick={()=>void finishTalk()}>Stop and send</button>:<button type="button" className="btn secondary" disabled={!canListen||!canConverse||busy} onClick={()=>void talk()}>Speak instead</button>):<small>Voice input is unavailable for {cap.name} on this device. Allow cloud AI for recordings above to try cloud recognition.</small>}
    {(busy||voiceState.phase==="speaking")&&<button type="button" className="btn secondary" onClick={interrupt}>Interrupt</button>}</div></form>
  <LevelMeter recording={meter}/>
  <label><input type="checkbox" checked={speakReplies} disabled={!voice&&!cloudConsent.text} onChange={e=>setSpeakReplies(e.target.checked)}/> Read replies aloud{cloudConsent.text?" with a natural cloud voice (on-device voice if unavailable)":" with an on-device "+cap.name+" voice"+(voice===false?" (none installed)":"")}</label>
  <p role="status" aria-live="polite">{voiceState.message}</p>{metrics&&<p><small>{metrics}</small></p>}
  <button type="button" className="btn secondary" onClick={reset}>Delete conversation</button>
 </article>;
}

export function B4Speech({pair,level}:{pair:string;level:string}){
 const asr=useLocalWorker("/b4/speech-worker.mjs");
 return <><SpeechStudio key={"s"+pair} pair={pair} asr={asr}/><VoiceConversation key={"c"+pair} pair={pair} level={level} asr={asr}/></>;
}
