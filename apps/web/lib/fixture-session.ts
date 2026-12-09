import {createHmac,timingSafeEqual} from "node:crypto";
import {isLearner,type Learner} from "../../../packages/domain/src/index.ts";
export const COOKIE="ol_fixture_session";
export const FIXTURE_ORIGIN="http://127.0.0.1:3000";
const TTL=3600;
export function fixtureEnabled(env:NodeJS.ProcessEnv=process.env):boolean {
  return !env.ONELINGUA_PREVIEW_MODE && env.ONELINGUA_FIXTURE_MODE==="local" && /^[a-f0-9]{64}$/i.test(env.FIXTURE_SECRET??"") && !env.VERCEL && !env.CF_PAGES && !env.RENDER;
}
export function requestAllowed(request:Request, mutation:boolean,env:NodeJS.ProcessEnv=process.env):boolean {
  if(!fixtureEnabled(env)) return false;
  if(request.headers.get("host")!=="127.0.0.1:3000") return false;
  return !mutation || request.headers.get("origin")===FIXTURE_ORIGIN;
}
function signature(payload:string,secret:string):Buffer {return createHmac("sha256",secret).update(payload).digest();}
export function signSession(learner:Learner,secret:string,now=Math.floor(Date.now()/1000)):string {
  const payload=Buffer.from(JSON.stringify({learner,exp:now+TTL})).toString("base64url");
  return payload+"."+signature(payload,secret).toString("base64url");
}
export function readSession(token:string|undefined,secret:string,now=Math.floor(Date.now()/1000)):Learner|null {
  if(!token || token.length>512) return null;
  const parts=token.split(".");
  if(parts.length!==2 || !parts.every(p=>/^[A-Za-z0-9_-]+$/.test(p))) return null;
  const actual=Buffer.from(parts[1],"base64url");
  const expected=signature(parts[0],secret);
  if(actual.length!==expected.length || !timingSafeEqual(actual,expected)) return null;
  try{
    const value=JSON.parse(Buffer.from(parts[0],"base64url").toString("utf8"));
    return isLearner(value.learner)&&Number.isInteger(value.exp)&&value.exp>now&&value.exp<=now+TTL?value.learner:null;
  }catch{return null;}
}
