"use client"

import { useCallback, useEffect, useState } from "react"
import { SEED_IDS, SearchResult, getTitle, isSeriesType, searchTitles } from "@/lib/imdb"
import SearchBar, { TypeFilter } from "./SearchBar"
import TitleCard from "./TitleCard"
import TitleDetail from "./TitleDetail"
import { GridSkeleton } from "./Skeletons"
import styles from "./mv.module.scss"

export default function MvClient() {
    const [query, setQuery] = useState("")
    const [filter, setFilter] = useState<TypeFilter>("all")
    const [results, setResults] = useState<SearchResult[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)
    const [selected, setSelected] = useState<string | null>(null)

    // Deep link: /mv?t=tt...
    useEffect(() => {
        const read = () => setSelected(new URLSearchParams(window.location.search).get("t"))
        read()
        window.addEventListener("popstate", read)
        return () => window.removeEventListener("popstate", read)
    }, [])

    const open = useCallback((id: string) => {
        history.pushState(null, "", `?t=${encodeURIComponent(id)}`)
        setSelected(id)
    }, [])
    const close = useCallback(() => {
        history.pushState(null, "", window.location.pathname)
        setSelected(null)
    }, [])

    // Debounced search (or seeded list when empty); stale requests aborted.
    useEffect(() => {
        const q = query.trim()
        const ctrl = new AbortController()
        setLoading(true)
        setError(false)
        const timer = setTimeout(async () => {
            try {
                if (q) {
                    setResults(await searchTitles(q, ctrl.signal))
                } else {
                    const settled = await Promise.allSettled(SEED_IDS.map((id) => getTitle(id, ctrl.signal)))
                    if (ctrl.signal.aborted) return
                    const ok = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []))
                    if (!ok.length) throw new Error("seed failed")
                    setResults(ok.map((t) => ({
                        id: t.id, title: t.title, year: t.year, image: t.image,
                        type: t.isSeries ? "tvSeries" : "movie",
                    })))
                }
                setLoading(false)
            } catch (e) {
                if ((e as Error).name === "AbortError") return
                setError(true)
                setLoading(false)
            }
        }, q ? 350 : 0)
        return () => { clearTimeout(timer); ctrl.abort() }
    }, [query])

    const shown = results.filter((r) =>
        filter === "all" ? true : filter === "series" ? isSeriesType(r.type) : !isSeriesType(r.type))

    return (
        <main className={styles.page}>
            <div className="container">
                <a href="/" className={styles.back}>← Home</a>
                <div className="section-title">
                    <h2>Movies &amp; <span>Series</span></h2>
                </div>
                <SearchBar value={query} onChange={setQuery} filter={filter} onFilter={setFilter} />

                {loading && <GridSkeleton />}
                {!loading && error && (
                    <p className={styles.state}>Couldn&apos;t reach the movie database. Try again later.</p>
                )}
                {!loading && !error && shown.length === 0 && (
                    <p className={styles.state}>No titles found.</p>
                )}
                {!loading && !error && shown.length > 0 && (
                    <div className={styles.grid}>
                        {shown.map((r, i) => (
                            <TitleCard key={r.id} index={i} onOpen={open}
                                id={r.id} title={r.title} year={r.year}
                                image={r.image_large ?? r.image} type={r.type} />
                        ))}
                    </div>
                )}
            </div>
            {selected && <TitleDetail id={selected} onClose={close} />}
        </main>
    )
}
