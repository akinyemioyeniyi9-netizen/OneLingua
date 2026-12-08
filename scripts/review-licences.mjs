import {readFileSync,writeFileSync,readdirSync,existsSync} from "node:fs";
import {join} from "node:path";
// Inventory installed package manifests rather than trusting a group count.
// This is a local fixture use review, not permission to redistribute packages.
const inventory=JSON.parse(readFileSync(process.argv[2],"utf8"));
if(!Object.keys(inventory).length)throw Error("Empty pnpm licence inventory");
const root="node_modules/.pnpm", packages=new Map();
for(const entry of readdirSync(root,{withFileTypes:true})){
 if(!entry.isDirectory())continue;
 const mods=join(root,entry.name,"node_modules");
 if(!existsSync(mods))continue;
 for(const name of readdirSync(mods)){
  const candidates=name.startsWith("@")?readdirSync(join(mods,name)).map(x=>join(mods,name,x)): [join(mods,name)];
  for(const dir of candidates){
   const file=join(dir,"package.json");
   if(!existsSync(file))continue;
   const p=JSON.parse(readFileSync(file,"utf8"));
   if(typeof p.name!=="string"||typeof p.version!=="string")continue;
   packages.set(p.name+"@"+p.version,{name:p.name,version:p.version,licence:p.license??null});
  }
 }
}
const allowed=new Set(["MIT","ISC","Apache-2.0","BSD-2-Clause","BSD-3-Clause","0BSD","MPL-2.0","LGPL-3.0-or-later","LGPL-3.0-only","CC-BY-4.0","(MIT OR Apache-2.0)","MIT OR Apache-2.0"]);
const entries=[...packages.values()].sort((a,b)=>(a.name+"@"+a.version).localeCompare(b.name+"@"+b.version));
const unexpected=entries.filter(p=>!allowed.has(p.licence));
const report={purpose:"local fixture use only; redistribution requires separate review",groups:Object.keys(inventory).sort(),packages:entries,unexpected};
writeFileSync("test-results/b1-licence-review.json",JSON.stringify(report,null,2)+"\n");
console.log("B1_LICENCE_REVIEW "+JSON.stringify(report));
if(!entries.length||unexpected.length)throw Error("Missing or unreviewed licence metadata: "+JSON.stringify(unexpected));
