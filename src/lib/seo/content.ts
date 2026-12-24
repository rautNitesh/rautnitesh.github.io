import type { SeoTitle } from "./tmdb-map.ts"

const REGION_NAMES = { NP: "Nepal", IN: "India", US: "the United States" }

const named = (t: SeoTitle) => (t.year ? `${t.title} (${t.year})` : t.title)
const join = (names: string[]) =>
    names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`

export const formatReleased = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })

export const regionName = (r: keyof typeof REGION_NAMES) => REGION_NAMES[r]

export function pageTitle(t: SeoTitle): string {
    const parts = t.kind === "tv" ? "Seasons, Episodes and Cast"
        : t.providers.length ? "Synopsis, Cast and Where to Watch" : "Synopsis and Cast"
    return `${named(t)}: ${parts}`
}

export function pageDescription(t: SeoTitle): string {
    const full = t.overview.trim() || `${named(t)}: cast, details and a watch tracker.`
    if (full.length <= 160) return full
    const cut = full.slice(0, 159)
    return cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : cut.length).trimEnd() + "…"
}

export function faq(t: SeoTitle): { q: string; a: string }[] {
    const out: { q: string; a: string }[] = []
    const add = (q: string, a: string) => out.push({ q, a })
    if (t.cast.length) add(`Who stars in ${t.title}?`, `${join(t.cast.slice(0, 4).map((c) => c.name))}.`)
    if (t.creators.length)
        add(`Who ${t.kind === "tv" ? "created" : "directed"} ${t.title}?`, `${join(t.creators)}.`)
    if (t.released)
        add(`When was ${t.title} released?`,
            `${t.title} ${t.kind === "tv" ? "first aired" : "was released"} on ${formatReleased(t.released)}.`)
    if (t.kind === "movie" && t.runtime) add(`How long is ${t.title}?`, `${t.runtime} minutes.`)
    if (t.seasons)
        add(`How many seasons does ${t.title} have?`,
            `${t.seasons} season${t.seasons === 1 ? "" : "s"}${t.episodes ? ` and ${t.episodes} episodes` : ""}.`)
    if (t.providers.length)
        add(`Where can I watch ${t.title}?`,
            t.providers.map((p) => `In ${regionName(p.region)}: ${join(p.names)}.`).join(" "))
    return out
}

/** Structured data, safe to put inside a script tag. Third-party ratings are deliberately left out. */
export function jsonLd(t: SeoTitle, url: string): string {
    const person = (name: string) => ({ "@type": "Person", name })
    const work = {
        "@type": t.kind === "tv" ? "TVSeries" : "Movie",
        name: t.title,
        url,
        ...(t.overview && { description: t.overview }),
        ...(t.poster && { image: t.poster }),
        ...(t.genres.length && { genre: t.genres }),
        ...(t.released && { datePublished: t.released }),
        ...(t.cast.length && { actor: t.cast.slice(0, 6).map((c) => person(c.name)) }),
        ...(t.creators.length && { [t.kind === "tv" ? "creator" : "director"]: t.creators.map(person) }),
        ...(t.seasons && { numberOfSeasons: t.seasons }),
    }
    const crumbs = {
        "@type": "BreadcrumbList",
        itemListElement: [
            { "@type": "ListItem", position: 1, name: "Movies & Series", item: new URL("/mv", url).href },
            { "@type": "ListItem", position: 2, name: t.title, item: url },
        ],
    }
    return JSON.stringify({ "@context": "https://schema.org", "@graph": [work, crumbs] }).replace(/</g, "\\u003c")
}
