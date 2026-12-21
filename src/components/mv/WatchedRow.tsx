import { WatchedItem, watchedHref } from "@/lib/watched"
import styles from "./mv.module.scss"

type Props = { items: WatchedItem[]; onRemove: (id: string) => void }

export default function WatchedRow({ items, onRemove }: Props) {
    if (!items.length) return null
    return (
        <section className={styles.watched_row} aria-label="Continue watching">
            <h3>Continue <span>watching</span></h3>
            <ul>
                {items.map((it) => (
                    <li key={it.id}>
                        <a href={watchedHref(it)}>
                            <div className={styles.watched_poster}>
                                {it.image ? <img src={it.image} alt="" loading="lazy" /> : <span className={styles.no_poster}>No poster</span>}
                            </div>
                            <strong>{it.title}</strong>
                            <em>{it.isSeries && it.season && it.episode ? `S${it.season} · E${it.episode}` : "Watched"}</em>
                        </a>
                        <button type="button" onClick={() => onRemove(it.id)} aria-label={`Remove ${it.title}`}>×</button>
                    </li>
                ))}
            </ul>
        </section>
    )
}
