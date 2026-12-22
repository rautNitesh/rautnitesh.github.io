import { WatchedItem, watchedHref } from "@/lib/watched"
import styles from "./mv.module.scss"

type Props = {
    items: WatchedItem[]
    onRemove: (id: string) => void
    onOpen: (item: WatchedItem) => void
}

export default function WatchedRow({ items, onRemove, onOpen }: Props) {
    if (!items.length) return null
    return (
        <section className={styles.watched_row} aria-label="Continue watching">
            <h3>Continue <span>watching</span></h3>
            <ul>
                {items.map((it) => (
                    <li key={it.id}>
                        <a
                            href={it.link ?? watchedHref(it)}
                            {...(it.link
                                ? { target: "_blank", rel: "noopener noreferrer", title: `Continue at ${new URL(it.link).host}` }
                                : {
                                    onClick: (e: React.MouseEvent) => {
                                        // Keep the SPA (and React Query cache) alive; let modified clicks open a new tab.
                                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
                                        e.preventDefault()
                                        onOpen(it)
                                    },
                                })}
                        >
                            <div className={styles.watched_poster}>
                                {it.image ? <img src={it.image} alt="" loading="lazy" /> : <span className={styles.no_poster}>No poster</span>}
                            </div>
                            <strong>{it.title}</strong>
                            <em>
                                {it.isSeries && it.season && it.episode ? `S${it.season} · E${it.episode}` : "Watched"}
                                {it.link && " · Resume ↗"}
                            </em>
                        </a>
                        {it.link && (
                            <button type="button" className={styles.watched_details} onClick={() => onOpen(it)}>
                                Details
                            </button>
                        )}
                        <button type="button" onClick={() => onRemove(it.id)} aria-label={`Remove ${it.title}`}>×</button>
                    </li>
                ))}
            </ul>
        </section>
    )
}
