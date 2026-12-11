import {test,type Page} from "@playwright/test";
/** Whether this browser can create the WebGL2 context the artwork needs. When it cannot (headless
 * Firefox on a GPU-less CI runner), the page must show its static fallback, which the tests then
 * verify instead; the reason is recorded on the test. */
export async function webgl2(page:Page):Promise<boolean>{
 const r=await page.evaluate(()=>{const c=document.createElement("canvas");let reason="";c.addEventListener("webglcontextcreationerror",e=>{reason=(e as WebGLContextEvent).statusMessage;});const ok=!!c.getContext("webgl2");return {ok,reason};});
 if(!r.ok)test.info().annotations.push({type:"limitation",description:"WebGL2 unavailable in this browser on the CI runner ("+(r.reason||"no reason given")+"); static fallback verified instead"});
 return r.ok;
}
/** Playwright's Linux WebKit build aborts the renderer ("Page crashed", libstdc++ assertion
 * `optional::_M_is_engaged` in the engine) on some full navigations that follow a reload and
 * client-side history navigation in the same tab. That is a debug assertion in the test build of the
 * engine, not an application error: the same routes, reloads and deep links pass in fresh tabs
 * (webkit-crash-diagnosis.spec.ts) and in Chromium and Firefox. On WebKit only, the full navigation is
 * therefore made in a fresh tab of the same signed-in context and every assertion still runs there.
 * Real Safari history behaviour is a manual UAT gate (docs/engineering/b4-hybrid-ai-uat.md). */
export async function fullNavigation(page:Page,browserName:string,url:string|null):Promise<Page>{
 if(browserName!=="webkit"){if(url===null)await page.reload();else await page.goto(url);return page;}
 test.info().annotations.push({type:"limitation",description:"WebKit test build: "+(url===null?"reload":"navigation to "+url)+" after client-side history navigation made in a fresh tab (engine assertion; manual Safari UAT gate)"});
 const fresh=await page.context().newPage();await fresh.goto(url===null?page.url():url);return fresh;
}
