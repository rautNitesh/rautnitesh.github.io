import { CURATED_IDS } from "../seo/curated.ts"
import type { SeoTitle } from "../seo/tmdb-map.ts"
import { getSeoTitle } from "./tmdb.ts"

/** Curated titles that TMDB could resolve. One failing lookup does not lose the rest. */
export async function curatedTitles(): Promise<SeoTitle[]> {
    const found = await Promise.allSettled(CURATED_IDS.map((id) => getSeoTitle(id)))
    return found.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []))
}
