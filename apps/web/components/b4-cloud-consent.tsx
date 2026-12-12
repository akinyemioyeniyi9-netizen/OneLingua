"use client";
// Explicit, separate consent for sending learner text and learner audio to OneLingua's external AI
// providers. Off by default, held only in this page session, and revocable at any time.
import {createContext,useContext,useState,type ReactNode} from "react";
import type {CloudConsent} from "../lib/b4-cloud";
const Ctx=createContext<{consent:CloudConsent;set:(c:CloudConsent)=>void}>({consent:{text:false,audio:false},set:()=>{}});
export function useCloudConsent(){return useContext(Ctx).consent;}
export function CloudConsentProvider({children}:{children:ReactNode}){
 const [consent,set]=useState<CloudConsent>({text:false,audio:false});
 return <Ctx.Provider value={{consent,set}}>{children}</Ctx.Provider>;
}
export function CloudConsentPanel(){
 const {consent,set}=useContext(Ctx);
 return <article className="card form b4-cloud-consent" aria-labelledby="b4-cloud-consent-title">
  <h2 id="b4-cloud-consent-title">Cloud AI for speaking practice</h2>
  <p>OneLingua can use its cloud AI services (Groq and Google Gemini, chosen automatically) for faster, higher-quality conversation, corrections, explanations, speech recognition, pronunciation feedback and natural voices. Your text or recordings are then sent to those providers for processing. OneLingua does not store them, and you can switch this off at any time. Without consent, only on-device engines are used.</p>
  <label><input type="checkbox" checked={consent.text} onChange={e=>set({...consent,text:e.target.checked})}/> Send my typed text and conversation to OneLingua's cloud AI providers</label>
  <label><input type="checkbox" checked={consent.audio} onChange={e=>set({...consent,audio:e.target.checked})}/> Send my voice recordings to OneLingua's cloud AI providers for recognition and pronunciation feedback</label>
  <p><small>Research preview: AI output can be wrong and awards no proficiency credit. Do not include personal details in your practice.</small></p>
 </article>;
}
