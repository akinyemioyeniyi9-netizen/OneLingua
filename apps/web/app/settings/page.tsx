import type {Metadata} from "next";
import {Site} from "../../components/site";
import {VIEW_TITLES} from "../../components/website-routes";
import {accountEnabled} from "../../lib/accounts";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:VIEW_TITLES.settings,robots:{index:false,follow:false}};
export default function Page(){return <Site accountsAvailable={accountEnabled()} initialView="settings"/>;}
