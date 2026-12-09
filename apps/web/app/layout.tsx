import type {Metadata} from "next";
import "./globals.css";
import {SponsorPracticeProvider} from "../components/sponsor-practice";
export const metadata:Metadata={title:"OneLingua | One world. Every language.",description:"Discover the extraordinary ways humanity communicates.",robots:{index:false,follow:false}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><SponsorPracticeProvider enabled={process.env.ONELINGUA_PREVIEW_MODE==="restricted"} hostedAccounts={process.env.ONELINGUA_PREVIEW_MODE==="sponsor"}>{children}</SponsorPracticeProvider></body></html>;}
