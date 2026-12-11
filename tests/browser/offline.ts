import type {Page} from "@playwright/test";
/** Reload while the context is offline. Playwright's WebKit reports "internal error" for
 * page.reload() under context.setOffline even when a service worker serves the page, so WebKit
 * re-navigates to the same URL instead (same service-worker path, same offline network state). */
export async function offlineReload(page:Page,browserName:string){
 if(browserName==="webkit")await page.goto(page.url());else await page.reload();
}
