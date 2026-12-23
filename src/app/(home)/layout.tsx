import type { Metadata, Viewport } from "next"
import { Anybody, Atkinson_Hyperlegible } from "next/font/google"
import "./home.scss"

const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display" })
const body = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-body" })

export const metadata: Metadata = {
    title: "Nitesh Raut | Senior Frontend Developer",
    description: "Nitesh Raut, a frontend developer from Chitwan, Nepal. React.js, next.js, gatsbyjs, redux, html, css, typescript, javascript developer",
}
export const viewport: Viewport = { themeColor: "#D9D8D2" }

export default function HomeLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${display.variable} ${body.variable}`}>
            <body>{children}</body>
        </html>
    )
}
