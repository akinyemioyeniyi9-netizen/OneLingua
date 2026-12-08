import type {Metadata} from "next";
import "./globals.css";
export const metadata:Metadata={title:"OneLingua | One world. Every language.",description:"Discover the extraordinary ways humanity communicates.",robots:{index:false,follow:false}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
