import { CURATED_IDS } from "../seo/curated.ts"
import type { SeoTitle } from "../seo/tmdb-map.ts"
import { getSeoTitle } from "./tmdb.ts"

/**
 * Curated titles from TMDB. At runtime any failure throws, so the previously generated page
 * stays. During a build there is none, so the rest are kept and the failed ids returned.
 */
export async function curatedTitles(): Promise<{ titles: SeoTitle[]; missing: string[] }> {
    const found = await Promise.allSettled(CURATED_IDS.map((id) => getSeoTitle(id)))
    const titles: SeoTitle[] = []
    const missing: string[] = []
    found.forEach((r, i) => {
        if (r.status === "fulfilled") {
            if (r.value) titles.push(r.value)
            return
        }
        if (process.env.NEXT_PHASE !== "phase-production-build") throw r.reason
        missing.push(CURATED_IDS[i])
    })
    return { titles, missing }
}

/**
 * A title for its page. A listed title throws on failure, keeping the generated page. An
 * unlisted one (noindex anyway) has none to keep, so it falls back to the tracker view.
 */
export async function titleForPage(id: string): Promise<SeoTitle | null> {
    try {
        return await getSeoTitle(id)
    } catch (error) {
        if (CURATED_IDS.includes(id)) throw error
        console.error("title lookup failed", id, error)
        return null
    }
}
