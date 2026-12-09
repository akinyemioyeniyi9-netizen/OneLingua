// Generate the actual initial-course PDFs only during a private hosted build.
// CI exercises the wider representative PDF matrix separately.
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
function run(args){const p=spawnSync("pnpm",args,{stdio:"inherit",env:process.env,shell:false});if(p.error||p.status!==0)throw Error("Build step failed: "+args[0]);}
if(process.env.ONELINGUA_PREVIEW_MODE==="sponsor"){
 const out=fileURLToPath(new URL("../.hosted-draft-pdfs",import.meta.url));
 const fontDir=fileURLToPath(new URL("../.hosted-fonts",import.meta.url));
 const families=["Noto Sans CJK JP","Noto Sans CJK SC","Noto Sans CJK KR"];
 const available=()=>families.every(f=>{const r=spawnSync("fc-match",["-f","%{family}",f],{encoding:"utf8",env:process.env});return r.status===0&&r.stdout.includes(f);});
 if(!available()||process.env.ONELINGUA_VERIFY_FONT_BOOTSTRAP==="1"){
  mkdirSync(fontDir,{recursive:true});
  // Pinned official Debian package; no root access or local apt index required.
  const deb="fonts-noto-cjk_20220127+repack1-1_all.deb";
  const destination=resolve(fontDir,deb);
  const download=spawnSync("curl",["--fail","--location","--retry","2","--connect-timeout","15","--max-time","180","--proto","=https","--output",destination,"https://deb.debian.org/debian/pool/main/f/fonts-noto-cjk/"+deb],{stdio:"inherit"});
  if(download.status!==0)throw Error("CJK font download failed");
  const bytes=readFileSync(destination);
  if(bytes.length!==56547048||createHash("sha256").update(bytes).digest("hex")!=="4a2515eb6db3978b897fef9709ed0d2b1f4c6c4df4d83d6c4ef65f71f1b1f502")throw Error("CJK font package integrity mismatch");
  const extracted=spawnSync("dpkg-deb",["-x",resolve(fontDir,deb),fontDir],{stdio:"inherit"});if(extracted.status!==0)throw Error("CJK font extraction failed");
  const config=resolve(fontDir,"fonts.conf");
  writeFileSync(config,'<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd"><fontconfig><include>/etc/fonts/fonts.conf</include><dir prefix="relative">usr/share/fonts/opentype/noto</dir></fontconfig>');
  process.env.FONTCONFIG_FILE=config;
  if(!available())throw Error("Required CJK fonts not verified");
  console.log("HOSTED_CJK_FONTS_READY: pinned package and JP/SC/KR families verified");
 }
 run(["exec","playwright","install","--only-shell","chromium"]);
 for(const level of ["Pre-A1","A1"])run(["curriculum:pdf","--out",out,"--pair","en-fr","--level",level]);
}
if(!process.argv.includes("--pdf-only"))run(["exec","next","build","apps/web"]);
