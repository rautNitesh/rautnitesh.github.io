import Link from "next/link"
import { WatchedItem, watchedHref } from "@/lib/watched"
import { Poster } from "./Skeletons"
import styles from "./mv.module.scss"

type Props = {
    items: WatchedItem[]
    onRemove: (id: string) => void
}

function Summary({ item }: { item: WatchedItem }) {
    return (
        <>
            <div className={styles.watched_poster}>
                <Poster src={item.image} />
            </div>
            <strong>{item.title}</strong>
            <em>
                {item.isSeries && item.season && item.episode ? `S${item.season} · E${item.episode}` : "Watched"}
                {item.link && " · Resume ↗"}
            </em>
        </>
    )
}

export default function WatchedRow({ items, onRemove }: Props) {
    if (!items.length) return null
    return (
        <section className={styles.watched_row} aria-label="Continue watching">
            <h3>Continue <span>watching</span></h3>
            <ul>
                {items.map((it) => (
                    <li key={it.id}>
                        {it.link ? (
                            <>
                                <a href={it.link} target="_blank" rel="noopener noreferrer"
                                    title={`Continue at ${new URL(it.link).host}`}>
                                    <Summary item={it} />
                                </a>
                                <Link href={watchedHref(it)} prefetch={false} className={styles.watched_details}>Details</Link>
                            </>
                        ) : (
                            <Link href={watchedHref(it)} prefetch={false}><Summary item={it} /></Link>
                        )}
                        <button type="button" onClick={() => onRemove(it.id)} aria-label={`Remove ${it.title}`}>×</button>
                    </li>
                ))}
            </ul>
        </section>
    )
}
