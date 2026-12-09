// ONE-005/006 global coverage register. Original internal taxonomy, not the official descriptor corpus.
// Source: Council of Europe CEFR Companion Volume (2020), official descriptor index/search.
// Every applicable individual descriptor must be inventoried and independently reconciled before coverage can pass.
import {LANGUAGES,LEVELS,parsePair,pairId,publicationEligible,type Language,type Level,type Pair,type Curriculum,type ReviewEvidence} from "./learning.ts";
export const FRAMEWORK_SOURCE="https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors";
export const FRAMEWORK_EDITION="CEFR-CV-2020";
export const COVERAGE_SECTIONS=[
 "listening","audiovisual","reading","spoken-production","written-production","spoken-interaction","written-interaction",
 "online-interaction","mediation-overall","mediation-text","mediation-concepts","mediation-communication",
 "reception-strategies","production-strategies","interaction-strategies","mediation-strategies",
 "linguistic-range","vocabulary","grammar","phonology","orthography","sociolinguistic","pragmatic",
 "plurilingual","pluricultural"
] as const;
export type Section=typeof COVERAGE_SECTIONS[number];
export const LANGUAGE_PROFILES:Readonly<Record<Language,{script:string;reviewFocus:readonly string[]}>>={
 en:{script:"Latin",reviewFocus:["regional varieties","spelling conventions","stress and connected speech"]},
 fr:{script:"Latin",reviewFocus:["gender and agreement","register","liaison and nasal vowels"]},
 es:{script:"Latin",reviewFocus:["regional address forms","verb forms","stress and accent marks"]},
 de:{script:"Latin",reviewFocus:["case","word order","gender and compounds"]},
 pt:{script:"Latin",reviewFocus:["Brazilian and European variants","pronouns","nasal vowels"]},
 it:{script:"Latin",reviewFocus:["agreement","clitics","consonant length"]},
 zh:{script:"Han",reviewFocus:["script variant","tone","characters and reading system","measure words"]},
 ja:{script:"Han, Hiragana, Katakana",reviewFocus:["script sequencing","register","particles and pitch accent"]},
 ko:{script:"Hangul",reviewFocus:["letter blocks","speech levels","particles and sound changes"]},
 ar:{script:"Arabic, RTL",reviewFocus:["standard and spoken varieties","script shaping","vowel marks and morphology"]},
 hi:{script:"Devanagari",reviewFocus:["vowel signs and conjuncts","gender and postpositions","aspiration"]},
 yo:{script:"Latin with tone marks",reviewFocus:["tone and underdots","register","dialect and orthography"]},
 sw:{script:"Latin",reviewFocus:["noun classes","agreement","verb morphology and varieties"]},
 ha:{script:"Latin; Ajami where approved",reviewFocus:["tone and vowel length","orthographic choice","gender and varieties"]},
 ig:{script:"Latin with tone marks",reviewFocus:["tone and underdots","dialect and standard variety","verb constructions"]},
 ru:{script:"Cyrillic",reviewFocus:["case","verbal aspect","stress and palatalisation"]},
 tr:{script:"Latin",reviewFocus:["vowel harmony","suffixes","word order"]},
 nl:{script:"Latin",reviewFocus:["regional varieties","word order","vowel distinctions"]},
 pl:{script:"Latin",reviewFocus:["case and aspect","diacritics","consonant distinctions"]},
 ro:{script:"Latin",reviewFocus:["diacritics","definiteness and agreement","case and verb forms"]}
};
export function trackKey(pair:Pair,level:Level){return pairId(pair)+":"+level;}
export const REQUIRED_TRACKS=LANGUAGES.flatMap(instruction=>LANGUAGES.flatMap(target=>{const pair=parsePair(instruction,target);return pair?LEVELS.map(level=>({key:trackKey(pair,level),pair,level})):[];}));
// Descriptor IDs must identify individual official descriptors, not only categories; use source locators and original summaries.
export type Descriptor=Readonly<{id:string;level:Level;section:Section;sourceLocator:string}>;
export type DescriptorInventory=Readonly<{edition:string;version:string;source:string;completeReviewRef:string;rightsRef:string;descriptors:readonly Descriptor[];levelSections:readonly {level:Level;section:Section;status:"applicable"|"no-descriptor";reviewRef:string}[]}>;
export type CoverageLink=Readonly<{descriptorId:string;lessonId:string;objectiveId:string;activityId:string;assessmentRef:string;transferRef:string;reviewRef:string;status:"validated"|"draft"}>;
export type TrackEvidence=Readonly<{key:string;curriculumId:string;version:string;inventoryVersion:string;links:readonly CoverageLink[];languageProfileReviewRef:string;pairReviewRef:string;rightsRef:string}>;
export const OFFICIAL_INVENTORY:DescriptorInventory|null=null; // No rights-cleared, reconciled descriptor corpus supplied; fail closed.
export const TRACK_EVIDENCE:readonly TrackEvidence[]=Object.freeze([]); // Draft French activities are not verified descriptor coverage.
const valid=(v:unknown):v is string=>typeof v==="string"&&v.trim().length>0;
export function inventoryIssues(inventory:DescriptorInventory|null):string[]{
 if(!inventory)return ["Official individual descriptor inventory missing"];
 const issues:string[]=[];
 if(inventory.edition!==FRAMEWORK_EDITION||inventory.source!==FRAMEWORK_SOURCE||!valid(inventory.version)||!valid(inventory.completeReviewRef)||!valid(inventory.rightsRef))issues.push("Unverified inventory source, edition, rights or reconciliation");
 const seen=new Set<string>(),sections=new Map<string,DescriptorInventory["levelSections"][number]>();
 for(const row of inventory.levelSections){const key=row.level+":"+row.section;if(!LEVELS.includes(row.level)||!COVERAGE_SECTIONS.includes(row.section)||sections.has(key)||!valid(row.reviewRef)||!["applicable","no-descriptor"].includes(row.status))issues.push("Invalid or duplicate level-section disposition: "+key);sections.set(key,row);}
 for(const d of inventory.descriptors){const key=d.level+":"+d.section;if(!valid(d.id)||seen.has(d.id)||!LEVELS.includes(d.level)||!COVERAGE_SECTIONS.includes(d.section)||!valid(d.sourceLocator)||sections.get(key)?.status!=="applicable")issues.push("Invalid or duplicate descriptor: "+d.id);seen.add(d.id);}
 for(const level of LEVELS)for(const section of COVERAGE_SECTIONS){const key=level+":"+section,row=sections.get(key);if(!row)issues.push("Missing section disposition: "+key);else if(row.status==="applicable"&&!inventory.descriptors.some(d=>d.level===level&&d.section===section))issues.push("Missing descriptors: "+key);}
 for(const level of LEVELS)if(!inventory.descriptors.some(d=>d.level===level))issues.push("Empty level inventory: "+level);
 return issues;
}
export function auditTrack(course:Curriculum,inventory:DescriptorInventory|null,evidence:TrackEvidence|null){
 const issues=inventoryIssues(inventory),missing:string[]=[];
 if(!parsePair(course.pair.instruction,course.pair.target)||!LEVELS.includes(course.level))issues.push("Invalid pair or level");
 if(!inventory||!evidence)return {complete:false,issues:[...issues,"Track-specific validated coverage evidence missing"],missing,required:inventory?.descriptors.filter(d=>d.level===course.level).length??null,validated:0};
 if(evidence.key!==trackKey(course.pair,course.level)||evidence.curriculumId!==course.id||evidence.version!==course.version||evidence.inventoryVersion!==inventory.version||![evidence.languageProfileReviewRef,evidence.pairReviewRef,evidence.rightsRef].every(valid))issues.push("Track review, language profile, rights or version mismatch");
 const lessons=course.modules.flatMap(m=>m.units.flatMap(u=>u.lessons));
 const required=inventory.descriptors.filter(d=>d.level===course.level),requiredIds=new Set(required.map(d=>d.id)),validated=new Set<string>();
 const seen=new Set<string>();
 for(const link of evidence.links){
  const key=[link.descriptorId,link.lessonId,link.objectiveId,link.activityId].join(":");
  const lesson=lessons.find(l=>l.id===link.lessonId),objective=lesson?.objectives.find(o=>o.id===link.objectiveId);
  const activity=lesson?.activities.find(a=>a.id===link.activityId&&a.objectiveId===link.objectiveId);
  if(seen.has(key)||!requiredIds.has(link.descriptorId)||!objective||!activity||link.status!=="validated"||![link.assessmentRef,link.transferRef,link.reviewRef].every(valid)){issues.push("Invalid or unvalidated mapping: "+key);continue;}
  seen.add(key);validated.add(link.descriptorId);
 }
 for(const d of required)if(!validated.has(d.id))missing.push(d.id);
 return {complete:issues.length===0&&missing.length===0&&required.length>0,issues,missing,required:required.length,validated:validated.size};
}
// Trusted server-owned evidence only. Passing structural/rubric tests is insufficient for publication.
export function completePublicationEligible(course:Curriculum,review:ReviewEvidence|null,approvedPairs:ReadonlySet<string>,inventory:DescriptorInventory|null=OFFICIAL_INVENTORY,coverage:TrackEvidence|null=null):boolean{
 return publicationEligible(course,review,approvedPairs)&&auditTrack(course,inventory,coverage).complete;
}
export function globalCoverageSummary(){
 const verified=REQUIRED_TRACKS.filter(t=>TRACK_EVIDENCE.some(e=>e.key===t.key)); // evidence records alone are not a passed audit
 return {languages:LANGUAGES.length,directedPairs:LANGUAGES.length*(LANGUAGES.length-1),levels:LEVELS.length,requiredTracks:REQUIRED_TRACKS.length,inventoryReady:inventoryIssues(OFFICIAL_INVENTORY).length===0,tracksWithEvidence:verified.length,completeTracks:0}; // no released, verified curricula currently wired
}
