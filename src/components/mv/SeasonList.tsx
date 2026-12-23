"use client"

import { KeyboardEvent, useEffect, useMemo, useRef, useState } from "react"
import { formatDate } from "@/lib/imdb"
import { useSeasonsCache } from "@/lib/mv-queries"
import {
    EpisodeRef, Progress, SeasonStatus, isEpisodeWatched, loadProgress, markEpisode, nextEpisode, seasonStatus, unmarkEpisode,
} from "@/lib/watched"
import { EpisodesSkeleton, ErrorState, useShowLoading } from "./Skeletons"
import styles from "./mv.module.scss"

type Props = {
    titleId: string
    seasons: { id: string; name: string }[]
    initialSeason?: string
    initialEpisode?: string
    onMarkEpisode: (season: string, episode: string) => void
    onProgress: (id: string, p: Progress) => void
    syncVersion: number
}

const label = (s: { id: string; name: string }) => s.name || `Season ${s.id}`

function StatusLine({ st }: { st: SeasonStatus }) {
    if (st.state === "done") return <span className={styles.st_done}>✓ Watched</span>
    if (st.state === "none") return <span>Not started</span>
    if (st.total) return <span className={styles.st_part}>{st.watched}/{st.total} watched</span>
    if (st.upTo) return <span className={styles.st_part}>Up to E{st.upTo}</span>
    return <span className={styles.st_part}>Partly watched</span>
}

