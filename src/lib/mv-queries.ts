import { keepPreviousData, useQueries, useQuery } from "@tanstack/react-query"
import { SEED_IDS, getSeason, getTitle, searchTitles, SearchResult } from "./imdb"

const MIN = 60 * 1000

// Cached for the session: switching filters or reopening a title never refetches
// while data is fresh. Signals are forwarded so React Query aborts stale requests.
export const useSearch = (q: string) =>
    useQuery({
        queryKey: ["search", q.toLowerCase()],
        queryFn: ({ signal }) => searchTitles(q, signal),
        enabled: q.length > 0,
        staleTime: 10 * MIN,
        placeholderData: keepPreviousData,
    })

export const useSeed = (enabled: boolean) =>
    useQuery({
        queryKey: ["seed"],
        enabled,
        staleTime: 30 * MIN,
        queryFn: async ({ signal }): Promise<SearchResult[]> => {
            const settled = await Promise.allSettled(SEED_IDS.map((id) => getTitle(id, signal)))
            const ok = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []))
            if (!ok.length) throw new Error("seed failed")
            return ok.map((t) => ({
                id: t.id, title: t.title, year: t.year, image: t.image,
                type: t.isSeries ? "tvSeries" : "movie",
            }))
        },
    })

export const useTitle = (id: string) =>
    useQuery({
        queryKey: ["title", id],
        queryFn: ({ signal }) => getTitle(id, signal),
        staleTime: 30 * MIN,
    })

export const useSeason = (id: string, season: string, enabled = true) =>
    useQuery({
        enabled,
        queryKey: ["season", id, season],
        queryFn: ({ signal }) => getSeason(id, season, signal),
        staleTime: 30 * MIN,
    })

/**
 * Every season's episodes as far as the cache knows them. Only seasons in `fetch` hit the
 * network; the rest return cached data (or nothing) and update when they load later.
 */
export const useSeasonsCache = (id: string, seasons: string[], fetch: Set<string>) =>
    useQueries({
        queries: seasons.map((season) => ({
            queryKey: ["season", id, season],
            queryFn: ({ signal }: { signal: AbortSignal }) => getSeason(id, season, signal),
            staleTime: 30 * MIN,
            enabled: fetch.has(season),
        })),
    })
