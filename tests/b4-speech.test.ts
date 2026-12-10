import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {isDegenerateTranscript,characterErrorRate,yinPitch,analyseTrack,prosodyProfile,compareProsody,frameFormants,formantTrack,fftMagnitudes,spectrogram,alignTranscript,encodeWav,decodeWav,synthVowel,resampleLinear,nearestVowel,lpc,polynomialRoots} from "../packages/domain/src/b4-speech-analysis.ts";

const SR=16000;
const tone=(hz:number,seconds:number,amp=0.5)=>Float32Array.from({length:Math.round(SR*seconds)},(_,i)=>amp*Math.sin(2*Math.PI*hz*i/SR));

test("YIN estimates known fundamental frequencies within 1%",()=>{
 for(const hz of [80,110,150,220,310,440]){const f=yinPitch(tone(hz,0.05),SR);assert.ok(f!==null&&Math.abs(f-hz)/hz<0.01,hz+" -> "+f);}
 let seed=12345;const rand=()=>{seed=(seed*1103515245+12345)>>>0;return seed/2**32-0.5;};const noise=Float32Array.from({length:800},rand);
 assert.equal(yinPitch(noise,SR),null);
 assert.equal(yinPitch(new Float32Array(100),SR),null);
});

test("prosody detects rising versus falling final contour on synthetic glottal sources",()=>{
 const rise=synthVowel({sampleRate:SR,seconds:1,f0Start:120,f0End:200,formants:[700,1220,2600]});
 const fall=synthVowel({sampleRate:SR,seconds:1,f0Start:200,f0End:120,formants:[700,1220,2600]});
 const level=synthVowel({sampleRate:SR,seconds:1,f0Start:150,formants:[700,1220,2600]});
 const r=prosodyProfile(rise,SR),f=prosodyProfile(fall,SR),l=prosodyProfile(level,SR);
 assert.equal(r.finalContour,"rise");assert.equal(f.finalContour,"fall");assert.equal(l.finalContour,"level");
 assert.ok(Math.abs((l.medianF0Hz??0)-150)<3,"median "+l.medianF0Hz);
 assert.ok(r.voicedRatio>0.9);
 const same=compareProsody(prosodyProfile(rise,SR),r);assert.ok((same.contourCorrelation??0)>0.99);assert.equal(same.finalContourMatch,true);
 const diff=compareProsody(f,r);assert.equal(diff.finalContourMatch,false);assert.ok((diff.contourCorrelation??1)<0);
 assert.ok(diff.notes.some(n=>n.includes("ends with a rise")));
});

test("pauses and syllable-like nuclei are measured from intensity",()=>{
 const syl=()=>synthVowel({sampleRate:SR,seconds:0.18,f0Start:140,formants:[600,1500,2500]});
 const gap=(s:number)=>new Float32Array(Math.round(SR*s));
 const parts=[syl(),gap(0.05),syl(),gap(0.05),syl(),gap(0.4),syl(),gap(0.05),syl()];
 const x=new Float32Array(parts.reduce((n,p)=>n+p.length,0));let o=0;for(const p of parts){x.set(p,o);o+=p.length;}
 const p=prosodyProfile(x,SR);
 assert.equal(p.pauses.length,1,JSON.stringify(p.pauses));assert.ok(p.pauses[0].endSeconds-p.pauses[0].startSeconds>0.3);
 assert.ok(p.syllableRate!==null);
 const peaks=Math.round((p.syllableRate??0)*p.speechSeconds);assert.ok(peaks>=4&&peaks<=6,"nuclei "+peaks);
 const silent=prosodyProfile(new Float32Array(SR),SR);assert.equal(silent.medianF0Hz,null);assert.equal(silent.finalContour,"unknown");
});

// LPC is biased towards nearby harmonics when F1 is close to low multiples of F0 (known limitation),
// hence the wider F1 tolerance.
test("LPC formant estimation recovers synthetic vowel resonances",()=>{
 for(const [f1,f2,sym] of [[280,2250,"i"],[750,1300,"a"],[300,750,"u"]] as const){
  const v=synthVowel({sampleRate:SR,seconds:0.6,f0Start:120,formants:[f1,f2,2900,3500]});
  const t=formantTrack(v,SR);assert.ok(t.points.length>20);
  assert.ok(Math.abs((t.medianF1??0)-f1)/f1<0.25,"F1 "+t.medianF1+" vs "+f1);
  assert.ok(Math.abs((t.medianF2??0)-f2)/f2<0.1,"F2 "+t.medianF2+" vs "+f2);
  assert.equal(nearestVowel(t.medianF1!,t.medianF2!).symbol,sym);
 }
 assert.equal(lpc(new Float32Array(10),12),null);
 const roots=polynomialRoots(Float64Array.from([1,-3,2]));const r=roots.map(z=>Math.round(z.re*1e6)/1e6).sort();assert.deepEqual(r,[1,2]);
 assert.equal(frameFormants(new Float32Array(480),SR),null);
});

test("FFT and spectrogram locate tone energy",()=>{
 const m=fftMagnitudes(tone(1000,512/SR));let best=0;for(let i=1;i<m.length;i++)if(m[i]>m[best])best=i;assert.equal(Math.round(best*SR/512),1000);
 const s=spectrogram(tone(2000,0.2),SR);assert.ok(s.frames.length>10);const f=s.frames[5];let k=0;for(let i=1;i<f.length;i++)if(f[i]>f[k])k=i;assert.ok(Math.abs(k*s.binHz-2000)<s.binHz*1.5);
});

