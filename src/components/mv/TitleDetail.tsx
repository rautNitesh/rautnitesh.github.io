"use client"

import { useEffect, useRef, useState } from "react"
import { PLAYER_SRC, formatDate } from "@/lib/imdb"
import { useSeason, useTitle } from "@/lib/mv-queries"
import { Progress, WatchedItem, safeLink } from "@/lib/watched"
import SeasonList from "./SeasonList"
import Skeleton from "react-loading-skeleton"
import { DetailSkeleton, ErrorState, Poster, SeasonsSkeleton, useShowLoading } from "./Skeletons"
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
    onProgress: (id: string, p: Progress) => void
    syncVersion: number
    continueLink?: string
    onSaveLink: (item: Omit<WatchedItem, "at" | "link">, link: string | null) => void
    onClose: () => void
}

function ContinueLink({ link, onSave }: { link?: string; onSave: (link: string | null) => void }) {
    const [value, setValue] = useState(link ?? "")
    const [error, setError] = useState(false)
    useEffect(() => { setValue(link ?? ""); setError(false) }, [link])

    return (
        <form
            className={styles.continue_link}
            onSubmit={(e) => {
                e.preventDefault()
                const safe = safeLink(value)
                setError(!safe)
                if (safe) onSave(safe)
            }}
        >
            <label htmlFor="continue-link">Where you left off</label>
            <div>
                <input
                    id="continue-link"
                    type="url"
                    inputMode="url"
                    placeholder="Paste the link to the episode you're on"
                    value={value}
                    onChange={(e) => { setValue(e.target.value); setError(false) }}
                    aria-invalid={error}
                />
                <button type="submit" className={styles.mark_btn}>{link ? "Update" : "Save"}</button>
                {link && (
                    <button type="button" className={styles.mark_btn} onClick={() => onSave(null)}>Clear</button>
                )}
            </div>
            {error && <p className={styles.muted}>Enter a full http(s) link of at most 2000 characters.</p>}
            {link && !error && <p className={styles.muted}>Continue watching opens this link.</p>}
        </form>
    )
}

export default function TitleDetail({ id, season, episode, onMark, onProgress, syncVersion, continueLink, onSaveLink, onClose }: Props) {
    const { data, isError: error, refetch } = useTitle(id)
    const showSkeleton = useShowLoading(!data && !error)
    // The API sometimes labels a series as a movie and omits its seasons. Season 1 of such a
    // title still lists every season, and has no episodes for a real movie: use it to decide.
    const probe = useSeason(id, "1", !!data && !data.all_seasons?.length)
    const seasons = data?.all_seasons?.length ? data.all_seasons
        : probe.data?.episodes.length ? probe.data.all_seasons ?? [{ id: "1", name: "Season 1", api_path: "" }]
        : null
    const isSeries = !!data && (!!data.isSeries || !!seasons)
    const probing = probe.isPending && probe.fetchStatus === "fetching"
    const showSeasonsSkeleton = useShowLoading(probing)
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

                {error && !data && (
                    <ErrorState message="Couldn't load this title." onRetry={() => { void refetch() }} />
                )}
                {showSkeleton && !data && <DetailSkeleton />}

                {data && (
                    <>
                        <div className={styles.detail_body}>
                            <div className={styles.detail_poster}>
                                <Poster src={data.image} alt={data.title} eager />
                            </div>
                            <div className={styles.detail_info}>
                                <h2>{data.title}</h2>
                                <div className={styles.chips}>
                                    <span className={styles.chip}>{isSeries ? "Series" : probing ? <Skeleton width={44} /> : "Movie"}</span>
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
                                {!isSeries && !probing && (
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
                                <ContinueLink
                                    link={continueLink}
                                    onSave={(l) => onSaveLink({ id, title: data.title, image: data.image, isSeries }, l)}
                                />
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

                        {showSeasonsSkeleton && !seasons && <SeasonsSkeleton />}
                        {seasons && (
                            <SeasonList
                                titleId={id}
                                seasons={seasons}
                                initialSeason={season}
                                initialEpisode={episode}
                                onProgress={onProgress}
                                syncVersion={syncVersion}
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
