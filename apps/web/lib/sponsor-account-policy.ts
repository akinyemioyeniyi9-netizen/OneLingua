import {timingSafeEqual} from "node:crypto";
export const SPONSOR_HANDLE="sponsor_test";
export const GATEWAY_HEADER="x-onelingua-sponsor-gateway";
export function sponsorDatabase(raw:string|undefined){
 if(!raw)return null;
 try{const u=new URL(raw);if(u.protocol!=="postgresql:"||!/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(u.hostname)||u.username!=="onelingua_app"||u.pathname!=="/onelingua"||!u.password||u.hash||(u.port&&u.port!=="5432"))return null;
 if([...u.searchParams.keys()].some(k=>!["sslmode","channel_binding"].includes(k)))return null;
 return {host:u.hostname,port:5432,user:u.username,password:decodeURIComponent(u.password),database:"onelingua",ssl:{rejectUnauthorized:true}};
 }catch{return null;}
}
export function sponsorEnabled(env:NodeJS.ProcessEnv=process.env){
 if(env.ONELINGUA_PREVIEW_MODE!=="sponsor"||env.ONELINGUA_FIXTURE_MODE||env.ONELINGUA_B2_ACCOUNTS||env.FIXTURE_SECRET||env.B2_DATABASE_URL||env.DATABASE_URL)return false;
 if(!/^[a-f0-9]{64}$/.test(env.ONELINGUA_SPONSOR_GATEWAY??"")||!sponsorDatabase(env.ONELINGUA_SPONSOR_DATABASE_URL))return false;
 try{const origin=new URL(env.ONELINGUA_SPONSOR_ORIGIN??"");return origin.protocol==="https:"&&origin.origin===env.ONELINGUA_SPONSOR_ORIGIN&&origin.hostname==="onelingua-web.onrender.com";}catch{return false;}
}
export function sponsorRequestAllowed(req:Request,mutation:boolean,env:NodeJS.ProcessEnv=process.env){
 if(!sponsorEnabled(env))return false;
 const supplied=req.headers.get(GATEWAY_HEADER)??"",expected=env.ONELINGUA_SPONSOR_GATEWAY??"";
 if(!/^[a-f0-9]{64}$/.test(supplied)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(expected)))return false;
 return !mutation||req.headers.get("origin")===env.ONELINGUA_SPONSOR_ORIGIN;
}
export function accountHandleAllowed(handle:string,env:NodeJS.ProcessEnv=process.env){return !sponsorEnabled(env)||handle===SPONSOR_HANDLE;}
