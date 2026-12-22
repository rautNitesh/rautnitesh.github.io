"use client"

import { ReactNode, useEffect, useState } from "react"
import Skeleton, { SkeletonTheme } from "react-loading-skeleton"
import "react-loading-skeleton/dist/skeleton.css"
import styles from "./mv.module.scss"

/* ---------- Theme ----------
 * Muted-navy bones that read on both the page ($bg-dark) and cards ($bg-card), with a soft
 * sweep. The sweep is turned off for people who ask the OS for reduced motion.
 */
function useReducedMotion() {
    const [reduced, setReduced] = useState(false)
    useEffect(() => {
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
        const on = () => setReduced(mq.matches)
        on()
        mq.addEventListener("change", on)
        return () => mq.removeEventListener("change", on)
    }, [])
    return reduced
}

export function SkeletonProvider({ children }: { children: ReactNode }) {
    const reduced = useReducedMotion()
    return (
        <SkeletonTheme
            baseColor="rgba(107, 122, 144, 0.14)"
            highlightColor="rgba(107, 122, 144, 0.28)"
            duration={1.6}
            enableAnimation={!reduced}
        >
            {children}
        </SkeletonTheme>
    )
}

/* ---------- Timing ----------
 * Don't flash a skeleton for fast (cached) responses: show it only after `delay` ms,
 * and once shown keep it for at least `minDuration` ms so it doesn't flicker away.
 */
export function useShowLoading(loading: boolean, delay = 200, minDuration = 400) {
    const [show, setShow] = useState(false)
    const [shownAt, setShownAt] = useState(0)
    useEffect(() => {
        if (loading && !show) {
            const t = setTimeout(() => { setShow(true); setShownAt(Date.now()) }, delay)
            return () => clearTimeout(t)
        }
        if (!loading && show) {
            const t = setTimeout(() => setShow(false), Math.max(0, minDuration - (Date.now() - shownAt)))
            return () => clearTimeout(t)
        }
    }, [loading, show, shownAt, delay, minDuration])
    return show
}

/**
 * One polite announcement for a loading region. Children render directly (so grid/flex
 * layouts still apply) and each top-level bone is marked aria-hidden by its caller.
 */
function Loading({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
    return (
        <div className={className} aria-busy="true">
            <span role="status" className={styles.sr_only}>{label}</span>
            {children}
        </div>
    )
}

/* ---------- Layout-matched skeletons ---------- */

export function GridSkeleton({ count = 8 }: { count?: number }) {
    return (
        <Loading label="Loading titles…" className={styles.grid}>
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className={styles.card + " " + styles.card_skel} aria-hidden="true">
                    <div className={styles.poster}><Skeleton containerClassName={styles.fill} className={styles.fill} borderRadius={0} /></div>
                    <div className={styles.card_body}>
                        <h3><Skeleton width="80%" /></h3>
                        <p><Skeleton width="45%" /></p>
                    </div>
                </div>
            ))}
        </Loading>
    )
}

export function DetailSkeleton() {
    return (
        <Loading label="Loading title details…" className={styles.detail_body}>
            <div className={styles.detail_poster} aria-hidden="true"><Skeleton containerClassName={styles.fill} className={styles.fill} borderRadius={8} /></div>
            <div className={styles.detail_info} aria-hidden="true">
                <h2><Skeleton width="65%" /></h2>
                <div className={styles.chips}>
                    {[64, 48, 72].map((w) => <Skeleton key={w} width={w} height={26} borderRadius={6} inline />)}
                </div>
                <p className={styles.genres}><Skeleton width="40%" /></p>
                <p className={styles.plot}><Skeleton count={3} /><Skeleton width="60%" /></p>
                <p className={styles.people}><Skeleton width="55%" /></p>
                <p className={styles.people}><Skeleton width="70%" /></p>
                <div className={styles.skel_row}>
                    <Skeleton width={130} height={38} borderRadius={6} inline />
                    <Skeleton width={130} height={38} borderRadius={6} inline />
                </div>
            </div>
        </Loading>
    )
}

export function EpisodesSkeleton({ count = 4 }: { count?: number }) {
    return (
        <Loading label="Loading episodes…">
            <ol className={styles.episodes} aria-hidden="true">
                {Array.from({ length: count }).map((_, i) => (
                    <li key={i}>
                        <span className={styles.ep_no}><Skeleton width={16} /></span>
                        <div className={styles.grow}>
                            <strong><Skeleton width="55%" /></strong>
                            <p><Skeleton count={2} /></p>
                            <Skeleton width={110} height={24} borderRadius={6} />
                        </div>
                    </li>
                ))}
            </ol>
        </Loading>
    )
}

export function SeasonsSkeleton() {
    return (
        <Loading label="Loading seasons…" className={styles.seasons}>
            <h4 aria-hidden="true"><Skeleton width={110} /></h4>
            <div className={styles.skel_row} aria-hidden="true">
                {[0, 1, 2, 3].map((i) => <Skeleton key={i} width={118} height={58} borderRadius={10} inline />)}
            </div>
            <EpisodesSkeleton count={3} />
        </Loading>
    )
}

/* ---------- Images ----------
 * Bone until the image arrives, then fade it in; fall back to a label if it fails.
 * The wrapper keeps its aspect ratio throughout, so nothing shifts.
 */
export function Poster({ src, alt = "", eager = false }: { src?: string | null; alt?: string; eager?: boolean }) {
    const [state, setState] = useState<"loading" | "loaded" | "error">(src ? "loading" : "error")
    useEffect(() => setState(src ? "loading" : "error"), [src])
    if (state === "error") return <span className={styles.no_poster}>No poster</span>
    return (
        <>
            {state === "loading" && <Skeleton containerClassName={styles.fill_abs} className={styles.fill} borderRadius={0} />}
            <img
                src={src as string}
                alt={alt}
                loading={eager ? "eager" : "lazy"}
                decoding="async"
                className={styles.fade_img + (state === "loaded" ? " " + styles.loaded : "")}
                // Cached images can finish before hydration attaches onLoad.
                ref={(img) => { if (img?.complete && img.naturalWidth > 0 && state === "loading") setState("loaded") }}
                onLoad={() => setState("loaded")}
                onError={() => setState("error")}
            />
        </>
    )
}

export function ErrorState({ message, onRetry, compact }: { message: string; onRetry?: () => void; compact?: boolean }) {
    return (
        <div className={compact ? styles.error_compact : styles.state} role="alert">
            <p>{message}</p>
            {onRetry && <button type="button" className={styles.retry} onClick={onRetry}>Try again</button>}
        </div>
    )
}
