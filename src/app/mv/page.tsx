import type { Metadata } from "next"
import Curated from "@/components/mv/Curated"
import MvClient from "@/components/mv/MvClient"
import { SITE_URL } from "@/lib/seo/site"
import { titleSlug } from "@/lib/seo/slug"
import { curatedTitles } from "@/lib/server/curated"

export const revalidate = 86400

const title = "Movies & Series: Synopsis, Cast and Watch Tracker"
const description = "Look up movies and series, read the synopsis and cast, find where to watch, and track the episodes you have seen."
const url = `${SITE_URL}/mv`

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website" },
}

export default async function MvPage() {
    const { titles } = await curatedTitles()
    const list = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        itemListElement: titles.map((t, i) => ({
            "@type": "ListItem", position: i + 1, url: `${url}/${titleSlug(t)}`,
        })),
    }
    return (
        <>
            {titles.length > 0 && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(list) }}
                />
            )}
            <MvClient />
            <Curated titles={titles} />
        </>
    )
}
