import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {Site} from "../../components/site";
import {VIEW_TITLES,type View} from "../../components/website-routes";
import {accountEnabled} from "../../lib/accounts";
const permitted=["study","speak","assess","resources","journey","admin"] as const;
function view(value:string):View{if(!permitted.some(v=>v===value))notFound();return value as View;}
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{learnerSection:string}>}):Promise<Metadata>{return {title:VIEW_TITLES[view((await params).learnerSection)],robots:{index:false,follow:false}};}
export default async function Page({params}:{params:Promise<{learnerSection:string}>}){return <Site accountsAvailable={accountEnabled()} initialView={view((await params).learnerSection)}/>;}
