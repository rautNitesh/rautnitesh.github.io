export const IMDB_API_BASE = "https://imdb-api.prabesh.tech"

// Licensed source is supplied by the owner later. null => "No playable source configured."
export const PLAYER_SRC = (_id: string): string | null => null

// Seed IDs for the empty landing state.
export const SEED_IDS = [
    "tt1375666", "tt0903747", "tt0816692", "tt0468569",
    "tt0944947", "tt0133093", "tt0111161", "tt4574334",
]

export type SearchResult = {
    id: string
    title: string
    year?: number | null
    type?: string
    image?: string | null
    image_large?: string | null
    imdb?: string
}

export type Person = { id: string; name: string }

export type TitleDetail = {
    id: string
    imdb: string
    title: string
    image: string | null
    plot?: string | null
    runtime?: string | null
    contentType?: string
    isSeries: boolean
    isReleased: boolean
    rating?: { count: number; star: number } | null
    genre?: string[]
    releaseDetailed?: { date?: string | null } | null
    year?: number | null
    actors_v2?: Person[]
    directors_v2?: Person[]
    writers_v2?: Person[]
    all_seasons?: { id: string; name: string; api_path: string }[]
}

export type Episode = {
    idx: number
    no: string
    title: string
    image?: string | null
    plot?: string | null
    publishedDate?: string | null
    rating?: { count: number; star: number } | null
}

export type Season = {
    season_id: string
    name: string
    episodes: Episode[]
    all_seasons?: { id: string; name: string; api_path: string }[]
}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
    const res = await fetch(IMDB_API_BASE + path, { signal })
    if (!res.ok) throw new Error(`Request failed (${res.status})`)
    return res.json() as Promise<T>
}

export async function searchTitles(query: string, signal?: AbortSignal) {
    const d = await get<{ results?: SearchResult[] }>(
        `/search?query=${encodeURIComponent(query)}`, signal)
    return d.results ?? []
}

export const getTitle = (id: string, signal?: AbortSignal) =>
    get<TitleDetail>(`/title/${encodeURIComponent(id)}`, signal)

export const getSeason = (id: string, n: string, signal?: AbortSignal) =>
    get<Season>(`/title/${encodeURIComponent(id)}/season/${encodeURIComponent(n)}`, signal)

export const isSeriesType = (type?: string) => /series/i.test(type ?? "")

export function formatDate(iso?: string | null) {
    if (!iso) return ""
    const d = new Date(iso)
    return isNaN(d.getTime())
        ? ""
        : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
}
