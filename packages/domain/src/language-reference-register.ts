import type {Language} from "./learning.ts";
// Discovery, not source ingestion, CEFR equivalence or permission. Council of Europe RLD list checked 2026-12-09.
export const RLD_DIRECTORY="https://www.coe.int/en/web/common-european-framework-reference-languages/reference-level-descriptions-rlds-developed-so-far";
type ReferenceLead=Readonly<{status:"listed-rld"|"research-required";label:string;url:string|null;scope:string}>;
export const LANGUAGE_REFERENCE_LEADS:Readonly<Record<Language,ReferenceLead>>={
 en:{status:"listed-rld",label:"English Profile",url:"https://www.englishprofile.org/",scope:"Level-specific availability and rights to verify"},
 fr:{status:"listed-rld",label:"Didier French reference levels",url:RLD_DIRECTORY,scope:"A1.1 and A1–C2 listed; access and rights to verify"},
 es:{status:"listed-rld",label:"Instituto Cervantes curriculum",url:"https://cvc.cervantes.es/ensenanza/biblioteca_ele/plan_curricular/",scope:"A1–C2 listed; rights and Pre-A1 reconciliation pending"},
 de:{status:"listed-rld",label:"Profile deutsch",url:RLD_DIRECTORY,scope:"Edition, level coverage and rights to verify"},
 pt:{status:"listed-rld",label:"Referencial Camões PLE",url:RLD_DIRECTORY,scope:"European and Brazilian variety reconciliation pending"},
 it:{status:"listed-rld",label:"Profilo della lingua italiana",url:RLD_DIRECTORY,scope:"A1–B2 listed; other levels need research"},
 tr:{status:"listed-rld",label:"Turkish first gains guide",url:RLD_DIRECTORY,scope:"A1.1 listed; other levels need research"},
 zh:{status:"research-required",label:"Mandarin reference and script/variety frameworks",url:null,scope:"No equivalence established"},
 ja:{status:"research-required",label:"Japanese reference and writing system frameworks",url:null,scope:"No equivalence established"},
 ko:{status:"research-required",label:"Korean reference and speech-level frameworks",url:null,scope:"No equivalence established"},
 ar:{status:"research-required",label:"Arabic standard and spoken variety frameworks",url:null,scope:"No equivalence established"},
 hi:{status:"research-required",label:"Hindi language-specific framework",url:null,scope:"No equivalence established"},
 yo:{status:"research-required",label:"Yorùbá language-specific framework",url:null,scope:"No equivalence established"},
 sw:{status:"research-required",label:"Kiswahili language-specific framework",url:null,scope:"No equivalence established"},
 ha:{status:"research-required",label:"Hausa language-specific framework",url:null,scope:"No equivalence established"},
 ig:{status:"research-required",label:"Igbo language-specific framework",url:null,scope:"No equivalence established"},
 ru:{status:"research-required",label:"Russian language-specific framework",url:null,scope:"No equivalence established"},
 nl:{status:"research-required",label:"Dutch language-specific framework",url:null,scope:"No equivalence established"},
 pl:{status:"research-required",label:"Polish language-specific framework",url:null,scope:"No equivalence established"},
 ro:{status:"research-required",label:"Romanian language-specific framework",url:null,scope:"No equivalence established"}
};
