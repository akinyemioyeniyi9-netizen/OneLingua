// B4 deterministic, session-only dialogue research. Not a qualified AI or speech model.
export const B4_GATES = Object.freeze({liveTutor:false,recognition:false,synthesis:false,pronunciation:false,prosody:false,articulation:false});
export const B4_FIXTURE = Object.freeze([
 {prompt:"Bonjour !", answer:"Bonjour", explanation:"Bonjour is a greeting."},
 {prompt:"Comment allez-vous ?", answer:"Très bien, merci", explanation:"Très bien, merci is one possible polite reply."},
 {prompt:"Au revoir !", answer:"Au revoir", explanation:"Au revoir is a farewell."}
]);
export type DialogueResult = {kind:"match"|"retry"|"insufficient"|"unsupported"; feedback:string; next:number};
function normalise(s:string){return s.normalize("NFC").trim().toLocaleLowerCase("fr").replace(/[.!?]+$/u,"").replace(/\s+/gu," ").trim();}
export function dialogueReply(pair:string, step:number, input:unknown):DialogueResult {
 if(pair!=="en-fr" || !Number.isInteger(step) || step<0 || step>=B4_FIXTURE.length) return {kind:"unsupported",feedback:"No supported fixture for this selection.",next:0};
 if(typeof input!=="string" || input.length>240 || !input.trim()) return {kind:"insufficient",feedback:"Enter a short response to continue.",next:step};
 const item=B4_FIXTURE[step];
 if(normalise(input)===normalise(item.answer)) return {kind:"match",feedback:item.explanation,next:step+1};
 return {kind:"retry",feedback:"This draft exercise checks one example only. Other valid answers may exist. Try: "+item.answer,next:step};
}
