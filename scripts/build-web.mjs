// Generate the actual initial-course PDFs only during a private hosted build.
// CI exercises the wider representative PDF matrix separately.
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
function run(args){const p=spawnSync("pnpm",args,{stdio:"inherit",env:process.env,shell:false});if(p.error||p.status!==0)throw Error("Build step failed: "+args[0]);}
if(process.env.ONELINGUA_PREVIEW_MODE==="sponsor"){
 const out=fileURLToPath(new URL("../.hosted-draft-pdfs",import.meta.url));
 run(["exec","playwright","install","--only-shell","chromium"]);
 for(const level of ["Pre-A1","A1"])run(["curriculum:pdf","--out",out,"--pair","en-fr","--level",level]);
}
if(!process.argv.includes("--pdf-only"))run(["exec","next","build","apps/web"]);
