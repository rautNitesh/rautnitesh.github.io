"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { SearchResult, isSeriesType } from "@/lib/imdb"
import { useSearch, useSeed } from "@/lib/mv-queries"
import { Progress, WatchedItem, loadWatched, markWatched, removeWatched, setWatchedLink, watchedHref } from "@/lib/watched"
import SearchBar, { TypeFilter } from "./SearchBar"
import TitleCard from "./TitleCard"
import TitleDetail from "./TitleDetail"
import AuthPanel from "./AuthPanel"
import { useAccount } from "./useAccount"
import WatchedRow from "./WatchedRow"
import { ErrorState, GridSkeleton, useShowLoading } from "./Skeletons"
import styles from "./mv.module.scss"

function useDebounced<T>(value: T, ms: number) {
    const [v, setV] = useState(value)
    useEffect(() => {
        const t = setTimeout(() => setV(value), ms)
        return () => clearTimeout(t)
    }, [value, ms])
    // The setter skips the wait, for when the search is submitted.
    return [v, setV] as const
}

type Selection = { id: string; season?: string; episode?: string } | null

function readUrl(): Selection {
    const p = new URLSearchParams(window.location.search)
    const id = p.get("t")
    return id ? { id, season: p.get("s") ?? undefined, episode: p.get("e") ?? undefined } : null
}

export default function MvClient() {
    const [input, setInput] = useState("")
    const [filter, setFilter] = useState<TypeFilter>("all")
    const [selected, setSelected] = useState<Selection>(null)
    const [watched, setWatched] = useState<WatchedItem[]>([])
    const [syncVersion, setSyncVersion] = useState(0)
    // The local cache changed underneath us (sync or logout): read it again.
    const refresh = useCallback(() => {
        setWatched(loadWatched())
        setSyncVersion((v) => v + 1)
    }, [])
    const account = useAccount(refresh)
    const { push } = account

    const [query, setQuery] = useDebounced(input.trim(), 350)
    const searching = query.length > 0
    const search = useSearch(query)
    const seed = useSeed(!searching)
    const active = searching ? search : seed
    const submitSearch = () => {
        const next = input.trim()
        setQuery(next)
        // Submitting the same words again retries a failed search.
        if (next && next === query && search.isError) void search.refetch()
    }

    useEffect(() => {
        setWatched(loadWatched())
        setSelected(readUrl())
        const onPop = () => setSelected(readUrl())
        window.addEventListener("popstate", onPop)
        return () => window.removeEventListener("popstate", onPop)
    }, [])

    const open = useCallback((id: string) => {
        history.pushState(null, "", `?t=${encodeURIComponent(id)}`)
        setSelected({ id })
    }, [])
    const openWatched = useCallback((it: WatchedItem) => {
        history.pushState(null, "", watchedHref(it))
        setSelected({
            id: it.id,
            season: it.isSeries ? it.season : undefined,
            episode: it.isSeries ? it.episode : undefined,
        })
    }, [])
    const close = useCallback(() => {
        history.pushState(null, "", window.location.pathname)
        setSelected(null)
    }, [])
    const mark = useCallback((item: Omit<WatchedItem, "at">) => {
        const list = markWatched(item)
        setWatched(list)
        push({ type: "watched", item: list[0] })
    }, [push])
    const remove = useCallback((id: string) => {
        setWatched(removeWatched(id))
        push({ type: "unwatched", id, at: Date.now() })
    }, [push])
    const saveLink = useCallback((item: Omit<WatchedItem, "at" | "link">, link: string | null) => {
        const list = setWatchedLink(item, link)
        setWatched(list)
        push({ type: "watched", item: list[0] })
    }, [push])
    const saveProgress = useCallback((id: string, progress: Progress) =>
        push({ type: "progress", id, progress }), [push])

    // Back to the /mv start page without reloading it.
    const resetSearch = () => {
        setInput("")
        setQuery("")
        setFilter("all")
    }

    // Filtering is derived from cached data: no network on All / Movies / Series.
    const shown: SearchResult[] = useMemo(() => {
        const data = active.data ?? []
        return filter === "all" ? data
            : data.filter((r) => (filter === "series") === isSeriesType(r.type))
    }, [active.data, filter])

    const waiting = (searching && input.trim() !== query) || active.isPending
    const showSkeleton = useShowLoading(waiting && !active.data)
    // Results stay on screen while new ones load; a thin bar says something is happening.
    const refreshing = !!active.data && (waiting || active.isPlaceholderData || active.isFetching)
    return (
        <main className={styles.page}>
            <div className="container">
                {searching || input.trim() ? (
                    <button type="button" className={styles.back} onClick={resetSearch}>← Movies &amp; Series</button>
                ) : (
                    <a href="/" className={styles.back}>← Home</a>
                )}
                <div className="section-title">
                    <h2>Movies &amp; <span>Series</span></h2>
                </div>
                <AuthPanel account={account} />
                <SearchBar value={input} onChange={setInput} onSearch={submitSearch} filter={filter} onFilter={setFilter} />
                <WatchedRow items={watched} onRemove={remove} onOpen={openWatched} />

                {showSkeleton && <GridSkeleton />}
                {active.isError && !active.data && (
                    <ErrorState
                        message="Couldn't reach the movie database."
                        onRetry={() => { void active.refetch() }}
                    />
                )}
                {!waiting && !active.isError && shown.length === 0 && (
                    <p className={styles.state}>No titles found.</p>
                )}
                {active.data && shown.length > 0 && (
                    <>
                    <div className={styles.fetch_bar} style={{ visibility: refreshing ? "visible" : "hidden" }} aria-hidden="true" />
                    <div
                        className={styles.grid}
                        aria-busy={refreshing}
                        style={{ opacity: active.isPlaceholderData ? 0.6 : 1, transition: "opacity 0.2s ease" }}
                    >
                        {shown.map((r, i) => (
                            <TitleCard key={r.id} index={i} onOpen={open}
                                id={r.id} title={r.title} year={r.year}
                                image={r.image_large ?? r.image} type={r.type} />
                        ))}
                    </div>
                    </>
                )}
            </div>
            {selected && (
                <TitleDetail
                    id={selected.id}
                    season={selected.season}
                    episode={selected.episode}
                    onMark={mark}
                    onProgress={saveProgress}
                    syncVersion={syncVersion}
                    continueLink={watched.find((w) => w.id === selected.id)?.link}
                    onSaveLink={saveLink}
                    onClose={close}
                />
            )}
        </main>
    )
}
