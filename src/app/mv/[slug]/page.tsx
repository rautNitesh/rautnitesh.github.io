import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"
import ApiTitle from "@/components/mv/ApiTitle"
import TitlePage from "@/components/mv/TitlePage"
import { jsonLd, pageDescription, pageTitle } from "@/lib/seo/content"
import { CURATED_IDS } from "@/lib/seo/curated"
import { SITE_URL } from "@/lib/seo/site"
import { parseSlug, titleSlug } from "@/lib/seo/slug"
import { curatedTitles, titleForPage } from "@/lib/server/curated"
import { getRelatedIds } from "@/lib/server/tmdb"

// Built once, then refreshed at most daily.
export const revalidate = 86400

const load = cache(titleForPage)

export async function generateStaticParams() {
    // A TMDB hiccup must not fail the build; missing pages are generated on first visit.
    // The bare-id form too: history links use it.
    return (await curatedTitles()).titles.flatMap((t) => [{ slug: titleSlug(t) }, { slug: t.id }])
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const id = parseSlug((await params).slug)
    const t = id ? await load(id) : null
    if (!t) return { title: "Movies & Series", robots: { index: false, follow: true } }
    const url = `${SITE_URL}/mv/${titleSlug(t)}`
    const title = pageTitle(t)
    const description = pageDescription(t)
    const image = t.backdrop ?? t.poster
    return {
        title,
        description,
        alternates: { canonical: url },
        openGraph: { title, description, url, type: t.kind === "tv" ? "video.tv_show" : "video.movie", ...(image && { images: [image] }) },
        twitter: { card: image ? "summary_large_image" : "summary" },
        ...(!CURATED_IDS.includes(t.id) && { robots: { index: false, follow: true } }),
    }
}

export default async function Page({ params }: Props) {
    const id = parseSlug((await params).slug)
    if (!id) notFound()
    // A listed title throws when TMDB is unwell, which keeps the previously generated page.
    const t = await load(id)
    if (!t) return <ApiTitle id={id} />
    const related = await getRelatedIds(t.related)
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: jsonLd(t, `${SITE_URL}/mv/${titleSlug(t)}`) }}
            />
            <TitlePage title={t} related={related} />
        </>
    )
}
