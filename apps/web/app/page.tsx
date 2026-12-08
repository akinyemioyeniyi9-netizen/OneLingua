import {Site} from "../components/site";
import {accountEnabled} from "../lib/accounts";
export const dynamic="force-dynamic";
export default function Page(){return <Site accountsAvailable={accountEnabled()}/>;}