export default function SeasonList({ titleId, seasons, initialSeason, initialEpisode, onMarkEpisode, onProgress, syncVersion }: Props) {
    const [progress, setProgress] = useState(() => loadProgress(titleId))
    const [active, setActive] = useState(() => {
        if (seasons.some((s) => s.id === initialSeason)) return initialSeason as string
        const resume = loadProgress(titleId).upTo?.season
        return seasons.some((s) => s.id === resume) ? (resume as string) : seasons[0]?.id ?? "1"
    })
    const [focus, setFocus] = useState<EpisodeRef | null>(
        initialSeason && initialEpisode ? { season: initialSeason, episode: initialEpisode } : null)
    const target = useRef<HTMLLIElement | null>(null)
    const tabRefs = useRef(new Map<string, HTMLButtonElement>())

    useEffect(() => setProgress(loadProgress(titleId)), [titleId, syncVersion])

    // Load the open season, the one you're on and the one after it (to name "Up next").
    const ids = useMemo(() => seasons.map((s) => s.id), [seasons])
    const fetchSet = useMemo(() => {
        const set = new Set([active])
        const at = progress.upTo ? ids.indexOf(progress.upTo.season) : -1
        if (at >= 0) { set.add(ids[at]); if (ids[at + 1]) set.add(ids[at + 1]) }
        return set
    }, [active, ids, progress.upTo])
    const results = useSeasonsCache(titleId, ids, fetchSet)
    const episodesOf = (i: number) => results[i]?.data?.episodes.map((e) => e.no)

    const i = ids.indexOf(active)
    const current = results[i]
    const data = current?.data
    const showSkeleton = useShowLoading(!!current?.isPending)
    const statuses = seasons.map((s, j) => seasonStatus(progress, s.id, episodesOf(j)))
    const upNext = nextEpisode(progress, seasons.map((s, j) => ({ id: s.id, episodes: episodesOf(j) })))
    const upNextTitle = upNext &&
        results[ids.indexOf(upNext.season)]?.data?.episodes.find((e) => e.no === upNext.episode)?.title
    const caughtUp = !upNext && !!progress.upTo && statuses.every((st) => st.state === "done")

    // Bring the focused episode into view once its season has rendered.
    const focusEp = focus && focus.season === active ? focus.episode : undefined
    useEffect(() => { target.current?.scrollIntoView({ block: "center", behavior: "smooth" }) }, [data, focusEp])
    useEffect(() => { tabRefs.current.get(active)?.scrollIntoView({ block: "nearest", inline: "nearest" }) }, [active])

    const select = (id: string) => { setActive(id); setFocus(null) }

    const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
        const jump = e.key === "Home" ? 0 : e.key === "End" ? ids.length - 1 : -1
        if (!step && jump < 0) return
        e.preventDefault()
        const next = ids[jump >= 0 ? jump : (i + step + ids.length) % ids.length]
        select(next)
        tabRefs.current.get(next)?.focus()
    }

    const commit = (ref: EpisodeRef) => {
        const { progress: next, advanced } = markEpisode(titleId, ref)
        setProgress(next)
        onProgress(titleId, next)
        // Only move "Continue watching" forward, never back to an older episode.
        if (advanced) onMarkEpisode(ref.season, ref.episode)
    }
    const toggle = (ref: EpisodeRef) => {
        if (!isEpisodeWatched(progress, ref)) return commit(ref)
        const next = unmarkEpisode(titleId, ref)
        setProgress(next)
        onProgress(titleId, next)
    }

    if (!seasons.length) return null
    const st = statuses[i]
    const last = data?.episodes[data.episodes.length - 1]

    return (
        <section className={styles.seasons}>
            <div className={styles.season_head}>
                <h4>Episodes</h4>
                {upNext && (
                    <button
                        type="button"
                        className={styles.up_next}
                        onClick={() => { setActive(upNext.season); setFocus(upNext) }}
                    >
                        <span>{progress.upTo ? "Up next" : "Start"}</span>
                        <strong>S{upNext.season} · E{upNext.episode}</strong>
                        {upNextTitle && <em>{upNextTitle}</em>}
                    </button>
                )}
                {caughtUp && <p className={styles.caught_up}>✓ All caught up</p>}
            </div>

            <div className={styles.season_strip} role="tablist" aria-label="Seasons" onKeyDown={onTabKey}>
                {seasons.map((s, j) => {
                    const on = s.id === active
                    const sj = statuses[j]
                    const pct = sj.state === "done" ? 100 : sj.state === "partial" && sj.total ? (100 * (sj.watched ?? 0)) / sj.total : 0
                    return (
                        <button
                            key={s.id}
                            ref={(el) => { el ? tabRefs.current.set(s.id, el) : tabRefs.current.delete(s.id) }}
                            role="tab"
                            id={`season-tab-${s.id}`}
                            aria-selected={on}
                            aria-controls="season-panel"
                            tabIndex={on ? 0 : -1}
                            className={[styles.season_tab, on && styles.on, styles["st_" + sj.state]].filter(Boolean).join(" ")}
                            onClick={() => select(s.id)}
                        >
                            <b>{label(s)}</b>
                            <StatusLine st={sj} />
                            <i className={styles.season_bar} aria-hidden="true"><i style={{ width: `${pct}%` }} /></i>
                        </button>
                    )
                })}
            </div>

            <div id="season-panel" role="tabpanel" aria-labelledby={`season-tab-${active}`}>
                <div className={styles.season_meta}>
                    <p>
                        {label(seasons[i])}
                        {data && <> · {data.episodes.length} episode{data.episodes.length === 1 ? "" : "s"}</>}
                    </p>
                    {last && (
                        <button
                            type="button"
                            className={styles.mark_btn + (st.state === "done" ? " " + styles.mark_btn_on : "")}
                            disabled={st.state === "done"}
                            title="Marks every episode up to the end of this season"
                            onClick={() => commit({ season: active, episode: last.no })}
                        >
                            {st.state === "done" ? "Season watched ✓" : "Mark season watched"}
                        </button>
                    )}
                </div>

                {showSkeleton && !data && <EpisodesSkeleton />}
                {current?.isError && !data && (
                    <ErrorState compact message="Couldn't load episodes." onRetry={() => { void current.refetch() }} />
                )}
                {data && data.episodes.length === 0 && <p className={styles.muted}>No episodes listed.</p>}
                {data && (
                    <ol className={styles.episodes}>
                        {data.episodes.map((ep) => {
                            const ref = { season: active, episode: ep.no }
                            const done = isEpisodeWatched(progress, ref)
                            const isTarget = focusEp === ep.no
                            const isNext = upNext?.season === active && upNext.episode === ep.no
                            return (
                                <li
                                    key={ep.idx}
                                    ref={isTarget ? target : undefined}
                                    className={[isTarget && styles.ep_active, done && styles.ep_done].filter(Boolean).join(" ") || undefined}
                                >
                                    <span className={styles.ep_no}>{ep.no}</span>
                                    <div>
                                        {isNext && <span className={styles.next_tag}>Up next</span>}
                                        <strong>{ep.title}</strong>
                                        {ep.publishedDate && <em> · {formatDate(ep.publishedDate)}</em>}
                                        {ep.rating && ep.rating.star > 0 && <em> · ★ {ep.rating.star}</em>}
                                        {ep.plot && <p>{ep.plot}</p>}
                                        <button
                                            type="button"
                                            className={styles.mark_btn + (done ? " " + styles.mark_btn_on : "")}
                                            aria-pressed={done}
                                            title={done ? "Unmark this episode" : "Mark this and all earlier episodes watched"}
                                            onClick={() => toggle(ref)}
                                        >
                                            {done ? "Watched ✓" : "Mark watched"}
                                        </button>
                                    </div>
                                </li>
                            )
                        })}
                    </ol>
                )}

                {seasons.length > 1 && (
                    <nav className={styles.season_nav} aria-label="Season navigation">
                        {i > 0 ? (
                            <button type="button" onClick={() => select(ids[i - 1])}>← {label(seasons[i - 1])}</button>
                        ) : <span />}
                        {i < ids.length - 1 && (
                            <button type="button" onClick={() => select(ids[i + 1])}>{label(seasons[i + 1])} →</button>
                        )}
                    </nav>
                )}
            </div>
        </section>
    )
}
