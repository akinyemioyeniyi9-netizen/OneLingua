"use client";
import {useEffect,useRef,useState} from "react";
import {LANGUAGES,type Language} from "../../../packages/domain/src/preferences";
import {LAND} from "./v5-earth-land";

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

export const ORBIT_SECONDS=64;
const TAU=Math.PI*2;
const positions=orbit.map((language,i)=>({language,angle:i*TAU/orbit.length}));
const palette=["#234bc8","#08775c","#ac2853","#006f82","#6a30b8"];
// All portraits share the same angle/time reference as the Earth. The front
// portion of the orbit shows two to three widely separated portraits; no carousel timer.
const FRONT_LIMIT=Math.cos(1.5*TAU/orbit.length);
export function orbitPosition(index:number,angle:number){const a=index*TAU/orbit.length-angle,z=Math.cos(a),x=Math.sin(a);return {x,z,visible:z>FRONT_LIMIT};}
export function V5World({reduced}:{reduced:boolean}){
 const holder=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),people=useRef<(HTMLDivElement|null)[]>([]),phase=useRef(0);
 const [visible,setVisible]=useState(true),[inView,setInView]=useState(true),[ready,setReady]=useState(false);
 const running=!reduced&&visible&&inView;
 useEffect(()=>{const change=()=>setVisible(!document.hidden);change();document.addEventListener("visibilitychange",change);const node=holder.current;const watcher=node&&typeof IntersectionObserver!=="undefined"?new IntersectionObserver(([e])=>setInView(e.isIntersecting)):null;if(node)watcher?.observe(node);return()=>{document.removeEventListener("visibilitychange",change);watcher?.disconnect();};},[]);
 useEffect(()=>{
  const node=canvas.current;if(!node)return;const ctx=node.getContext("2d");if(!ctx)return;
  const texture=document.createElement("canvas");texture.width=720;texture.height=360;const tc=texture.getContext("2d");if(!tc)return;
  tc.fillStyle="#1356aa";tc.fillRect(0,0,720,360);tc.fillStyle="#c2a578";tc.strokeStyle="#ead4a4";tc.lineWidth=.65;
  for(const polygon of LAND){tc.beginPath();for(const ring of polygon){ring.forEach(([lon,lat],i)=>{const x=(lon+180)*2,y=(90-lat)*2;if(i)tc.lineTo(x,y);else tc.moveTo(x,y);});tc.closePath();}tc.fill("evenodd");tc.stroke();}
  const map=tc.getImageData(0,0,720,360).data,w=node.width,h=node.height,cx=w/2,cy=h/2,r=Math.min(w,h)*.465,frame=ctx.createImageData(w,h);
  const samples:{idx:number;lon:number;lat:number;light:number;rim:number}[]=[];
  const tilt=.25,ct=Math.cos(tilt),st=Math.sin(tilt);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const nx=(x-cx)/r,ny=(cy-y)/r,q=nx*nx+ny*ny;if(q>1)continue;const nz=Math.sqrt(1-q),lat=Math.asin(Math.max(-1,Math.min(1,ny*ct+nz*st))),lon=Math.atan2(nx,nz*ct-ny*st);samples.push({idx:4*(y*w+x),lon,lat,light:.51+.49*Math.max(0,-.38*nx+.44*ny+.81*nz),rim:Math.pow(1-nz,2.3)});}
  let raf=0,last=0,previous=0;
  const draw=()=>{
   const a=phase.current;
   for(const s of samples){const tx=Math.floor(((s.lon+a)/TAU+.5)%1*720+720)%720,ty=Math.max(0,Math.min(359,Math.floor((.5-s.lat/Math.PI)*360))),i=(ty*720+tx)*4,d=s.idx;
    frame.data[d]=Math.min(255,map[i]*s.light+s.rim*42);frame.data[d+1]=Math.min(255,map[i+1]*s.light+s.rim*110);frame.data[d+2]=Math.min(255,map[i+2]*s.light+s.rim*160);frame.data[d+3]=255;
   }
   ctx.putImageData(frame,0,0);
   const glow=ctx.createRadialGradient(cx,cy,r*.94,cx,cy,r*1.07);glow.addColorStop(0,"rgba(155,220,255,0)");glow.addColorStop(.54,"rgba(191,231,255,.8)");glow.addColorStop(1,"rgba(96,166,255,0)");ctx.fillStyle=glow;ctx.beginPath();ctx.arc(cx,cy,r*1.07,0,TAU);ctx.fill();
   let front=0;
   positions.forEach((p,i)=>{const el=people.current[i];if(!el)return;const {x,z,visible}=orbitPosition(i,a),opacity=Math.max(0,Math.min(1,(z-FRONT_LIMIT)/.055));if(visible)front++;
    el.style.setProperty("--orbit-x",String(x));el.style.setProperty("--orbit-z",String(z));el.style.setProperty("--orbit-alpha",String(opacity));el.style.zIndex=String(Math.round(10+z*100));el.dataset.front=String(visible);
   });
   if(holder.current){holder.current.dataset.frontCount=String(front);holder.current.dataset.phase=a.toFixed(4);}
  };
  if(reduced)phase.current=0;
  draw();setReady(true);
  const tick=(now:number)=>{if(last)phase.current=(phase.current+Math.min(now-last,100)*TAU/(ORBIT_SECONDS*1000))%TAU;last=now;if(now-previous>40){draw();previous=now;}raf=requestAnimationFrame(tick);};
  if(running)raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);
 },[running,reduced]);
 return <div ref={holder} className="v5-world v5-cinematic-world" data-testid="v5-globe" data-motion={running?"running":"still"} data-ready={ready?"true":"false"}>
 <div className="v5-cinematic-scene" aria-hidden="true">
  <div className="v5-atmosphere"/><canvas className="v5-earth" width={360} height={360} ref={canvas}/>
  <div className="v5-earth-fallback"/>
  <div className="v5-human-orbit">{positions.map(({language},i)=><div className="v5-orbit-person" key={language} ref={el=>{people.current[i]=el;}} data-language={language} data-front={String(orbitPosition(i,0).visible)} style={{"--orbit-x":orbitPosition(i,0).x,"--orbit-z":orbitPosition(i,0).z,"--orbit-alpha":orbitPosition(i,0).visible?1:0} as React.CSSProperties}>
    <span className="v5-speech-bubble" lang={language} dir="auto" style={{background:palette[i%palette.length]}}>{catalogue[language][1]}</span>
    <img src={"/brand/v5/portrait-"+language+"-concept.webp"} alt="" width={230} height={213} decoding="async"/>
  </div>)}</div>
  <svg className="v5-cinematic-ribbons" viewBox="0 0 800 340" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="v5-sweep" x1="0" x2="1"><stop stopColor="#00b3ae"/><stop offset=".27" stopColor="#f5b24a"/><stop offset=".59" stopColor="#ff6b6b"/><stop offset="1" stopColor="#7a6cf5"/></linearGradient><filter id="v5-ribbon-glow"><feGaussianBlur stdDeviation="5"/></filter></defs><path d="M-20 304 C180 346 490 276 820 302" stroke="url(#v5-sweep)" strokeWidth="32" fill="none" opacity=".48" filter="url(#v5-ribbon-glow)"/><path d="M-20 304 C180 346 490 276 820 302" stroke="url(#v5-sweep)" strokeWidth="19" fill="none" opacity=".84"/><path d="M-20 304 C180 346 490 276 820 302" stroke="#ffffff" strokeWidth="2" fill="none" opacity=".9"/><path d="M-20 322 C200 357 510 293 820 319" stroke="#8c82ff" strokeWidth="8" fill="none" opacity=".6"/></svg>
 </div>
 <div className="v5-sr-only"><p>Silent multilingual greetings. Fictional portraits; draft greeting text.</p><ul>{orbit.map(l=><li key={l}><span lang={l}>{catalogue[l][0]}: {catalogue[l][1]}</span></li>)}</ul></div>
 </div>;
}
