"use client"

import { useEffect, useState } from "react"
import { Season, formatDate, getSeason } from "@/lib/imdb"
import styles from "./mv.module.scss"

type Props = { titleId: string; seasons: { id: string; name: string }[] }

export default function SeasonList({ titleId, seasons }: Props) {
    const [active, setActive] = useState(seasons[0]?.id ?? "1")
    const [data, setData] = useState<Season | null>(null)
    const [error, setError] = useState(false)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const ctrl = new AbortController()
        setLoading(true)
        setError(false)
        getSeason(titleId, active, ctrl.signal)
            .then((s) => { setData(s); setLoading(false) })
            .catch((e) => { if (e.name !== "AbortError") { setError(true); setLoading(false) } })
        return () => ctrl.abort()
    }, [titleId, active])

    if (!seasons.length) return null

    return (
        <section className={styles.seasons}>
            <h4>Episodes</h4>
            <div className={styles.tabs} role="tablist">
                {seasons.map((s) => (
                    <button
                        key={s.id}
                        role="tab"
                        aria-selected={active === s.id}
                        className={styles.tab + (active === s.id ? " " + styles.active : "")}
                        onClick={() => setActive(s.id)}
                    >
                        {s.id}
                    </button>
                ))}
            </div>
            {loading && <p className={styles.muted}>Loading episodes…</p>}
            {error && <p className={styles.muted}>Couldn&apos;t load episodes.</p>}
            {!loading && !error && data && data.episodes.length === 0 && (
                <p className={styles.muted}>No episodes listed.</p>
            )}
            {!loading && !error && data && (
                <ol className={styles.episodes}>
                    {data.episodes.map((ep) => (
                        <li key={ep.idx}>
                            <span className={styles.ep_no}>{ep.no}</span>
                            <div>
                                <strong>{ep.title}</strong>
                                {ep.publishedDate && <em> · {formatDate(ep.publishedDate)}</em>}
                                {ep.rating && ep.rating.star > 0 && <em> · ★ {ep.rating.star}</em>}
                                {ep.plot && <p>{ep.plot}</p>}
                            </div>
                        </li>
                    ))}
                </ol>
            )}
        </section>
    )
}
