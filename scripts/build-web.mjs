// Generate the actual initial-course PDFs only during a private hosted build.
// CI exercises the wider representative PDF matrix separately.
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {mkdirSync,writeFileSync,readdirSync} from "node:fs";
import {resolve} from "node:path";
function run(args){const p=spawnSync("pnpm",args,{stdio:"inherit",env:process.env,shell:false});if(p.error||p.status!==0)throw Error("Build step failed: "+args[0]);}
if(process.env.ONELINGUA_PREVIEW_MODE==="sponsor"){
 const out=fileURLToPath(new URL("../.hosted-draft-pdfs",import.meta.url));
 const fontDir=fileURLToPath(new URL("../.hosted-fonts",import.meta.url));
 const families=["Noto Sans CJK JP","Noto Sans CJK SC","Noto Sans CJK KR"];
 const available=()=>families.every(f=>{const r=spawnSync("fc-match",["-f","%{family}",f],{encoding:"utf8",env:process.env});return r.status===0&&r.stdout.includes(f);});
 if(!available()){
  mkdirSync(fontDir,{recursive:true});
  const result=spawnSync("apt-get",["download","fonts-noto-cjk"],{cwd:fontDir,stdio:"inherit",env:process.env});if(result.error||result.status!==0)throw Error("CJK fonts unavailable");
  const deb=readdirSync(fontDir).find(f=>/^fonts-noto-cjk_.*\.deb$/.test(f));if(!deb)throw Error("CJK package unavailable");
  const extracted=spawnSync("dpkg-deb",["-x",resolve(fontDir,deb),fontDir],{stdio:"inherit"});if(extracted.status!==0)throw Error("CJK font extraction failed");
  const config=resolve(fontDir,"fonts.conf");
  writeFileSync(config,'<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd"><fontconfig><include>/etc/fonts/fonts.conf</include><dir prefix="relative">usr/share/fonts/opentype/noto</dir></fontconfig>');
  process.env.FONTCONFIG_FILE=config;
  if(!available())throw Error("Required CJK fonts not verified");
 }
 run(["exec","playwright","install","--only-shell","chromium"]);
 for(const level of ["Pre-A1","A1"])run(["curriculum:pdf","--out",out,"--pair","en-fr","--level",level]);
}
if(!process.argv.includes("--pdf-only"))run(["exec","next","build","apps/web"]);
