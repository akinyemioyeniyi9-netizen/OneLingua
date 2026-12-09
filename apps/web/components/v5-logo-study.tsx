"use client";
import {useCallback,useEffect,useRef,useState} from "react";

import {V5RibbonMesh} from "./v5-ribbon-mesh";

// Exact static identity is retained. The closed ribbon mesh is a 3D candidate;
// three independently analysed local frequency bands drive the dots.
export function V5LogoStudy({reduced}:{reduced:boolean}){
 const [paused,setPaused]=useState(false),[active,setActive]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState("Microphone off. No recording, storage or transmission.");
 const stream=useRef<MediaStream|null>(null),context=useRef<AudioContext|null>(null),raf=useRef(0),epoch=useRef(0),dots=useRef<(HTMLSpanElement|null)[]>([]);
 const release=useCallback(()=>{epoch.current++;cancelAnimationFrame(raf.current);stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(context.current){void context.current.close().catch(()=>{});context.current=null;}dots.current.forEach(d=>d?.style.setProperty("--amp","1"));},[]);
 const stop=useCallback(()=>{release();setActive(false);setBusy(false);setStatus("Microphone off. No recording, storage or transmission.");},[release]);
 useEffect(()=>{const hide=()=>{if(document.hidden)stop();};document.addEventListener("visibilitychange",hide);window.addEventListener("pagehide",stop);return()=>{document.removeEventListener("visibilitychange",hide);window.removeEventListener("pagehide",stop);release();};},[release,stop]);
 useEffect(()=>{if(reduced)stop();},[reduced,stop]);
 const start=async()=>{if(reduced||busy||active)return;if(!navigator.mediaDevices?.getUserMedia){setStatus("Local microphone unavailable.");return;}release();const token=epoch.current;setBusy(true);setStatus("Requesting microphone permission.");
  try{const media=await navigator.mediaDevices.getUserMedia({audio:true});if(epoch.current!==token){media.getTracks().forEach(t=>t.stop());return;}stream.current=media;
   const ctx=new AudioContext();context.current=ctx;await ctx.resume();if(epoch.current!==token)return;
   const analyser=ctx.createAnalyser();analyser.fftSize=256;ctx.createMediaStreamSource(media).connect(analyser);const buffer=new Uint8Array(analyser.frequencyBinCount);
   setBusy(false);setActive(true);setStatus("Microphone active. Local frequency analysis only. Stop at any time.");
   const tick=()=>{if(epoch.current!==token)return;analyser.getByteFrequencyData(buffer);dots.current.forEach((d,i)=>{let v=0;for(let j=i*20;j<(i+1)*20;j++)v+=buffer[j];d?.style.setProperty("--amp",String(1+Math.min(.45,v/(20*255)*.45)));});raf.current=requestAnimationFrame(tick);};tick();
  }catch{if(epoch.current===token){release();setBusy(false);setActive(false);setStatus("Microphone permission denied or unavailable.");}}};
 return <div className="v5-logo-study" data-testid="v5-logo-study">
  <div className="v5-logo-mark" data-paused={paused||reduced}><div className="v5-logo-tilt"><img src="/brand/v5/ribbon-raster-no-dots-candidate.png" alt="OneLingua ribbon motion concept" width={485} height={475} loading="lazy"/><V5RibbonMesh paused={paused} reduced={reduced}/>{[43.6998,54.2279,64.7035].map((left,i)=><span key={i} ref={el=>{dots.current[i]=el;}} className="v5-signal-dot" aria-hidden="true" style={{left:left+"%",top:"49.6%"}}/>)}</div></div>
  <p className="muted">Global Dialogue 3D ribbon geometry. The exact approved primary mark remains unchanged; final rendered fidelity is subject to visual acceptance.</p>
  <div className="v5-world-controls">{!reduced&&<button className="btn secondary small" type="button" onClick={()=>setPaused(v=>!v)} aria-pressed={paused}>{paused?"Resume logo motion":"Pause logo motion"}</button>}<button className="btn secondary small" type="button" disabled={reduced||busy||active} onClick={()=>void start()}>Enable microphone signal</button><button className="btn secondary small" type="button" disabled={!busy&&!active} onClick={stop}>Stop microphone</button></div>
  <p role="status" className="status">{status}</p>
 </div>;
}
