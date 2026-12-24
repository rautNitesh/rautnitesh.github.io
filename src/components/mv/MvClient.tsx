"use client"

import { useEffect, useMemo, useState } from "react"
import { SearchResult, isSeriesType } from "@/lib/imdb"
import { useSearch, useSeed } from "@/lib/mv-queries"
import SearchBar, { TypeFilter } from "./SearchBar"
import TitleCard from "./TitleCard"
import AuthPanel from "./AuthPanel"
import { useMv } from "./MvProvider"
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

export default function MvClient() {
    const [input, setInput] = useState("")
    const [filter, setFilter] = useState<TypeFilter>("all")
    const [urlRead, setUrlRead] = useState(false)
    const { account, watched, remove } = useMv()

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

    // The search lives in the URL, so Back from a title page returns to the same results.
    useEffect(() => {
        const p = new URLSearchParams(window.location.search)
        const q = p.get("q") ?? ""
        setInput(q)
        setQuery(q.trim())
        const type = p.get("type")
        if (type === "movie" || type === "series") setFilter(type)
        setUrlRead(true)
    }, [setQuery])
    useEffect(() => {
        if (!urlRead) return
        const p = new URLSearchParams()
        if (query) p.set("q", query)
        if (filter !== "all") p.set("type", filter)
        const search = p.toString()
        window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname)
    }, [urlRead, query, filter])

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
                <WatchedRow items={watched} onRemove={remove} />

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
                            <TitleCard key={r.id} index={i}
                                id={r.id} title={r.title} year={r.year}
                                image={r.image_large ?? r.image} type={r.type} />
                        ))}
                    </div>
                    </>
                )}
            </div>
        </main>
    )
}
