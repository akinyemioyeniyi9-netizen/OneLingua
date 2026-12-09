"use client";
import {useEffect,useState,type MouseEvent} from "react";
import {CourseDraft} from "./course-draft";
import {MultilingualStarter} from "./multilingual-starter";
import {DraftPdfLinks} from "./draft-pdf-links";
import {CurriculumDesk} from "./curriculum-desk";
import {LANGUAGE_NAMES,type Preferences} from "../../../packages/domain/src/preferences";
import {VIEW_PATHS,type View} from "./website-routes";
type Nav=(view:View)=>(event:MouseEvent<HTMLAnchorElement>)=>void;
const areas=[{view:"learn",title:"Learn",detail:"Expressions and lesson activities",glyph:"▤"},{view:"study",title:"Study",detail:"Vocabulary, grammar, sounds and reading",glyph:"◇"},{view:"speak",title:"Speak",detail:"Reference audio and guided practice",glyph:"◉"},{view:"assess",title:"Assess",detail:"Practice and self-checks",glyph:"✓"},{view:"resources",title:"Resource library",detail:"Download study materials",glyph:"▥"},{view:"journey",title:"My Journey",detail:"Your recorded practice",glyph:"↗"}] as const;
export function isLearningView(view:View){return ["workspace","learn","study","speak","assess","resources","journey","admin"].includes(view);}
export function HostedLearning({view,prefs,accountId,nav}:{view:View;prefs:Preferences;accountId:string;nav:Nav}){
 const french=prefs.instructionLanguage==="en"&&prefs.targetLanguage==="fr"&&["Pre-A1","A1"].includes(prefs.level);
 const title=areas.find(a=>a.view===view)?.title??(view==="admin"?"Curriculum administration":"Your learning space");
 const pair=LANGUAGE_NAMES[prefs.targetLanguage]+" · "+prefs.level;
 const courseView=view==="assess"||view==="journey"||view==="speak"?view:"learn";
 const [mountedAdmin,setMountedAdmin]=useState(view==="admin");
 useEffect(()=>{if(view==="admin")setMountedAdmin(true);},[view]);
 return <div hidden={!isLearningView(view)} className="learner-pages">
  <div className="learner-page-heading"><p className="eyebrow">{view==="admin"?"Sponsor workspace":pair+" · "+LANGUAGE_NAMES[prefs.instructionLanguage]+" instruction"}</p><h1>{title}</h1><p className="muted">{view==="admin"?"Separate authoring area for controlled curriculum workflow tests.": "Private practice preview. Reviewed courses and proficiency credit are not yet available."}</p></div>
  <div hidden={view!=="workspace"}><article className="learner-feature"><div><p className="eyebrow">Your selected language</p><h2 lang={prefs.targetLanguage} dir="auto">{LANGUAGE_NAMES[prefs.targetLanguage]}</h2><p>{prefs.level} · {prefs.pace} minutes daily · {LANGUAGE_NAMES[prefs.instructionLanguage]} instruction</p><div className="actions"><a className="btn primary" href="/learn" onClick={nav("learn")}>Continue learning</a><a className="btn secondary" href="/onboarding" onClick={nav("onboard")}>Change preferences</a></div></div><div className="learner-orbit" aria-hidden="true"><span>{prefs.targetLanguage.toUpperCase()}</span></div></article><h2 className="learner-subtitle">Explore your learning space</h2><div className="learner-area-grid">{areas.map(area=><a className="learner-area card" key={area.view} href={VIEW_PATHS[area.view]} onClick={nav(area.view)}><span className="learner-area-glyph" aria-hidden="true">{area.glyph}</span><h3>{area.title}</h3><p>{area.detail}</p><span className="learner-area-arrow" aria-hidden="true">↗</span></a>)}</div><p className="learner-planned">Coming in later development: Pronounce · Immerse · Translate · Connect.</p></div>
  <div hidden={view!=="learn"&&view!=="study"}><MultilingualStarter key={prefs.instructionLanguage+"-"+prefs.targetLanguage+"-"+prefs.level} initialInstruction={prefs.instructionLanguage} initialTarget={prefs.targetLanguage} initialLevel={prefs.level} fixedSelection mode={view==="study"?"study":"learn"} pdfAvailable={false}/></div>
  {french&&<div hidden={!["learn","speak","assess","journey"].includes(view)}><CourseDraft key={accountId} accountId={accountId} offlineAvailable mode={courseView} hosted/></div>}
  {!french&&<div hidden={!["speak","assess","journey"].includes(view)}><article className="card learner-notice"><h2>{view==="journey"?"Practice records":view==="speak"?"Guided speaking": "Structured assessments"}</h2><p>The versioned course, persistent scoring and offline/audio practice are currently implemented only for French through English at Pre-A1/A1. Your selected language has starter and study materials; those do not award proficiency credit or persistent course scores.</p><div className="actions"><a href="/learn" onClick={nav("learn")} className="btn primary">Return to your practice</a><a href="/onboarding" onClick={nav("onboard")} className="btn secondary">Change learning preferences</a></div></article></div>}
  <div hidden={view!=="resources"} className="card learner-resource-library"><DraftPdfLinks instruction={prefs.instructionLanguage} target={prefs.targetLanguage} level={prefs.level}/></div>
  {mountedAdmin&&<div hidden={view!=="admin"}><CurriculumDesk accountId={accountId}/></div>}
 </div>;
}
