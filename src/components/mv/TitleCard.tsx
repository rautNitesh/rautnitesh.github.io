import styles from "./mv.module.scss"

type Props = {
    id: string
    title: string
    year?: number | null
    image?: string | null
    type?: string
    index: number
    onOpen: (id: string) => void
}

export default function TitleCard({ id, title, year, image, type, index, onOpen }: Props) {
    return (
        <button
            type="button"
            className={styles.card}
            style={{ animationDelay: `${Math.min(index, 12) * 45}ms` }}
            onClick={() => onOpen(id)}
        >
            <div className={styles.poster}>
                {image ? <img src={image} alt="" loading="lazy" /> : <span className={styles.no_poster}>No poster</span>}
            </div>
            <div className={styles.card_body}>
                <h3>{title}</h3>
                <p>{[year, type && /series/i.test(type) ? "Series" : "Movie"].filter(Boolean).join(" · ")}</p>
            </div>
        </button>
    )
}
