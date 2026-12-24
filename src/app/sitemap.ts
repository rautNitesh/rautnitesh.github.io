import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/seo/site"
import { titleSlug } from "@/lib/seo/slug"
import { curatedTitles } from "@/lib/server/curated"

export const revalidate = 86400

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const titles = await curatedTitles()
    return ["", "/mv", ...titles.map((t) => `/mv/${titleSlug(t)}`)].map((path) => ({ url: SITE_URL + path }))
}
