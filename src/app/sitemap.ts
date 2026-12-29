import type { MetadataRoute } from "next"
import { sitemapPaths } from "@/lib/nepse/seo"
import { SITE_URL } from "@/lib/seo/site"
import { titleSlug } from "@/lib/seo/slug"
import { curatedTitles } from "@/lib/server/curated"
import { tradedScrips } from "@/lib/server/nepse"

export const revalidate = 86400

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const { titles, missing } = await curatedTitles()
    // Without the database the fixed pages are still listed.
    const scrips = await tradedScrips().catch(() => [])
    return ["", "/mv", ...titles.map((t) => `/mv/${titleSlug(t)}`), ...missing.map((id) => `/mv/${id}`), ...sitemapPaths(scrips.map((s) => s.symbol)), "/menu"].map((path) => ({ url: SITE_URL + path }))
}
