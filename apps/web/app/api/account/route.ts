import {NextRequest,NextResponse} from "next/server";
import {accountRequestAllowed,ACCOUNT_COOKIE,register,login,getAccount,logout,savePreferences,resetPassword,deleteAccount,handleValid,passwordValid,tokenValid} from "../../../lib/accounts";
import {sponsorEnabled} from "../../../lib/sponsor-account-policy";
import {validatePreferences} from "../../../../../packages/domain/src/preferences";
export const runtime="nodejs";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
const fail=(error:string,status=400)=>reply({error},status);
function withSession(data:{account:unknown;session:string;recovery?:string}){const res=reply({account:data.account,...(data.recovery?{recovery:data.recovery}:{})});res.cookies.set(ACCOUNT_COOKIE,data.session,{httpOnly:true,sameSite:"strict",secure:sponsorEnabled(),path:"/",maxAge:7*86400});return res;}
function clear(res:NextResponse){res.cookies.set(ACCOUNT_COOKIE,"",{httpOnly:true,sameSite:"strict",secure:sponsorEnabled(),path:"/",maxAge:0});return res;}
async function readBoundedBody(req:Request):Promise<string|null>{const declared=req.headers.get("content-length");if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>8192))return null;const reader=req.body?.getReader();if(!reader)return "";const decoder=new TextDecoder("utf-8",{fatal:true});let total=0,raw="";try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>8192){await reader.cancel().catch(()=>{});return null;}raw+=decoder.decode(value,{stream:true});}return raw+decoder.decode();}finally{reader.releaseLock();}}
let attempts=0,windowStart=Date.now();
function allowAttempt(){const now=Date.now();if(now-windowStart>60000){windowStart=now;attempts=0;}return ++attempts<=40;}
export async function GET(req:NextRequest){if(!accountRequestAllowed(req,false))return fail("Account preview unavailable",404);try{const a=await getAccount(req.cookies.get(ACCOUNT_COOKIE)?.value);return a?reply({account:a}):fail("Sign in required",401);}catch{return fail("Account storage unavailable",503);}}
export async function POST(req:NextRequest){if(!accountRequestAllowed(req,true))return fail("Account preview unavailable",404);if(req.headers.get("content-type")?.split(";")[0]!=="application/json")return fail("Invalid request");const session=req.cookies.get(ACCOUNT_COOKIE)?.value;try{const raw=await readBoundedBody(req);if(raw===null)return fail("Request too large",413);const data=JSON.parse(raw);if(!data||typeof data!=="object"||Array.isArray(data))return fail("Invalid request");const {action,handle,password,code,preferences}=data;const fields=(...keys:string[])=>Object.keys(data).sort().join(",")===keys.sort().join(",");
 if(["register","login","recover","delete"].includes(action)&&!allowAttempt())return fail("Too many attempts. Retry later.",429);
 if(action==="register"&&fields("action","handle","password")&&handleValid(handle)&&passwordValid(password)){const a=await register(handle,password);return a?withSession(a):fail("Account name unavailable",409);}
 if(action==="login"&&fields("action","handle","password")&&handleValid(handle)&&passwordValid(password)){const a=await login(handle,password);return a?withSession(a):fail("Invalid account name or password",401);}
 if(action==="recover"&&fields("action","handle","code","password")&&handleValid(handle)&&tokenValid(code)&&passwordValid(password)){const a=await resetPassword(handle,code,password);return a?withSession(a):fail("Invalid or expired recovery code",401);}
 if(action==="logout"&&fields("action")){await logout(session);return clear(reply({ok:true}));}
 if(action==="preferences"&&fields("action","preferences")){const p=validatePreferences(preferences);if(!p)return fail("Invalid preferences");const a=await savePreferences(session,p);return a?reply({account:a}):fail("Sign in required",401);}
 if(action==="delete"&&fields("action","password")&&passwordValid(password)){return await deleteAccount(session,password)?clear(reply({ok:true})):fail("Account or password invalid",401);}
 return fail("Invalid request");
 }catch(e){return e instanceof SyntaxError?fail("Invalid request"):fail("Account storage unavailable",503);}}
