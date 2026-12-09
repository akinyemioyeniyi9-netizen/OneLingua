// Read-only local audit. No network, writes, publication or implied trust in imported files.
import {readFileSync} from "node:fs";
import {MASTER_SLOTS,compose,contentIssues,type Master,type Localisation} from "../packages/domain/src/production-model.ts";
import {LANGUAGES,LEVELS,parsePair} from "../packages/domain/src/learning.ts";
import {REQUIRED_TRACKS,OFFICIAL_INVENTORY,inventoryIssues,type DescriptorInventory} from "../packages/domain/src/curriculum-coverage.ts";
import {targetStarterMaster,directedStarterLocalisation} from "../packages/domain/src/multilingual-starters.ts";
import {readingMaster,readingLocalisation} from "../packages/domain/src/context-reading.ts";
import {everydayMaster,everydayLocalisation} from "../packages/domain/src/everyday-production.ts";
import {LANGUAGE_REFERENCE_LEADS} from "../packages/domain/src/language-reference-register.ts";
const args=process.argv.slice(2),inputIndex=args.indexOf("--input"),inputPath=inputIndex>=0?args[inputIndex+1]:null;
if(inputIndex>=0&&(!inputPath||inputPath.startsWith("--")))throw Error("Use --input PATH");
const builtInMasters=LANGUAGES.flatMap(l=>[targetStarterMaster(l),everydayMaster(l),readingMaster(l),readingMaster(l,"B1")]),builtInLocalisations=REQUIRED_TRACKS.filter(t=>t.level==="Pre-A1"||t.level==="A1"||t.level==="A2"||t.level==="B1").map(t=>t.level==="Pre-A1"?directedStarterLocalisation(t.pair):t.level==="A1"?everydayLocalisation(t.pair):readingLocalisation(t.pair,t.level==="B1"?"B1":"A2"));
if(args.includes("--template")){
 if(inputPath)throw Error("Choose --template or --input, not both");
 console.log(JSON.stringify({masters:[builtInMasters[0]],localisations:[builtInLocalisations.find(l=>l.pair.target===builtInMasters[0].target)],inventory:null},null,2)); 
}else{
 const imported:unknown=inputPath?JSON.parse(readFileSync(inputPath,"utf8")):null;
 type Input={masters:Master[];localisations:Localisation[];inventory:DescriptorInventory|null};
 function parseInput(v:unknown):Input {
  if(!v||typeof v!=="object"||Array.isArray(v))throw Error("Authoring input must be an object");
  const o=v as Record<string,unknown>;
  if(!Array.isArray(o.masters)||!Array.isArray(o.localisations)||!(o.inventory===null||typeof o.inventory==="object"))throw Error("Expected masters, localisations and inventory");
  const result=o as unknown as Input;
  // A full report must never silently ignore duplicate or invalid slots.
  for(const m of result.masters)if(!m||!LANGUAGES.includes(m.target)||!LEVELS.includes(m.level)||!Array.isArray(m.items))throw Error("Invalid master record");
  for(const l of result.localisations)if(!l||!l.pair||!parsePair(l.pair.instruction,l.pair.target)||!LEVELS.includes(l.level)||!Array.isArray(l.items))throw Error("Invalid localisation record");
  if(new Set(result.masters.map(m=>m.target+":"+m.level)).size!==result.masters.length)throw Error("Duplicate master slot");
  if(new Set(result.localisations.map(l=>l.pair.instruction+"-"+l.pair.target+":"+l.level)).size!==result.localisations.length)throw Error("Duplicate localisation slot");
  return result;
 }
 const data=inputPath?parseInput(imported):{masters:builtInMasters,localisations:builtInLocalisations,inventory:OFFICIAL_INVENTORY};
 const issues=inventoryIssues(data.inventory);
 const slots=MASTER_SLOTS.map(s=>({key:s.key,authored:data.masters.some(m=>m.target===s.target&&m.level===s.level)}));
 const tracks=REQUIRED_TRACKS.map(t=>{
  const master=data.masters.find(m=>m.target===t.pair.target&&m.level===t.level);
  const local=data.localisations.find(l=>l.pair.instruction===t.pair.instruction&&l.pair.target===t.pair.target&&l.level===t.level);
  if(!master||!local)return {key:t.key,composed:false,contentReady:false,issues:[...(!master?["Master missing"]:[]),...(!local?["Directed localisation missing"]:[])]};
  const candidate=compose(master,local),gaps=contentIssues(master,local,data.inventory);
  return {key:t.key,composed:!!candidate,contentReady:!!candidate&&gaps.length===0,issues:gaps};
 });
 const report={source:inputPath?"untrusted-local-authoring-input":"repository-starter-baseline",inventoryIssues:issues,masterSlots:slots.length,masterDrafts:slots.filter(s=>s.authored).length,requiredTracks:tracks.length,composedDraftTracks:tracks.filter(t=>t.composed).length,contentPolicyReadyTracks:tracks.filter(t=>t.contentReady).length,otherExistingDrafts:inputPath?[]:["en-fr:Pre-A1/A1 extended foundations; already counted as tracks"],verifiedCompleteTracks:0,reviewTrust:"No verified release registry connected",referenceLeads:LANGUAGE_REFERENCE_LEADS,slots,tracks};
 console.log(JSON.stringify(report,null,2));
 if(args.includes("--require-complete"))process.exitCode=1; // only a trusted release registry may clear global completion; none is connected.
}
