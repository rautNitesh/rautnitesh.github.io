import Link from "next/link"
import { titleSlug } from "@/lib/seo/slug"
import { Poster } from "./Skeletons"
import styles from "./mv.module.scss"

type Props = {
    id: string
    title: string
    year?: number | null
    image?: string | null
    type?: string
    index: number
}

export default function TitleCard({ id, title, year, image, type, index }: Props) {
    return (
        // No prefetch: each would generate a title page and call TMDB.
        <Link
            href={`/mv/${titleSlug({ id, title, year })}`}
            prefetch={false}
            className={styles.card}
            style={{ animationDelay: `${Math.min(index, 12) * 45}ms` }}
        >
            <div className={styles.poster}>
                <Poster src={image} eager={index < 4} />
            </div>
            <div className={styles.card_body}>
                <h3>{title}</h3>
                <p>{[year, type && /series/i.test(type) ? "Series" : "Movie"].filter(Boolean).join(" · ")}</p>
            </div>
        </Link>
    )
}
