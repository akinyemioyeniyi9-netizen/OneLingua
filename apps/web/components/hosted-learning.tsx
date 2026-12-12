"use client";
import {type MouseEvent} from "react";
import {B4Dialogue} from "./b4-dialogue";
import {CourseDraft} from "./course-draft";
import {MultilingualStarter} from "./multilingual-starter";
import {DraftPdfLinks} from "./draft-pdf-links";
import {CurriculumDesk} from "./curriculum-desk";
import {AiAdministration} from "./ai-admin";
import {LANGUAGES,LANGUAGE_NAMES,type Preferences} from "../../../packages/domain/src/preferences";
import {VIEW_PATHS,type View} from "./website-routes";
import {LearnerIcon} from "./learner-icon";
type Nav=(view:View)=>(event:MouseEvent<HTMLAnchorElement>)=>void;
const areas=[{view:"learn",title:"Learn",detail:"Expressions and lesson activities"},{view:"study",title:"Study",detail:"Vocabulary, grammar, sounds and reading"},{view:"speak",title:"Speak",detail:"Reference audio and guided practice"},{view:"assess",title:"Assess",detail:"Practice and self-checks"},{view:"resources",title:"Resource library",detail:"Download study materials"},{view:"journey",title:"My Journey",detail:"Your recorded practice"}] as const;
export function isLearningView(view:View){return ["workspace","learn","study","speak","assess","resources","journey","admin"].includes(view);}
export function HostedLearning({view,prefs,accountId,nav}:{view:View;prefs:Preferences;accountId:string;nav:Nav}){
 const destinationIndex=LANGUAGES.indexOf(prefs.targetLanguage);
 const french=prefs.instructionLanguage==="en"&&prefs.targetLanguage==="fr"&&["Pre-A1","A1"].includes(prefs.level);
 const title=areas.find(a=>a.view===view)?.title??(view==="admin"?"Curriculum administration":"Your learning space");
 const pair=LANGUAGE_NAMES[prefs.targetLanguage]+" · "+prefs.level;
 const courseView=view==="assess"||view==="journey"||view==="speak"?view:"learn";
 
 return <div hidden={!isLearningView(view)} className="learner-pages">
  <div className="learner-page-heading"><p className="eyebrow">{view==="admin"?"Sponsor workspace":pair+" · "+LANGUAGE_NAMES[prefs.instructionLanguage]+" instruction"}</p><h1>{title}</h1><p className="muted">{view==="admin"?"Curriculum workflow tests and AI and Speech Intelligence Management.": "Private practice preview. Reviewed courses and proficiency credit are not yet available."}</p></div>
  <div hidden={view!=="workspace"}><article className="learner-feature"><div><p className="eyebrow">Your selected language</p><h2 lang={prefs.targetLanguage} dir="auto">{LANGUAGE_NAMES[prefs.targetLanguage]}</h2><p>{prefs.level} · {prefs.pace} minutes daily · {LANGUAGE_NAMES[prefs.instructionLanguage]} instruction</p><div className="actions"><a className="btn primary" href="/learn" onClick={nav("learn")}>Continue learning</a><a className="btn secondary" href="/onboarding" onClick={nav("onboard")}>Change preferences</a></div></div><div className="learner-orbit" aria-hidden="true" data-destination={destinationIndex} style={{backgroundPosition:`${destinationIndex%5*25}% ${Math.floor(destinationIndex/5)*100/3}%`}}><span>{prefs.targetLanguage.toUpperCase()}</span></div></article><h2 className="learner-subtitle">Explore your learning space</h2><div className="learner-area-grid">{areas.map(area=><a className="learner-area card" key={area.view} href={VIEW_PATHS[area.view]} onClick={nav(area.view)}><LearnerIcon name={area.view} className="learner-area-glyph"/><h3>{area.title}</h3><p>{area.detail}</p><LearnerIcon name="arrow" className="learner-area-arrow"/></a>)}</div><p className="learner-planned">Not yet available: full pronunciation training · immersive experiences · translation · community features.</p></div>
  <div hidden={view!=="learn"&&view!=="study"}><MultilingualStarter key={prefs.instructionLanguage+"-"+prefs.targetLanguage+"-"+prefs.level} initialInstruction={prefs.instructionLanguage} initialTarget={prefs.targetLanguage} initialLevel={prefs.level} fixedSelection mode={view==="study"?"study":"learn"} pdfAvailable={false}/></div>
  {french&&<div hidden={!["learn","speak","assess","journey"].includes(view)}><CourseDraft key={accountId+"-"+prefs.level} accountId={accountId} offlineAvailable mode={courseView} hosted selectedLevel={prefs.level==="A1"?"A1":"Pre-A1"}/></div>}
  {!french&&<div hidden={!["speak","assess","journey"].includes(view)}><article className="card learner-notice"><h2>{view==="journey"?"Practice records":view==="speak"?"Guided speaking": "Structured assessments"}</h2><p>The versioned course, persistent scoring and offline/audio practice are currently implemented only for French through English at Pre-A1/A1. Your selected language has starter and study materials; those do not award proficiency credit or persistent course scores.</p><div className="actions"><a href="/learn" onClick={nav("learn")} className="btn primary">Return to your practice</a><a href="/onboarding" onClick={nav("onboard")} className="btn secondary">Change learning preferences</a></div></article></div>}
  {view==="speak"&&<B4Dialogue key={accountId+"-"+prefs.instructionLanguage+"-"+prefs.targetLanguage} pair={prefs.instructionLanguage+"-"+prefs.targetLanguage} level={prefs.level}/>}
  {view==="resources"&&<div className="card learner-resource-library"><DraftPdfLinks instruction={prefs.instructionLanguage} target={prefs.targetLanguage} level={prefs.level}/></div>}
  {view==="admin"&&<><CurriculumDesk accountId={accountId}/><AiAdministration/></>}
 </div>;
}
