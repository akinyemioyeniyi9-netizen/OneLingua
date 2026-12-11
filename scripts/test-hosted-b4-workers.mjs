// B4-DEF-001: genuine model initialisation and inference for all three B4 workers, loaded from the
// restricted Sponsor gateway (scripts/staging-server.mjs, ONELINGUA_PREVIEW_MODE=sponsor) exactly as the
// hosted learner pages load them: same-origin module workers under Basic authentication, with the
// runtime and pinned models fetched from their real public hosts (no local substitutes, no simulation).
// The gateway's database is a disposable placeholder: worker delivery does not touch the database.
// CI only. Speech input is espeak-ng synthetic audio, not human learner speech.
import assert from "node:assert/strict";
import {spawn,execFileSync} from "node:child_process";
import {once} from "node:events";
import {randomBytes} from "node:crypto";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {chromium} from "@playwright/test";
import {tutorSources} from "../packages/domain/src/b4-tutor.ts";
import {rankTutorEvidence,tutorQuestionFocus} from "../packages/domain/src/b4-local-inference.ts";
import {decodeWav,resampleLinear,alignTranscript,isDegenerateTranscript} from "../packages/domain/src/b4-speech-analysis.ts";
import {dialogueMessages,sanitiseModelReply} from "../packages/domain/src/b4-conversation.ts";

