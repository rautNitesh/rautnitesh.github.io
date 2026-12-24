export type Kind = "movie" | "tv"
export type Region = "NP" | "IN" | "US"
export const WATCH_REGIONS: Region[] = ["NP", "IN", "US"]

export type Related = { tmdbId: number; kind: Kind; title: string; year: number | null; poster: string | null }
export type SeoTitle = {
    id: string
    kind: Kind
    title: string
    year: number | null
    overview: string
    poster: string | null
    backdrop: string | null
    genres: string[]
    runtime: number | null
    released: string | null
    seasons: number | null
    episodes: number | null
    creators: string[]
    cast: { name: string; role: string }[]
    trailerKey: string | null
    providers: { region: Region; link: string; names: string[] }[]
    related: Related[]
}

const list = (x: unknown): any[] => (Array.isArray(x) ? x : [])
const text = (x: unknown): string => (typeof x === "string" ? x : "")
const count = (x: unknown): number | null => (typeof x === "number" && x > 0 ? x : null)
const image = (path: unknown, size = "w500") => (text(path) ? `https://image.tmdb.org/t/p/${size}${path}` : null)
const yearOf = (date: unknown) => count(Number(text(date).slice(0, 4)))

export function toSeoTitle(id: string, kind: Kind, raw: unknown): SeoTitle {
    const d = (raw ?? {}) as Record<string, any>
    const movie = kind === "movie"
    const released = text(movie ? d.release_date : d.first_air_date) || null
    const creators = movie
        ? list(d.credits?.crew).filter((c) => c.job === "Director")
        : list(d.created_by)
    const videos = list(d.videos?.results).filter((v) => v.site === "YouTube" && v.type === "Trailer")
    const key = text((videos.find((v) => v.official) ?? videos[0])?.key)

    return {
        id,
        kind,
        title: text(movie ? d.title : d.name),
        year: yearOf(released),
        overview: text(d.overview),
        poster: image(d.poster_path),
        backdrop: image(d.backdrop_path, "original"),
        genres: list(d.genres).map((g) => text(g.name)).filter(Boolean),
        runtime: count(movie ? d.runtime : list(d.episode_run_time)[0]),
        released,
        seasons: movie ? null : count(d.number_of_seasons),
        episodes: movie ? null : count(d.number_of_episodes),
        creators: creators.map((c) => text(c.name)).filter(Boolean),
        cast: list(d.credits?.cast).slice(0, 12)
            .map((c) => ({ name: text(c.name), role: text(c.character) }))
            .filter((c) => c.name),
        trailerKey: /^[\w-]{6,20}$/.test(key) ? key : null,
        providers: WATCH_REGIONS.flatMap((region) => {
            const r = d["watch/providers"]?.results?.[region]
            const names = [...new Set(
                ["flatrate", "free", "ads", "rent", "buy"].flatMap((k) => list(r?.[k]).map((p) => text(p.provider_name))),
            )].filter(Boolean)
            const link = text(r?.link)
            return names.length && link.startsWith("https://www.themoviedb.org/") ? [{ region, link, names }] : []
        }),
        related: list(d.recommendations?.results).slice(0, 8).map((r) => ({
            tmdbId: r.id,
            kind,
            title: text(movie ? r.title : r.name),
            year: yearOf(movie ? r.release_date : r.first_air_date),
            poster: image(r.poster_path),
        })).filter((r) => r.title),
    }
}
