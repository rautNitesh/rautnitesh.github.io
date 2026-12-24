import { toSeoTitle } from "../seo/tmdb-map.ts"
import type { Kind, Related, SeoTitle } from "../seo/tmdb-map.ts"

const API = "https://api.themoviedb.org/3"
export const DAY = 86400

/** Null when TMDB says it does not exist. Every other failure throws, so a cached page is kept. */
async function get(path: string, token: string): Promise<any> {
    const res = await fetch(API + path, {
        headers: { authorization: `Bearer ${token}` },
        next: { revalidate: DAY },
    } as RequestInit)
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`TMDB request failed (${res.status})`)
    return res.json()
}

export async function getSeoTitle(id: string): Promise<SeoTitle | null> {
    const token = process.env.TMDB_READ_TOKEN
    if (!token) return null
    const found = await get(`/find/${id}?external_source=imdb_id`, token)
    const kind: Kind = found?.movie_results?.length ? "movie" : "tv"
    const hit = found?.[`${kind}_results`]?.[0]
    if (!hit) return null
    const data = await get(`/${kind}/${hit.id}?append_to_response=credits,videos,recommendations,watch/providers`, token)
    return data && toSeoTitle(id, kind, data)
}

/** Related titles as internal links, which need IMDb ids. Ones that cannot be resolved are left out. */
export async function getRelatedIds(items: Related[]) {
    const token = process.env.TMDB_READ_TOKEN
    if (!token) return []
    const settled = await Promise.allSettled(items.map((r) => get(`/${r.kind}/${r.tmdbId}/external_ids`, token)))
    return settled.flatMap((s, i) => {
        const id = s.status === "fulfilled" ? s.value?.imdb_id : null
        const { title, year, poster } = items[i]
        return typeof id === "string" && /^tt\d{5,12}$/.test(id) ? [{ id, title, year, poster }] : []
    })
}
