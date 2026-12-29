"use client"

import styles from "./nepse.module.scss"

export type Range = "6M" | "1Y" | "5Y"
const RANGES: Record<Range, number> = { "6M": 115, "1Y": 230, "5Y": Infinity }

export const sliceRange = <T,>(data: T[], range: Range) =>
    RANGES[range] === Infinity ? data : data.slice(-RANGES[range])

export function RangeTabs({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
    return (
        <div className={styles.range_tabs} role="group" aria-label="Period">
            {(Object.keys(RANGES) as Range[]).map((r) => (
                <button key={r} type="button" aria-pressed={r === value} onClick={() => onChange(r)}>{r}</button>
            ))}
        </div>
    )
}

export const tone = (n: number) => (n > 0 ? styles.gain : n < 0 ? styles.loss : "")

export function Status({ error, retry }: { error?: string; retry?: () => void }) {
    if (!error) return <p className={styles.note} role="status">Loading your portfolio…</p>
    return (
        <div className={styles.narrow}>
            <p className={styles.error} role="alert">Could not load your data: {error}</p>
            <button type="button" className={styles.primary} onClick={retry}>Try again</button>
        </div>
    )
}

/** NEPSE closes for holidays, so only warn after a clear gap. */
export function StaleNotice({ latest }: { latest: string | null }) {
    const days = latest ? (Date.now() - Date.parse(latest)) / 86_400_000 : Infinity
    if (days <= 4) return null
    return (
        <p className={styles.stale} role="status">
            {latest
                ? `Prices were last updated on ${latest}. Figures may be out of date.`
                : "Market prices are not loaded yet, so figures use the prices in your file."}
        </p>
    )
}
