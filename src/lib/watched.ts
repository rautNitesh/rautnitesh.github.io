export type WatchedItem = {
    id: string
    title: string
    image: string | null
    isSeries: boolean
    season?: string
    episode?: string
    at: number
}

export const MAX_WATCHED = 10
const KEY = "mv:watched:v1"

export type StorageLike = Pick<Storage, "getItem" | "setItem">

function defaultStore(): StorageLike | null {
    try {
        return typeof window === "undefined" ? null : window.localStorage
    } catch {
        return null
    }
}

const valid = (x: any): x is WatchedItem =>
    !!x && typeof x.id === "string" && typeof x.title === "string" &&
    typeof x.isSeries === "boolean" && typeof x.at === "number"

export function loadWatched(store: StorageLike | null = defaultStore()): WatchedItem[] {
    if (!store) return []
    try {
        const raw = JSON.parse(store.getItem(KEY) ?? "[]")
        if (!Array.isArray(raw)) return []
        return raw.filter(valid).sort((a, b) => b.at - a.at).slice(0, MAX_WATCHED)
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
    const rest = loadWatched(store).filter((i) => i.id !== item.id)
    const list = [{ ...item, at: now }, ...rest].slice(0, MAX_WATCHED)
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
