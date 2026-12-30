import type { Metadata, Viewport } from "next"
import QueryProvider from "@/components/mv/QueryProvider"
import { font } from "@/components/menu/font"
import MenuShell from "@/components/menu/MenuShell"
import { SITE_URL } from "@/lib/seo/site"

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: "QR Menu",
    robots: { index: false },
}

export const viewport: Viewport = { themeColor: "#ffffff" }

export default function MenuLayout({ children }: { children: React.ReactNode }) {
    return (
        <QueryProvider>
            <div className={font}>
                <MenuShell>{children}</MenuShell>
            </div>
        </QueryProvider>
    )
}
