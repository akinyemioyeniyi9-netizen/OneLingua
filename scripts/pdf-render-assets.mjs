// Self-contained offline PDF rendering: replace only the fixed, versioned local assets.
import {readFile} from "node:fs/promises";
const assets=[["/brand/approved-global-dialogue.webp","image/webp"],["/fonts/source-sans-3-regular.ttf","font/ttf"],["/fonts/source-sans-3-semibold.ttf","font/ttf"],["/fonts/source-sans-3-bold.ttf","font/ttf"],["/fonts/noto-sans.ttf","font/ttf"],["/fonts/noto-arabic.ttf","font/ttf"],["/fonts/noto-devanagari.ttf","font/ttf"]];
let loaded;
export async function embedPdfAssets(html){
 loaded??=Promise.all(assets.map(async([path,mime])=>[path,"data:"+mime+";base64,"+(await readFile(new URL("../apps/web/public"+path,import.meta.url))).toString("base64")]));
 for(const [path,data] of await loaded)html=html.replaceAll('"'+path+'"','"'+data+'"');return html;
}
