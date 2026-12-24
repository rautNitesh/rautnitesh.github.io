import Link from "next/link"
import type { SeoTitle } from "@/lib/seo/tmdb-map"
import { titleSlug } from "@/lib/seo/slug"
import styles from "./mv.module.scss"

/** Server-rendered links, so crawlers can reach the indexed title pages. */
export default function Curated({ titles }: { titles: SeoTitle[] }) {
    if (!titles.length) return null
    return (
        <section className={styles.curated}>
            <div className="container">
                <h2>Guides to popular movies and series</h2>
                <p>Synopsis, cast, trailer and where to watch, with a tracker for what you have seen.</p>
                <ul>
                    {titles.map((t) => (
                        <li key={t.id}>
                            <Link href={`/mv/${titleSlug(t)}`} prefetch={false}>
                                {t.title}{t.year ? ` (${t.year})` : ""}
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    )
}
