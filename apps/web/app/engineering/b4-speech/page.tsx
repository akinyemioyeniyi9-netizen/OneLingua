import {fixtureEnabled} from "../../../lib/fixture-session";
import {B4Dialogue} from "../../../components/b4-dialogue";
import {LANGUAGES} from "../../../../../packages/domain/src/learning";
export const dynamic="force-dynamic";
// Local fixture-only harness for B4 browser tests; the authenticated Speak workspace renders the same component.
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  if(!fixtureEnabled())return <main><h1>OneLingua</h1><p>B4 engineering research is disabled. No public learning service has been released.</p></main>;
  const q=await searchParams;const i=typeof q.instruction==="string"?q.instruction:"en",t=typeof q.target==="string"?q.target:"fr",level=q.level==="Pre-A1"?"Pre-A1":"A1";
  const ok=LANGUAGES.some(l=>l===i)&&LANGUAGES.some(l=>l===t)&&i!==t;
  return <div className="ol"><main className="wrap form-page"><p className="eyebrow">Local engineering fixture · restricted research</p><h1>B4 language and speech research</h1>{ok?<B4Dialogue pair={i+"-"+t} level={level}/>:<p>Unsupported language pair.</p>}</main></div>;
}