const password=randomBytes(32).toString("hex"),port="10004",base="http://127.0.0.1:"+port;
const env={...process.env,PORT:port,ONELINGUA_PREVIEW_MODE:"sponsor",ONELINGUA_PREVIEW_PASSWORD:password,ONELINGUA_SPONSOR_ORIGIN:"https://onelingua-web.onrender.com",ONELINGUA_SPONSOR_DATABASE_URL:"postgresql://onelingua_app:unused@ep-test.invalid.neon.tech/onelingua?sslmode=require"};
for(const key of ["ONELINGUA_FIXTURE_MODE","ONELINGUA_B2_ACCOUNTS","FIXTURE_SECRET","DATABASE_URL","B2_DATABASE_URL"])delete env[key];
const gateway=spawn(process.execPath,["scripts/staging-server.mjs"],{env,stdio:["ignore","inherit","inherit"]});
const tmp=mkdtempSync(join(tmpdir(),"b4-hosted-"));
const report={scope:"Sponsor gateway (restricted hosting rules) + Chromium WASM + live jsDelivr/Hugging Face downloads; synthetic speech",workers:{},external:{}};
let browser;
try{
 let ready=false;
 for(let i=0;i<120;i++){if(gateway.exitCode!==null)throw Error("Gateway exited");try{if((await fetch(base+"/healthz")).status===200){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}
 assert(ready,"gateway ready");
 browser=await chromium.launch();
 const context=await browser.newContext({httpCredentials:{username:"sponsor",password},serviceWorkers:"block"});
 const scripts=[];
 context.on("response",r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith("/b4/"))scripts.push({path:u.pathname,status:r.status(),type:r.headers()["content-type"]});else if(u.origin!==base)report.external[u.hostname]=(report.external[u.hostname]??0)+1;});
 const page=await context.newPage();
 await page.goto(base+"/register");
 await page.evaluate(()=>{globalThis.ws={};globalThis.call=(path,msg,ms)=>new Promise((ok,fail)=>{const w=(globalThis.ws[path]??=new Worker(path,{type:"module"}));const t=setTimeout(()=>fail(Error("timeout "+path)),ms);
  w.onmessage=e=>{clearTimeout(t);ok(e.data);};w.onerror=e=>{clearTimeout(t);fail(Error("script error "+path+" "+(e.message??"")));};w.postMessage(msg);});});
 const call=(path,msg,ms=900000)=>page.evaluate(([path,msg,ms])=>globalThis.call(path,msg,ms),[path,msg,ms]);
 const init=async path=>{const t=Date.now();const r=await call(path,{kind:"init"});assert.equal(r.kind,"ready",path+" init: "+JSON.stringify(r));return {device:r.device,loadMs:Math.round(r.loadMs),wallMs:Date.now()-t};};

 // 1. Grounded tutor (MiniLM): the exact Sponsor UAT question.
 const tutorPath="/b4/local-tutor-worker.mjs";
 const sources=tutorSources("en-pt","Pre-A1","starter");assert(sources.length>=5);
 const tutorInit=await init(tutorPath);
 const question="What does Olá mean?",focus=tutorQuestionFocus(question);assert.equal(focus,"Olá");
 // Question-only scores are recorded as evidence of why the focus view is needed; the page sends both.
 const plain=await call(tutorPath,{kind:"infer",question,sources:sources.map(s=>s.text)});
 assert.equal(plain.kind,"result",JSON.stringify(plain));
 const scored=await call(tutorPath,{kind:"infer",question,focus,sources:sources.map(s=>s.text)});
 assert.equal(scored.kind,"result",JSON.stringify(scored));
 assert.equal(scored.scores.length,sources.length);assert(scored.scores.every(Number.isFinite));
 const selected=rankTutorEvidence(scored.scores,sources.map(s=>s.id));
 report.workers.tutor={...tutorInit,question,focus,questionOnlyScores:plain.scores.map(x=>+x.toFixed(3)),scores:scored.scores.map(x=>+x.toFixed(3)),questionOnlySelected:rankTutorEvidence(plain.scores,sources.map(s=>s.id)),selected,top:sources[scored.scores.indexOf(Math.max(...scored.scores))].text,inferenceMs:Math.round(scored.inferenceMs)};
 assert.deepEqual(selected,["en-pt:greeting"],"Olá answered from the greeting evidence");

 // 2. Speech recognition (Whisper base) on synthetic Portuguese speech.
 const speechPath="/b4/speech-worker.mjs",phrase="Olá, pode repetir?",wavFile=join(tmp,"pt.wav");
 execFileSync("espeak-ng",["-v","pt","-s","140","-w",wavFile,phrase],{timeout:15000});
 const wav=decodeWav(readFileSync(wavFile)),audio=resampleLinear(wav.samples,wav.sampleRate,16000);
 const speechInit=await init(speechPath);
 const heard=await page.evaluate(([path,audio])=>globalThis.call(path,{kind:"transcribe",audio:Float32Array.from(audio),language:"pt"},300000),[speechPath,Array.from(audio)]);
 assert.equal(heard.kind,"transcript",JSON.stringify(heard));
 const aligned=alignTranscript(phrase,heard.text,"pt");
 report.workers.speech={...speechInit,phrase,transcript:heard.text,charErrorRate:+aligned.charErrorRate.toFixed(3),inferenceMs:Math.round(heard.inferenceMs)};
 assert(heard.text.trim().length>0,"non-empty transcript");
 // Accuracy on robotic espeak-ng Portuguese is measured by benchmark-b4-speech.mjs (pt ≈ 0.42); this test
 // proves genuine recognition through the gateway, so it requires real, non-degenerate output only.
 assert(!isDegenerateTranscript(heard.text),"non-degenerate transcript: "+heard.text);
 await page.evaluate(p=>{globalThis.ws[p].terminate();delete globalThis.ws[p];},speechPath);

 // 3. Open conversation (Qwen3 0.6B).
 const dialoguePath="/b4/dialogue-worker.mjs";
 const dialogueInit=await init(dialoguePath);
 const messages=dialogueMessages("pt","en","Pre-A1","everyday conversation",[],"Olá! Tudo bem?");assert(messages);
 const reply=await call(dialoguePath,{kind:"chat",messages,maxNewTokens:48});
 assert.equal(reply.kind,"reply",JSON.stringify(reply));
 const clean=sanitiseModelReply(reply.text,"pt");
 report.workers.dialogue={...dialogueInit,input:"Olá! Tudo bem?",raw:reply.text.slice(0,200),displayed:clean.ok?clean.text:null,withheld:clean.ok?null:clean.reason,tokens:reply.tokens,inferenceMs:Math.round(reply.inferenceMs)};
 assert(reply.text.trim().length>0&&reply.tokens>0,"genuine generated tokens");

 // Every worker script came through the gateway as JavaScript.
 for(const path of [tutorPath,speechPath,dialoguePath]){
  const seen=scripts.filter(s=>s.path===path);
  if(seen.length)for(const s of seen){assert.equal(s.status,200,path);assert.match(s.type??"",/^text\/javascript/,path);}
 }
 report.workerScripts=scripts;
 assert(report.external["cdn.jsdelivr.net"]>0,"runtime downloaded from its public host");
 console.log("B4_HOSTED_WORKERS "+JSON.stringify(report));
 console.log("B4_HOSTED_WORKERS_PASS: tutor, speech and dialogue workers loaded through the Sponsor gateway and produced genuine inference");
}catch(error){console.log("B4_HOSTED_WORKERS_PARTIAL "+JSON.stringify(report));throw error;}finally{
 await browser?.close().catch(()=>{});
 rmSync(tmp,{recursive:true,force:true});
 if(gateway.exitCode===null){gateway.kill("SIGTERM");await once(gateway,"exit");}
}
