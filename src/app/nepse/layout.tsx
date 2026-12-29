import type { Metadata } from "next"
import QueryProvider from "@/components/mv/QueryProvider"
import Shell from "@/components/nepse/Shell"
import { SITE_URL } from "@/lib/seo/site"

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: "NEPSE Portfolio Tracker",
    description: "Track profit, loss and likely price ranges for your NEPSE holdings from your MeroShare exports.",
}

export default function NepseLayout({ children }: { children: React.ReactNode }) {
    return (
        <QueryProvider>
            <Shell>{children}</Shell>
        </QueryProvider>
    )
}
