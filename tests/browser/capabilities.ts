import {test,type Page} from "@playwright/test";
/** Whether this browser can create the WebGL2 context the artwork needs. When it cannot (headless
 * Firefox on a GPU-less CI runner), the page must show its static fallback, which the tests then
 * verify instead; the reason is recorded on the test. */
export async function webgl2(page:Page):Promise<boolean>{
 const r=await page.evaluate(()=>{const c=document.createElement("canvas");let reason="";c.addEventListener("webglcontextcreationerror",e=>{reason=(e as WebGLContextEvent).statusMessage;});const ok=!!c.getContext("webgl2");return {ok,reason};});
 if(!r.ok)test.info().annotations.push({type:"limitation",description:"WebGL2 unavailable in this browser on the CI runner ("+(r.reason||"no reason given")+"); static fallback verified instead"});
 return r.ok;
}
