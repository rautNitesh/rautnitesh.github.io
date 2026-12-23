import type { State } from "./mv-ops.ts"

export type WatchedItem = {
    id: string
    title: string
    image: string | null
    isSeries: boolean
    season?: string
    episode?: string
    /** Where the user left off on an external site: opened by "Continue watching". */
    link?: string
    at: number
}

export const MAX_WATCHED = 10
const KEY = "mv:watched:v1"

export type StorageLike = Pick<Storage, "getItem" | "setItem">

export function defaultStore(): StorageLike | null {
    try {
        return typeof window === "undefined" ? null : window.localStorage
    } catch {
        return null
    }
}

const valid = (x: any): x is WatchedItem =>
    !!x && typeof x.id === "string" && typeof x.title === "string" &&
    typeof x.isSeries === "boolean" && typeof x.at === "number"

/** Accept only absolute http(s) URLs so a stored value can never run script (javascript:, data:). */
const MAX_LINK = 2000

export function safeLink(input: unknown): string | null {
    if (typeof input !== "string" || !input.trim()) return null
    try {
        const u = new URL(input.trim())
        return (u.protocol === "http:" || u.protocol === "https:") && u.href.length <= MAX_LINK ? u.href : null
    } catch {
        return null
    }
}

const clean = (i: WatchedItem): WatchedItem => {
    const { link, ...rest } = i
    const safe = safeLink(link)
    return safe ? { ...rest, link: safe } : rest
}

export function loadWatched(store: StorageLike | null = defaultStore()): WatchedItem[] {
    if (!store) return []
    try {
        const raw = JSON.parse(store.getItem(KEY) ?? "[]")
        if (!Array.isArray(raw)) return []
        return raw.filter(valid).map(clean).sort((a, b) => b.at - a.at).slice(0, MAX_WATCHED)
    } catch {
        return []
    }
}

function save(list: WatchedItem[], store: StorageLike | null) {
    try {
        store?.setItem(KEY, JSON.stringify(list))
    } catch {
        /* quota / private mode: keep in-memory result */
    }
}

export function markWatched(
    item: Omit<WatchedItem, "at">,
    store: StorageLike | null = defaultStore(),
    now: number = Date.now(),
): WatchedItem[] {
    const all = loadWatched(store)
    const prev = all.find((i) => i.id === item.id)
    const rest = all.filter((i) => i.id !== item.id)
    // Marking progress keeps a previously saved continue link.
    const next = clean({ link: prev?.link, ...item, at: now })
    const list = [next, ...rest].slice(0, MAX_WATCHED)
    save(list, store)
    return list
}

/** Save (or clear, with null) the continue link; adds the title to history if it isn't there. */
export function setWatchedLink(
    item: Omit<WatchedItem, "at" | "link">,
    link: string | null,
    store: StorageLike | null = defaultStore(),
    now: number = Date.now(),
): WatchedItem[] {
    const all = loadWatched(store)
    const prev = all.find((i) => i.id === item.id)
    const rest = all.filter((i) => i.id !== item.id)
    const base: WatchedItem = { ...(prev ?? item), at: now }
    delete base.link
    const safe = safeLink(link)
    const list = [safe ? { ...base, link: safe } : base, ...rest].slice(0, MAX_WATCHED)
    save(list, store)
    return list
}

export function removeWatched(id: string, store: StorageLike | null = defaultStore()): WatchedItem[] {
    const list = loadWatched(store).filter((i) => i.id !== id)
    save(list, store)
    return list
}

export function watchedHref(item: WatchedItem): string {
    const p = new URLSearchParams({ t: item.id })
    if (item.isSeries && item.season && item.episode) {
        p.set("s", item.season)
        p.set("e", item.episode)
    }
    return `/mv?${p.toString()}`
}

/* ---------- Per-episode progress ----------
 * Marking an episode watched implicitly marks every earlier episode (all earlier
 * seasons included) via a watermark `upTo`. Individually unmarked episodes at or
 * before the watermark are kept in `off`. Marking a newer episode clears `off`.
 */

export type EpisodeRef = { season: string; episode: string }
export type Progress = { upTo: EpisodeRef | null; off: string[]; at: number }
export type ProgressMap = Record<string, Progress>

export const MAX_PROGRESS = 50
const PKEY = "mv:episodes:v1"

const num = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true })
export const epKey = (r: EpisodeRef) => `${r.season}:${r.episode}`

export function compareEp(a: EpisodeRef, b: EpisodeRef): number {
    return num(a.season, b.season) || num(a.episode, b.episode)
}

const validRef = (x: any): x is EpisodeRef =>
    !!x && typeof x.season === "string" && typeof x.episode === "string"
const validProgress = (x: any): x is Progress =>
    !!x && (x.upTo === null || validRef(x.upTo)) && Array.isArray(x.off) &&
    x.off.every((k: unknown) => typeof k === "string") && typeof x.at === "number"

export function loadAllProgress(store: StorageLike | null = defaultStore()): ProgressMap {
    if (!store) return {}
    try {
        const raw = JSON.parse(store.getItem(PKEY) ?? "{}")
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {}
        const out: ProgressMap = {}
        for (const [k, v] of Object.entries(raw)) if (validProgress(v)) out[k] = v
        return out
    } catch {
        return {}
    }
}

function saveProgress(id: string, p: Progress, store: StorageLike | null) {
    const all = { ...loadAllProgress(store), [id]: p }
    const keep = Object.entries(all).sort((a, b) => b[1].at - a[1].at).slice(0, MAX_PROGRESS)
    try {
        store?.setItem(PKEY, JSON.stringify(Object.fromEntries(keep)))
    } catch {
        /* quota / private mode */
    }
}

