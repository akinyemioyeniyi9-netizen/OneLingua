// Local synthetic sync only: bounded token choices, never raw learner responses.
export const SYNC_VERSION="synthetic-sync-v1";
export const TOKENS=["LUMA-7","LUMA-8","LUMA-9"] as const;
export type SyncInput={id:string;version:typeof SYNC_VERSION;answer:typeof TOKENS[number];assisted:boolean;occurredAt:number};
export type SyncRecord=Omit<SyncInput,"answer">&{correct:boolean};
export function parseSyncInput(v:unknown,now=Date.now()):SyncInput|null{
 if(!v||typeof v!=="object"||Array.isArray(v))return null;
 const a=v as Record<string,unknown>;
 if(Object.keys(a).sort().join(",")!=="answer,assisted,id,occurredAt,version"||typeof a.id!=="string"||! /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(a.id)||a.version!==SYNC_VERSION||!TOKENS.some(t=>t===a.answer)||typeof a.assisted!=="boolean"||typeof a.occurredAt!=="number"||!Number.isSafeInteger(a.occurredAt)||a.occurredAt<0||a.occurredAt>now+300000)return null;
 return {id:a.id,version:SYNC_VERSION,answer:a.answer as SyncInput["answer"],assisted:a.assisted,occurredAt:a.occurredAt};
}
export function scoreSync(a:SyncInput):SyncRecord{return {id:a.id,version:a.version,assisted:a.assisted,occurredAt:a.occurredAt,correct:a.answer==="LUMA-7"};}
