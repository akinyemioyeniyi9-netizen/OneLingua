import {fixtureEnabled} from "../../../lib/fixture-session";
import Fixture from "../../fixture";
export const dynamic="force-dynamic";
export default function Page(){
  if(!fixtureEnabled())return <main><h1>OneLingua</h1><p>The B1 engineering fixture is disabled. No public learning service has been released.</p></main>;
  return <div className="engineering-fixture"><Fixture/></div>;
}