const EMPTY: Progress = { upTo: null, off: [], at: 0 }

export function loadProgress(id: string, store: StorageLike | null = defaultStore()): Progress {
    return loadAllProgress(store)[id] ?? EMPTY
}

export function isEpisodeWatched(p: Progress, ref: EpisodeRef): boolean {
    return !!p.upTo && compareEp(ref, p.upTo) <= 0 && !p.off.includes(epKey(ref))
}

/** Returns the new progress and whether this mark advanced the watermark. */
export function markEpisode(
    id: string,
    ref: EpisodeRef,
    store: StorageLike | null = defaultStore(),
    now: number = Date.now(),
): { progress: Progress; advanced: boolean } {
    const cur = loadProgress(id, store)
    const advanced = !cur.upTo || compareEp(ref, cur.upTo) > 0
    const progress: Progress = advanced
        ? { upTo: { ...ref }, off: [], at: now }
        : { upTo: cur.upTo, off: cur.off.filter((k) => k !== epKey(ref)), at: now }
    saveProgress(id, progress, store)
    return { progress, advanced }
}

export function unmarkEpisode(
    id: string,
    ref: EpisodeRef,
    store: StorageLike | null = defaultStore(),
    now: number = Date.now(),
): Progress {
    const cur = loadProgress(id, store)
    if (!isEpisodeWatched(cur, ref)) return cur
    const progress: Progress = { upTo: cur.upTo, off: [...cur.off, epKey(ref)], at: now }
    saveProgress(id, progress, store)
    return progress
}

export type SeasonStatus =
    | { state: "none" }
    | { state: "done" }
    | { state: "partial"; watched?: number; total?: number; upTo?: string }

/**
 * Watched status of one season. With `episodes` (the season's episode numbers, when loaded)
 * it's exact; without, it's inferred from the watermark and the unmarked list.
 */
export function seasonStatus(p: Progress, season: string, episodes?: string[]): SeasonStatus {
    if (!p.upTo) return { state: "none" }
    if (episodes && episodes.length) {
        const watched = episodes.filter((e) => isEpisodeWatched(p, { season, episode: e })).length
        if (watched === 0) return { state: "none" }
        return watched === episodes.length ? { state: "done" } : { state: "partial", watched, total: episodes.length }
    }
    const c = num(season, p.upTo.season)
    if (c > 0) return { state: "none" }
    if (c === 0) return { state: "partial", upTo: p.upTo.episode }
    return p.off.some((k) => k.startsWith(season + ":")) ? { state: "partial" } : { state: "done" }
}

/** First unwatched episode after the watermark, given the episodes of the seasons that are loaded. */
export function nextEpisode(
    p: Progress,
    seasons: { id: string; episodes?: string[] }[],
): EpisodeRef | null {
    for (const s of seasons) {
        if (p.upTo && num(s.id, p.upTo.season) < 0) continue
        if (!s.episodes) {
            // Not loaded: if the watermark's season is unknown, we can't tell where in it to resume.
            if (p.upTo && num(s.id, p.upTo.season) === 0) return null
            return { season: s.id, episode: "1" }
        }
        const ep = s.episodes.find((e) => !p.upTo || compareEp({ season: s.id, episode: e }, p.upTo) > 0)
        if (ep) return { season: s.id, episode: ep }
    }
    return null
}

/* ---------- Server sync ----------
 * Strict parsing for data that crosses the network, and a way to overwrite the local cache.
 */

// Postgres cannot store NUL or an unpaired surrogate; the query would fail.
const UNSTORABLE = /[\u0000\p{Surrogate}]/u
const short = (x: unknown, max: number): x is string =>
    typeof x === "string" && x.length <= max && !UNSTORABLE.test(x)

export const isTitleId = (x: unknown): x is string => typeof x === "string" && /^tt\d{5,12}$/.test(x)

/** A known-good copy of an item (unknown keys and unsafe links dropped), or null. */
export function parseWatched(x: unknown): WatchedItem | null {
    if (!valid(x) || !isTitleId(x.id) || !short(x.title, 300) || !Number.isSafeInteger(x.at)) return null
    const { id, title, isSeries, season, episode, link, at } = x
    const image = x.image ?? null
    if (image !== null && !short(image, 2000)) return null
    if (season !== undefined && !short(season, 10)) return null
    if (episode !== undefined && !short(episode, 10)) return null
    const safe = safeLink(link)
    return {
        id, title, image, isSeries,
        ...(season !== undefined && { season }),
        ...(episode !== undefined && { episode }),
        ...(safe && { link: safe }),
        at,
    }
}

export function parseProgress(x: unknown): Progress | null {
    if (!validProgress(x) || !Number.isSafeInteger(x.at)) return null
    const { upTo, off, at } = x
    if (upTo && (!short(upTo.season, 10) || !short(upTo.episode, 10))) return null
    if (off.length > 2000 || !off.every((k) => short(k, 21))) return null
    return { upTo: upTo && { season: upTo.season, episode: upTo.episode }, off: [...off], at }
}

/** Replace the local cache with what the server holds. */
export function replaceState(state: State, store: StorageLike | null = defaultStore()) {
    try {
        store?.setItem(KEY, JSON.stringify(state.watched))
        store?.setItem(PKEY, JSON.stringify(state.progress))
    } catch {
        /* quota / private mode */
    }
}
