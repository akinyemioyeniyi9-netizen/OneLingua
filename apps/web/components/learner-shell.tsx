"use client";
import {useEffect,useRef,useState,type ReactNode,type MouseEvent} from "react";
import Image from "next/image";
import {LANGUAGE_NAMES,type Preferences} from "../../../packages/domain/src/preferences";
import {VIEW_PATHS,type View} from "./website-routes";
import {LearnerIcon} from "./learner-icon";
type Entry={view:View;label:string};
const items:Entry[]=[
 {view:"workspace",label:"Overview"},{view:"learn",label:"Learn"},{view:"study",label:"Study"},{view:"speak",label:"Speak"},{view:"assess",label:"Assess"},{view:"resources",label:"Resources"},{view:"journey",label:"My Journey"},{view:"discover",label:"Discover"},{view:"onboard",label:"Learning preferences"},{view:"settings",label:"Settings"}
];
type Nav=(view:View)=>(event:MouseEvent<HTMLAnchorElement>)=>void;
export function LearnerShell({view,prefs,handle,nav,onSignout,children,mainRef}:{view:View;prefs:Preferences;handle:string;nav:Nav;onSignout:()=>void;children:ReactNode;mainRef:React.RefObject<HTMLElement|null>}){
 const [compact,setCompact]=useState(false);const drawer=useRef<HTMLDialogElement>(null),menu=useRef<HTMLButtonElement>(null);
 useEffect(()=>{try{setCompact(localStorage.getItem("ol-sidebar-compact")==="true");}catch{}},[]);
 function toggle(){setCompact(v=>{try{localStorage.setItem("ol-sidebar-compact",String(!v));}catch{}return !v;});}
 function close(){if(drawer.current?.open)drawer.current.close();}
 useEffect(()=>{close();},[view]);
 useEffect(()=>{const m=matchMedia("(min-width: 801px)");const changed=()=>{if(m.matches)close();};m.addEventListener("change",changed);return()=>m.removeEventListener("change",changed);},[]);
 function links(mobile=false){return <><div className="learner-nav-label">Learning space</div>{items.map(item=><a key={item.view} href={VIEW_PATHS[item.view]} onClick={e=>{nav(item.view)(e);if(mobile)close();}} aria-current={view===item.view?"page":undefined} aria-label={item.label} title={item.label}><LearnerIcon name={item.view} className="learner-icon"/><span className="learner-nav-text">{item.label}</span></a>)}<div className="learner-nav-label">Administration</div><a href="/admin" onClick={e=>{nav("admin")(e);if(mobile)close();}} aria-current={view==="admin"?"page":undefined} aria-label="Curriculum administration" title="Curriculum administration"><LearnerIcon name="admin" className="learner-icon"/><span className="learner-nav-text">Administration</span></a><a href="/" onClick={nav("home")} aria-label="Website home" title="Website home"><LearnerIcon name="home" className="learner-icon"/><span className="learner-nav-text">Website home</span></a></>;}
 return <div className="learner-shell" data-collapsed={compact}>
  <header className="learner-header"><div className="learner-header-start"><button ref={menu} className="icon-btn learner-menu" aria-label="Open navigation" aria-haspopup="dialog" onClick={()=>drawer.current?.showModal()}><LearnerIcon name="menu"/></button><a className="brand" href="/" onClick={nav("home")} aria-label="OneLingua home"><Image src="/brand/v5/logo-transparent-light.svg" width={1628} height={480} unoptimized sizes="222px" alt="OneLingua. One world. Every language."/></a></div><div className="learner-header-end"><a className="learner-language" href="/onboarding" onClick={nav("onboard")} aria-label="Change learning language"><span lang={prefs.targetLanguage} dir="auto">{LANGUAGE_NAMES[prefs.targetLanguage]}</span><small>{prefs.level} · Change</small></a><a className="learner-profile" href="/settings" onClick={nav("settings")} aria-label="Profile and settings" title={handle}><span aria-hidden="true">S</span><span className="learner-profile-name">Sponsor</span></a><button className="btn secondary small" onClick={onSignout}>Sign out</button></div></header>
  <aside className="learner-sidebar" aria-label="Learner sidebar"><button className="icon-btn learner-collapse" onClick={toggle} aria-expanded={!compact} aria-label={compact?"Expand sidebar":"Collapse sidebar"}><LearnerIcon name={compact?"expand":"collapse"}/><span className="learner-nav-text">{compact?"":"Collapse"}</span></button><nav aria-label="Learner navigation">{links()}</nav><p className="learner-sidebar-note learner-nav-text">Private development access</p></aside>
  <main ref={mainRef} id="main-content" tabIndex={-1} className="learner-main"><div className="learner-content">{children}<footer className="learner-footer">OneLingua · One world. Every language. <span>Private development preview</span></footer></div></main>
  <nav className="learner-bottom" aria-label="Essential navigation">{items.filter(i=>["workspace","learn","resources","journey"].includes(i.view)).map(item=><a key={item.view} href={VIEW_PATHS[item.view]} onClick={nav(item.view)} aria-current={view===item.view?"page":undefined}><LearnerIcon name={item.view} className="learner-icon"/>{item.view==="journey"?"Journey":item.label}</a>)}</nav>
  <dialog ref={drawer} className="learner-drawer" aria-label="Learner navigation menu" onClose={()=>{if(matchMedia("(max-width: 800px)").matches)menu.current?.focus();}}><div className="learner-drawer-head"><strong>Learning space</strong><button className="icon-btn" aria-label="Close navigation" onClick={close}><LearnerIcon name="close"/></button></div><nav aria-label="Mobile learner navigation">{links(true)}</nav></dialog>
 </div>;
}
