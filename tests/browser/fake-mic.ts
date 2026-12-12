import type {Page} from "@playwright/test";
import {writeFileSync,mkdirSync,readFileSync} from "node:fs";import {join} from "node:path";import {tmpdir} from "node:os";
import {synthVowel,encodeWav} from "../../packages/domain/src/b4-speech-analysis.ts";

// Deterministic source-filter vowel recording (rising 140→220 Hz, /a/ formants) used as the fake
// microphone in every browser. This is a synthetic signal, not human speech.
const dir=join(tmpdir(),"onelingua-b4");mkdirSync(dir,{recursive:true});
export const FAKE_MIC_WAV=join(dir,"fake-mic.wav");
{const sr=16000,gap=new Float32Array(sr*0.25),v=synthVowel({sampleRate:sr,seconds:1.2,f0Start:140,f0End:220,formants:[750,1300,2600,3400]});
 const x=new Float32Array(gap.length*2+v.length);x.set(gap,0);x.set(v,gap.length);writeFileSync(FAKE_MIC_WAV,encodeWav(x,sr));}

/** Chromium plays FAKE_MIC_WAV through its fake capture device (launch flags in playwright.config.ts).
 * Firefox and WebKit have no file-backed fake device, so getUserMedia is replaced in the page by a
 * Web Audio stream that loops the same recording. The rest of the capture path (AudioContext,
 * ScriptProcessor, resampling, analysis) is the browser's own. */
export async function useFakeMicrophone(page:Page,browserName:string){
 if(browserName==="chromium")return;
 await page.addInitScript((b64:string)=>{
  // Patched on the prototype: WebKit creates navigator.mediaDevices lazily, so an instance override
  // made before page scripts run is not seen by the page.
  const proto=(window as unknown as {MediaDevices?:{prototype:MediaDevices}}).MediaDevices?.prototype;if(!proto)return;
  const original=proto.getUserMedia,enumerate=proto.enumerateDevices;
  proto.getUserMedia=async function(this:MediaDevices,c?:MediaStreamConstraints){
   if(!c||!c.audio)return original.call(this,c);
   // Decode the 16-bit mono WAV and resample it in script to the context rate, so no engine-specific
   // decodeAudioData resampling is involved.
   const bytes=Uint8Array.from(atob(b64),ch=>ch.charCodeAt(0)),view=new DataView(bytes.buffer);
   const rate=view.getUint32(24,true);let off=12,data=0,len=0;
   while(off+8<=bytes.length){const id=String.fromCharCode(...bytes.subarray(off,off+4)),size=view.getUint32(off+4,true);if(id==="data"){data=off+8;len=size;break;}off+=8+size+(size&1);}
   const n=len>>1,pcm=new Float32Array(n);for(let i=0;i<n;i++)pcm[i]=view.getInt16(data+i*2,true)/32768;
   const ctx=new AudioContext();await Promise.race([ctx.resume().catch(()=>{}),new Promise(r=>setTimeout(r,500))]);
   const outLen=Math.round(n*ctx.sampleRate/rate),buf=ctx.createBuffer(1,outLen,ctx.sampleRate),ch=buf.getChannelData(0);
   for(let i=0;i<outLen;i++){const x=i*rate/ctx.sampleRate,j=Math.floor(x),f=x-j;ch[i]=(pcm[j]??0)*(1-f)+(pcm[j+1]??0)*f;}
   const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;
   const dest=ctx.createMediaStreamDestination();src.connect(dest);src.start();
   return dest.stream;
  };
  proto.enumerateDevices=async function(this:MediaDevices){
   const list=enumerate?await enumerate.call(this).catch(()=>[] as MediaDeviceInfo[]):[];
   return list.some(d=>d.kind==="audioinput"&&d.deviceId)?list:[...list,{deviceId:"synthetic-mic",groupId:"synthetic",kind:"audioinput",label:"Synthetic test microphone",toJSON(){return this;}} as MediaDeviceInfo];
  };
 },readFileSync(FAKE_MIC_WAV).toString("base64"));
}
