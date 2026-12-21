"use client"

import { useEffect, useRef, useState } from "react"
import { PLAYER_SRC, formatDate } from "@/lib/imdb"
import { useTitle } from "@/lib/mv-queries"
import { WatchedItem } from "@/lib/watched"
import SeasonList from "./SeasonList"
import { DetailSkeleton } from "./Skeletons"
import styles from "./mv.module.scss"

function People({ label, list }: { label: string; list?: { name: string }[] }) {
    if (!list?.length) return null
    return (
        <p className={styles.people}>
            <span>{label}</span> {list.map((p) => p.name).join(", ")}
        </p>
    )
}

type Props = {
    id: string
    season?: string
    episode?: string
    onMark: (item: Omit<WatchedItem, "at">) => void
    onClose: () => void
}

export default function TitleDetail({ id, season, episode, onMark, onClose }: Props) {
    const { data, isError: error } = useTitle(id)
    const [movieDone, setMovieDone] = useState(false)
    const panel = useRef<HTMLDivElement>(null)

    useEffect(() => setMovieDone(false), [id])

    // Esc to close, lock scroll, focus trap, restore focus.
    useEffect(() => {
        const prev = document.activeElement as HTMLElement | null
        const prevOverflow = document.body.style.overflow
        document.body.style.overflow = "hidden"
        panel.current?.focus()
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") return onClose()
            if (e.key !== "Tab" || !panel.current) return
            const f = panel.current.querySelectorAll<HTMLElement>(
                'button:not([disabled]), a[href], input, [tabindex]:not([tabindex="-1"])')
            if (!f.length) return
            const first = f[0], last = f[f.length - 1]
            if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
                e.preventDefault(); last.focus()
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault(); first.focus()
            }
        }
        document.addEventListener("keydown", onKey)
        return () => {
            document.removeEventListener("keydown", onKey)
            document.body.style.overflow = prevOverflow
            prev?.focus?.()
        }
    }, [onClose])

    const src = PLAYER_SRC(id)
    const star = data?.rating?.star ?? 0
    const release = formatDate(data?.releaseDetailed?.date)

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div
                className={styles.drawer}
                role="dialog"
                aria-modal="true"
                aria-label={data?.title ?? "Title details"}
                tabIndex={-1}
                ref={panel}
                onClick={(e) => e.stopPropagation()}
            >
                <button className={styles.close} onClick={onClose} aria-label="Close details">×</button>

                {error && <p className={styles.state}>Couldn&apos;t load this title. Try again later.</p>}
                {!error && !data && <DetailSkeleton />}

                {data && (
                    <>
                        <div className={styles.detail_body}>
                            <div className={styles.detail_poster}>
                                {data.image ? <img src={data.image} alt={data.title} /> : <span className={styles.no_poster}>No poster</span>}
                            </div>
                            <div className={styles.detail_info}>
                                <h2>{data.title}</h2>
                                <div className={styles.chips}>
                                    <span className={styles.chip}>{data.isSeries ? "Series" : "Movie"}</span>
                                    {data.year ? <span className={styles.chip}>{data.year}</span> : null}
                                    <span className={styles.chip + " " + styles.chip_gold}>
                                        {star > 0 ? `★ ${star}` : "Not rated"}
                                    </span>
                                    {data.runtime && <span className={styles.chip}>{data.runtime}</span>}
                                </div>
                                {!data.isReleased && release && (
                                    <p className={styles.release}>Releases {release}</p>
                                )}
                                {data.isReleased && release && <p className={styles.muted}>Released {release}</p>}
                                {data.genre && data.genre.length > 0 && (
                                    <p className={styles.genres}>{data.genre.join(" · ")}</p>
                                )}
                                {data.plot && <p className={styles.plot}>{data.plot}</p>}
                                <People label="Directors" list={data.directors_v2} />
                                <People label="Writers" list={data.writers_v2} />
                                <People label="Cast" list={data.actors_v2} />
                                {!data.isSeries && (
                                    <button
                                        type="button"
                                        className={styles.cta_secondary}
                                        disabled={movieDone}
                                        onClick={() => {
                                            onMark({ id, title: data.title, image: data.image, isSeries: false })
                                            setMovieDone(true)
                                        }}
                                    >
                                        {movieDone ? "Watched ✓" : "Mark watched"}
                                    </button>
                                )}
                                <a className={styles.cta_secondary} href={data.imdb} target="_blank" rel="noopener noreferrer">
                                    View on IMDb
                                </a>
                            </div>
                        </div>

                        <section className={styles.watch}>
                            <h4>Watch</h4>
                            {src ? (
                                <iframe src={src} title={`Watch ${data.title}`} allowFullScreen />
                            ) : (
                                <p className={styles.muted}>No playable source configured.</p>
                            )}
                        </section>

                        {data.isSeries && data.all_seasons && (
                            <SeasonList
                                titleId={id}
                                seasons={data.all_seasons}
                                initialSeason={season}
                                initialEpisode={episode}
                                onMarkEpisode={(s, e) =>
                                    onMark({ id, title: data.title, image: data.image, isSeries: true, season: s, episode: e })}
                            />
                        )}
                    </>
                )}
            </div>
        </div>
    )
}
