"use client"

import { useEffect, useState } from "react"
import { useSeason, useTitle } from "@/lib/mv-queries"
import { safeLink } from "@/lib/watched"
import { useMv } from "./MvProvider"
import SeasonList from "./SeasonList"
import { ErrorState, SeasonsSkeleton, useShowLoading } from "./Skeletons"
import styles from "./mv.module.scss"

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

type Props = { id: string; title: string; image: string | null; isSeries: boolean }

/** What a visitor can do with a title: mark it, keep a continue link, track episodes. */
export default function TitleActions({ id, title, image, isSeries: knownSeries }: Props) {
    const { watched, syncVersion, mark, saveLink, saveProgress } = useMv()
    // Episodes come from the same API as before, so saved progress keeps matching.
    const { data, isError, refetch } = useTitle(id)
    // That API sometimes labels a series as a movie and omits its seasons. Season 1 of such a
    // title still lists every season, and has no episodes for a real movie: use it to decide.
    const probe = useSeason(id, "1", !!data && !data.all_seasons?.length)
    const seasons = data?.all_seasons?.length ? data.all_seasons
        : probe.data?.episodes.length ? probe.data.all_seasons ?? [{ id: "1", name: "Season 1", api_path: "" }]
        : null
    const isSeries = knownSeries || !!data?.isSeries || !!seasons
    const probing = probe.isPending && probe.fetchStatus === "fetching"
    // Until the API answers, a title may still turn out to be a series.
    const unsure = !knownSeries && ((!data && !isError) || probing)
    const showSeasonsSkeleton = useShowLoading(probing || (knownSeries && !data && !isError))
    // Per visit: a history entry may only hold a continue link, which is not "watched".
    const [movieDone, setMovieDone] = useState(false)
    useEffect(() => setMovieDone(false), [id])
    // Read after mount: during an in-app navigation the address is updated only then.
    const [start, setStart] = useState<{ season?: string; episode?: string } | null>(null)
    useEffect(() => {
        const p = new URLSearchParams(window.location.search)
        setStart({ season: p.get("s") ?? undefined, episode: p.get("e") ?? undefined })
    }, [id])
    const entry = watched.find((w) => w.id === id)

    return (
        <>
            <div className={styles.actions}>
                {!isSeries && !unsure && (
                    <button type="button" className={styles.cta_secondary} disabled={movieDone}
                        onClick={() => {
                            mark({ id, title, image, isSeries: false })
                            setMovieDone(true)
                        }}>
                        {movieDone ? "Watched ✓" : "Mark watched"}
                    </button>
                )}
                <a className={styles.cta_secondary} href={`https://www.imdb.com/title/${id}`} target="_blank" rel="noopener noreferrer">
                    View on IMDb
                </a>
                <ContinueLink link={entry?.link} onSave={(l) => saveLink({ id, title, image, isSeries }, l)} />
            </div>

            {(isError && !data) || (probe.isError && !probe.data) ? (
                <ErrorState compact message="Couldn't load episodes and watch tracking."
                    onRetry={() => { void (data ? probe.refetch() : refetch()) }} />
            ) : null}
            {showSeasonsSkeleton && !seasons && <SeasonsSkeleton />}
            {seasons && start && (
                <SeasonList
                    titleId={id}
                    seasons={seasons}
                    initialSeason={start.season}
                    initialEpisode={start.episode}
                    onProgress={saveProgress}
                    syncVersion={syncVersion}
                    onMarkEpisode={(s, e) => mark({ id, title, image, isSeries: true, season: s, episode: e })}
                />
            )}
        </>
    )
}
