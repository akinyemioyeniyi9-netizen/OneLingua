import type {ReactNode} from "react";
const artwork:Record<string,ReactNode>={
 workspace:<><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 9v12"/></>,
 learn:<><path d="M12 6C9 3 5 3 3 4v15c3-1 6-1 9 2 3-3 6-3 9-2V4c-2-1-6-1-9 2zM12 6v15"/></>,
 study:<><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h5"/></>,
 speak:<><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/></>,
 assess:<><rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2m-6 9 2 2 4-4"/></>,
 resources:<><path d="M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3zM4 17a3 3 0 0 1 3-3h12M8 8h7"/></>,
 journey:<><path d="M3 3v18h18M7 16l5-5 4 3 5-7m-5 0h5v5"/></>,
 discover:<><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
 onboard:<><path d="M3 7h18M3 17h18"/><circle cx="8" cy="7" r="3" fill="var(--rail-bg)"/><circle cx="16" cy="17" r="3" fill="var(--rail-bg)"/></>,
 settings:<><circle cx="12" cy="12" r="3"/><path d="m10 3-1 3-3 1-3-1-1 4 3 2-1 3-2 2 3 3 3-1 3 2 1-2 3-1 3 1 3-3-2-2v-3l3-2-1-4-3 1-3-1-1-3z" strokeLinejoin="round"/></>,
 admin:<><path d="M12 3 3 7v3h18V7zM5 10v8m7-8v8m7-8v8M3 21h18M3 18h18"/></>,
 home:<><path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/></>,
 menu:<path d="M4 6h16M4 12h16M4 18h16"/>,close:<path d="m6 6 12 12M18 6 6 18"/>,collapse:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m7-11-3 3 3 3"/></>,expand:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m4-11 3 3-3 3"/></>,arrow:<path d="M6 18 18 6M6 6h12v12"/>
};
export function LearnerIcon({name,className}:{name:string;className?:string}){return <svg aria-hidden="true" focusable="false" className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{artwork[name]??artwork.workspace}</svg>;}
