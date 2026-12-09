"use client";
import {useEffect,useRef,useState} from "react";
import {LANGUAGES,type Language} from "../../../packages/domain/src/preferences";

// Exact draft greeting inventory from ONE-004 V5 candidate. Not qualified linguistic review.
const catalogue:Record<Language,readonly [string,string,string]> = {
 en:["English","Hello","en-GB"],yo:["Yorùbá","Ẹ n lẹ́","yo-NG"],fr:["Français","Bonjour","fr-FR"],
 es:["Español","Hola","es-ES"],de:["Deutsch","Hallo","de-DE"],pt:["Português","Olá","pt-PT"],
 it:["Italiano","Ciao","it-IT"],zh:["中文","你好","zh-CN"],ja:["日本語","こんにちは","ja-JP"],
 ko:["한국어","안녕하세요","ko-KR"],ar:["العربية","مرحبًا","ar"],hi:["हिन्दी","नमस्ते","hi-IN"],
 sw:["Kiswahili","Habari","sw-KE"],ha:["Hausa","Sannu","ha-NG"],ig:["Igbo","Ndewo","ig-NG"],
 ru:["Русский","Здравствуйте","ru-RU"],tr:["Türkçe","Merhaba","tr-TR"],nl:["Nederlands","Hallo","nl-NL"],
 pl:["Polski","Dzień dobry","pl-PL"],ro:["Română","Bună","ro-RO"]
};
const orbit:Language[]=["en","yo",...LANGUAGES.filter(l=>l!=="en"&&l!=="yo")];
const portraits=new Set<Language>(["en","yo","fr","ar","zh"]);
export function V5World({reduced,audioEnabled}:{reduced:boolean;audioEnabled:boolean}){
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[visible,setVisible]=useState(true),[inView,setInView]=useState(true),[status,setStatus]=useState("");
 const holder=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),phase=useRef(0),utterance=useRef<SpeechSynthesisUtterance|null>(null);
 const active=orbit[index],entry=catalogue[active],running=!reduced&&!paused&&visible&&inView;
 function stopSpeech(){if(utterance.current&&typeof window!=="undefined"&&"speechSynthesis" in window){utterance.current.onend=null;utterance.current.onerror=null;window.speechSynthesis.cancel();utterance.current=null;}}
 useEffect(()=>{const change=()=>setVisible(!document.hidden);change();document.addEventListener("visibilitychange",change);const node=holder.current;const watcher=node&&typeof IntersectionObserver!=="undefined"?new IntersectionObserver(([e])=>setInView(e.isIntersecting)):null;if(node)watcher?.observe(node);return()=>{document.removeEventListener("visibilitychange",change);watcher?.disconnect();stopSpeech();};},[]);
 useEffect(()=>{if(!audioEnabled||!visible||!inView)stopSpeech();},[audioEnabled,visible,inView]);
 useEffect(()=>{if(!running)return;const id=window.setInterval(()=>{if(!utterance.current)setIndex(i=>(i+1)%orbit.length);},5000);return()=>window.clearInterval(id);},[running]);
 useEffect(()=>{
  const node=canvas.current;if(!node)return;const ctx=node.getContext("2d");if(!ctx)return;
  let frame=0,last=0;const draw=()=>{const w=node.width,h=node.height,r=Math.min(w,h)*.43,cx=w/2,cy=h/2;ctx.clearRect(0,0,w,h);
   const gradient=ctx.createRadialGradient(cx-r*.3,cy-r*.35,5,cx,cy,r);gradient.addColorStop(0,"#72d7ef");gradient.addColorStop(.55,"#4167c7");gradient.addColorStop(1,"#0b1b3f");ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
   const project=(lat:number,lon:number)=>{const y=Math.sin(lat),x=Math.cos(lat)*Math.sin(lon),z=Math.cos(lat)*Math.cos(lon),tilt=.24;return [cx+r*x,cy-r*(y*Math.cos(tilt)-z*Math.sin(tilt)),z*Math.cos(tilt)+y*Math.sin(tilt)];};
   const line=(points:number[][])=>{ctx.beginPath();let pen=false;for(const p of points){if(p[2]>=0){if(!pen)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);pen=true;}else pen=false;}ctx.stroke();};
   ctx.strokeStyle="rgba(230,248,255,.68)";ctx.lineWidth=1.15;
   for(let j=-3;j<=3;j++){const pts=[];for(let i=0;i<=100;i++)pts.push(project(j*Math.PI/8,i*Math.PI/50));line(pts);}
   for(let j=0;j<12;j++){const pts=[];for(let i=0;i<=64;i++)pts.push(project(-Math.PI/2+i*Math.PI/64,j*Math.PI/6+phase.current));line(pts);}
   ctx.strokeStyle="#cbd5ff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
  };
  const tick=(now:number)=>{if(!last||now-last>=30){phase.current=(phase.current+Math.min(now-last,60)*.00025)%(Math.PI*2);last=now;draw();}frame=requestAnimationFrame(tick);};
  draw();if(running)frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[running]);
 const advance=(by:number)=>{stopSpeech();setIndex(i=>(i+by+orbit.length)%orbit.length);setStatus("Greeting selection changed.");};
 const speak=()=>{if(!audioEnabled||!("speechSynthesis" in window)){setStatus("Optional device speech is unavailable.");return;}stopSpeech();
  const local=window.speechSynthesis.getVoices().filter(v=>v.localService);const voice=local.find(v=>v.lang.toLowerCase()===entry[2].toLowerCase())??local.find(v=>v.lang.toLowerCase().split("-")[0]===active);
  if(!voice){setStatus("No matching local device voice for "+entry[0]+".");return;}
  const u=new SpeechSynthesisUtterance(entry[1]);u.lang=voice.lang;u.voice=voice;utterance.current=u;
  u.onend=()=>{utterance.current=null;setStatus("Device voice preview ended. Linguistic review pending.");};u.onerror=()=>{utterance.current=null;setStatus("Device speech unavailable.");};
  window.speechSynthesis.speak(u);setStatus("Playing local draft voice preview.");};
 return <div ref={holder} className="v5-world" data-testid="v5-globe" data-language={active} data-motion={running?"running":"still"}>
  <div className="v5-world-art"><canvas width={420} height={420} ref={canvas} aria-hidden="true"/><div className="v5-orbit-ribbon" aria-hidden="true"/>
  {portraits.has(active)&&<figure className="v5-portrait"><img src={"/brand/v5/portrait-"+active+"-concept.webp"} alt="" width={230} height={213}/><figcaption>Concept portrait</figcaption></figure>}
  <div className="v5-greeting"><span className="v5-world-kicker">The World Speaks · {index+1}/{orbit.length}</span><strong lang={active} dir="auto">{entry[1]}</strong><span lang={active} dir="auto">{entry[0]}</span></div></div>
  <div className="v5-world-controls"><button className="btn secondary small" type="button" onClick={()=>advance(-1)}>Previous greeting</button>{!reduced&&<button className="btn secondary small" type="button" onClick={()=>setPaused(v=>!v)} aria-pressed={paused}>{paused?"Resume globe":"Pause globe"}</button>}<button className="btn secondary small" type="button" onClick={()=>advance(1)}>Next greeting</button><button className="btn secondary small" type="button" onClick={()=>{stopSpeech();setIndex(0);setStatus("Greeting sequence restarted.");}}>Replay sequence</button><button className="btn secondary small" type="button" disabled={!audioEnabled} onClick={speak}>Play local greeting</button></div>
  <p className="v5-preview-caption">Draft greetings and fictional concept portraits. Reviewed recordings and synchronised speakers are pending. Optional local voice previews require decorative audio in Settings.</p><p className="status" role="status">{status}</p>
 </div>;
}
