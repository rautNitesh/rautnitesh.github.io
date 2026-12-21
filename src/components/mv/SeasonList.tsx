"use client"

import { useEffect, useRef, useState } from "react"
import { formatDate } from "@/lib/imdb"
import { useSeason } from "@/lib/mv-queries"
import styles from "./mv.module.scss"

type Props = {
    titleId: string
    seasons: { id: string; name: string }[]
    initialSeason?: string
    initialEpisode?: string
    onMarkEpisode: (season: string, episode: string) => void
}

export default function SeasonList({ titleId, seasons, initialSeason, initialEpisode, onMarkEpisode }: Props) {
    const [active, setActive] = useState(
        seasons.some((s) => s.id === initialSeason) ? (initialSeason as string) : seasons[0]?.id ?? "1")
    const [marked, setMarked] = useState<string | null>(null)
    const target = useRef<HTMLLIElement | null>(null)
    const { data, isPending, isError } = useSeason(titleId, active)

    // Scroll the deep-linked episode into view once, when its season has loaded.
    const focusEp = active === initialSeason ? initialEpisode : undefined
    useEffect(() => { target.current?.scrollIntoView({ block: "center" }) }, [data, focusEp])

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
            {isPending && <p className={styles.muted}>Loading episodes…</p>}
            {isError && <p className={styles.muted}>Couldn&apos;t load episodes.</p>}
            {data && data.episodes.length === 0 && <p className={styles.muted}>No episodes listed.</p>}
            {data && (
                <ol className={styles.episodes}>
                    {data.episodes.map((ep) => {
                        const key = `${active}:${ep.no}`
                        const isTarget = focusEp === ep.no
                        return (
                            <li
                                key={ep.idx}
                                ref={isTarget ? target : undefined}
                                className={isTarget ? styles.ep_active : undefined}
                            >
                                <span className={styles.ep_no}>{ep.no}</span>
                                <div>
                                    <strong>{ep.title}</strong>
                                    {ep.publishedDate && <em> · {formatDate(ep.publishedDate)}</em>}
                                    {ep.rating && ep.rating.star > 0 && <em> · ★ {ep.rating.star}</em>}
                                    {ep.plot && <p>{ep.plot}</p>}
                                    <button
                                        type="button"
                                        className={styles.mark_btn}
                                        disabled={marked === key}
                                        onClick={() => { onMarkEpisode(active, ep.no); setMarked(key) }}
                                    >
                                        {marked === key ? "Watched ✓" : "Mark watched"}
                                    </button>
                                </div>
                            </li>
                        )
                    })}
                </ol>
            )}
        </section>
    )
}