test("transcript alignment distinguishes match, diacritic, substitution, deletion and insertion",()=>{
 const a=alignTranscript("Vous pouvez répéter ?","vous pouvez repeter",  "fr");assert.deepEqual(a.aligned.map(x=>x.op),["match","match","diacritic"]);
 const b=alignTranscript("Au revoir","au revoir mon ami","fr");assert.equal(b.aligned.filter(x=>x.op==="insert").length,2);
 const c=alignTranscript("Thank you","thank","en");assert.equal(c.aligned[1].op,"delete");assert.equal(c.errorRate,0.5);
 const d=alignTranscript("谢谢你","谢谢","zh");assert.equal(d.unit,"char");assert.equal(d.aligned.length,3);
 const e=alignTranscript("ありがとう","ありがとう。","ja");assert.equal(e.intelligibility,1);
 assert.equal(alignTranscript("","x","en").errorRate,null);
 const y=alignTranscript("Ẹ ṣé","e se","yo");assert.ok(y.aligned.every(x=>x.op==="diacritic"));
 const it=alignTranscript("Buongiorno","buon giorno","it");assert.equal(it.intelligibility,1);assert.equal(it.errorRate,2);
 assert.equal(characterErrorRate("Hola","Olga","es"),0.5);assert.equal(characterErrorRate("","x","es"),null);
});

test("recogniser hallucination loops are detected without flagging normal speech",()=>{
 for(const t of ["ae ae ae ae ae ae","तो दो दो दो दो दो दो","カタタタタタタタタタタタタ","حقا حقا حقا حقا حقا","the cat the cat the cat the cat"])assert.ok(isDegenerateTranscript(t),t);
 for(const t of ["Thank you.","ありがとうございます","Teşekkür ederim.","谢谢","no no no","Merci beaucoup, à bientôt !","haha"])assert.ok(!isDegenerateTranscript(t),t);
});

test("WAV encode/decode round-trip and resampling",()=>{
 const x=tone(300,0.1);const w=decodeWav(encodeWav(x,SR));assert.equal(w.sampleRate,SR);assert.equal(w.samples.length,x.length);assert.ok(Math.abs(w.samples[100]-x[100])<1e-3);
 const r=resampleLinear(tone(200,0.5),SR,8000);assert.equal(r.length,4000);assert.ok(Math.abs((yinPitch(r.subarray(0,400),8000)??0)-200)<3);
 assert.throws(()=>decodeWav(new Uint8Array(12)));
});

// Genuine external speech: espeak-ng output (a real formant/diphone synthesiser, not our generator).
// Skipped only where espeak-ng is absent; CI installs it for this suite.
let espeak=false;try{execFileSync("espeak-ng",["--version"],{stdio:"ignore"});espeak=true;}catch{}
test("espeak-ng speech: prosody, formants and voicing are measurable across languages",{skip:!espeak&&"espeak-ng not installed"},()=>{
 const dir=mkdtempSync(join(tmpdir(),"b4-espeak-"));
 try{
  const say=(voice:string,text:string,pitch="50")=>{const f=join(dir,voice+Math.random().toString(36).slice(2)+".wav");execFileSync("espeak-ng",["-v",voice,"-p",pitch,"-w",f,text]);const w=decodeWav(readFileSync(f));return resampleLinear(w.samples,w.sampleRate,SR);};
  for(const [voice,text] of [["en-gb","Could you repeat that please"],["fr-fr","Vous pouvez répéter"],["es","Muchas gracias"],["de","Auf Wiedersehen"],["ru","Здравствуйте, спасибо большое"],["sw","Asante sana"],["hi","धन्यवाद"],["ar","شكرا"],["tr","Teşekkür ederim"],["cmn","谢谢"]] as const){
   const p=prosodyProfile(say(voice,text),SR);
   assert.ok(p.speechSeconds>0.3,voice+" speech "+p.speechSeconds);assert.ok(p.voicedRatio>0.2,voice+" voiced "+p.voicedRatio);
   assert.ok(p.medianF0Hz!==null&&p.medianF0Hz>60&&p.medianF0Hz<300,voice+" f0 "+p.medianF0Hz);
  }
  // Pitch parameter shift must be reflected in measured F0 (higher espeak pitch -> higher median F0).
  const low=prosodyProfile(say("en-gb","Hello there, how are you","20"),SR).medianF0Hz!,high=prosodyProfile(say("en-gb","Hello there, how are you","80"),SR).medianF0Hz!;
  assert.ok(high>low*1.15,"pitch shift "+low+" -> "+high);
  // Sustained vowels from a real synthesiser land near their articulatory landmarks.
  const ee=formantTrack(say("en-gb","eeeeeeee"),SR),aa=formantTrack(say("en-gb","aaaaaah"),SR);
  assert.ok(ee.medianF2!>aa.medianF2!+300,"front vowel F2 "+ee.medianF2+" vs "+aa.medianF2);
  assert.ok(aa.medianF1!>ee.medianF1!+150,"open vowel F1 "+aa.medianF1+" vs "+ee.medianF1);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
