import type { Metadata } from "next"
import QueryProvider from "@/components/mv/QueryProvider"
import MenuShell from "@/components/menu/MenuShell"
import { SITE_URL } from "@/lib/seo/site"

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: "QR Menu",
    robots: { index: false },
}

export default function MenuLayout({ children }: { children: React.ReactNode }) {
    return (
        <QueryProvider>
            <MenuShell>{children}</MenuShell>
        </QueryProvider>
    )
}
