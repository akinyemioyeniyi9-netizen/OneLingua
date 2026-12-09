// Source metadata only. Do not reproduce protected descriptor prose.
// Council of Europe (2020), CEFR Companion Volume, ISBN 978-92-871-8621-8.
// The indexed page ranges come from its contents. Chapter 6 (signing) and appendices require separate reconciliation.
import type {Level} from "./learning.ts";
import type {Section} from "./curriculum-coverage.ts";
export const CEFR_PUBLICATION={url:"https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4",isbn:"978-92-871-8621-8",year:2020,rightsPage:4,rightsStatus:"written-permission-required-for-reproduction-or-translation",search:"https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors-search"} as const;
export const SOURCE_PAGE_RANGES:readonly (readonly [Section,number,number])[]=[["listening",48,52],["audiovisual",52,53],["reading",54,59],["reception-strategies",60,60],["spoken-production",62,65],["written-production",66,68],["production-strategies",69,70],["spoken-interaction",72,81],["written-interaction",82,83],["online-interaction",84,87],["interaction-strategies",88,89],["mediation-overall",91,92],["mediation-text",93,107],["mediation-concepts",109,113],["mediation-communication",114,116],["mediation-strategies",118,122],["pluricultural",124,125],["plurilingual",126,128],["linguistic-range",130,130],["vocabulary",131,132],["grammar",132,132],["phonology",133,135],["orthography",136,136],["sociolinguistic",136,137],["pragmatic",138,142]];
export const ADDITIONAL_SOURCE_RANGES=[{scope:"signing",from:143,to:170},{scope:"supplementary descriptors",from:259,to:268}] as const;
export const SOURCE_BANDS=["Pre-A1","A1","A2","A2+","B1","B1+","B2","B2+","C1","C2"] as const;
export type SourceBand=typeof SOURCE_BANDS[number];
export function parentLevel(band:SourceBand):Level{return band==="A2+"?"A2":band==="B1+"?"B1":band==="B2+"?"B2":band;}
export type CandidateLocator=Readonly<{id:string;section:Section;level:Level;page:number;scale:string;ordinal:number;band:SourceBand|"unreconciled";status:"located-unreviewed"}>;
// Visually counted on printed page 48; B2 has two table subrows whose band boundaries still need reconciliation.
const firstTable:readonly (readonly [Level,number])[]=[["Pre-A1",3],["A1",2],["A2",2],["B1",2],["B2",3],["C1",3],["C2",1]];
export const CANDIDATE_LOCATORS:readonly CandidateLocator[]=firstTable.flatMap(([level,n])=>Array.from({length:n},(_,i)=>({id:"cv2020-p48-oral-"+level+"-"+(i+1),section:"listening",level,page:48,scale:"oral-overall",ordinal:i+1,band:level==="B2"?"unreconciled":level,status:"located-unreviewed"})));
export function locatorIssues(rows:readonly CandidateLocator[]):string[]{
 const ids=new Set<string>(),positions=new Set<string>(),issues:string[]=[];
 for(const r of rows){const pos=[r.page,r.scale,r.level,r.ordinal].join(":");if(ids.has(r.id)||positions.has(pos)||!Number.isInteger(r.ordinal)||r.ordinal<1||!Number.isInteger(r.page)||!r.scale||!r.id||!SOURCE_PAGE_RANGES.some(([s,lo,hi])=>s===r.section&&r.page>=lo&&r.page<=hi)||(r.band!=="unreconciled"&&parentLevel(r.band)!==r.level)||r.status!=="located-unreviewed")issues.push("Invalid or duplicate source locator "+r.id);ids.add(r.id);positions.add(pos);}
 return issues;
}

// Observed official search-page groups on 9 December 2026. Metadata only; no descriptor prose.
// Search display counts are not official IDs, page locators, or unique reconciled inventory counts.
export const SEARCH_SAMPLE_GROUPS=[
 {section:"listening",band:"C2",scale:"live-audience",count:3},
 {section:"spoken-interaction",band:"A1",scale:"understanding-interlocutor",count:2},
 {section:"online-interaction",band:"A1",scale:"online-discussion",count:2},
 {section:"mediation-text",band:"A1",scale:"written-text-processing",count:2},
 {section:"linguistic-range",band:"Pre-A1",scale:"general-range",count:1},
 {section:"linguistic-range",band:"A1",scale:"general-range",count:2},
 {section:"reception-strategies",band:"A2",scale:"cues-inference",count:3}
] as const satisfies readonly {section:Section;band:SourceBand;scale:string;count:number}[];
export const SEARCH_SAMPLE_COUNT=SEARCH_SAMPLE_GROUPS.reduce((n,row)=>n+row.count,0);
