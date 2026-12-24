import Link from "next/link"
import { faq, formatReleased, regionName } from "@/lib/seo/content"
import { CURATED_IDS } from "@/lib/seo/curated"
import { titleSlug } from "@/lib/seo/slug"
import type { SeoTitle } from "@/lib/seo/tmdb-map"
import Shell from "./Shell"
import TitleActions from "./TitleActions"
import Trailer from "./Trailer"
import styles from "./mv.module.scss"

type RelatedLink = { id: string; title: string; year: number | null; poster: string | null }

/** Rendered on the server, so all of this text is in the HTML. */
export default function TitlePage({ title: t, related }: { title: SeoTitle; related: RelatedLink[] }) {
    const questions = faq(t)
    const chips = [
        t.kind === "tv" ? "Series" : "Movie",
        t.year,
        t.runtime && `${t.runtime} min`,
        t.seasons && `${t.seasons} season${t.seasons === 1 ? "" : "s"}`,
    ].filter(Boolean)

    return (
        <Shell>
            <article className={styles.title_page}>
                <div className={styles.detail_body}>
                    <div className={styles.detail_poster}>
                        {t.poster
                            ? <img src={t.poster} alt={`${t.title} poster`} />
                            : <span className={styles.no_poster}>No poster</span>}
                    </div>
                    <div className={styles.detail_info}>
                        <h1>{t.title}</h1>
                        <div className={styles.chips}>
                            {chips.map((c) => <span key={String(c)} className={styles.chip}>{c}</span>)}
                        </div>
                        {t.released && <p className={styles.muted}>Released {formatReleased(t.released)}</p>}
                        {t.genres.length > 0 && <p className={styles.genres}>{t.genres.join(" · ")}</p>}
                        {t.creators.length > 0 && (
                            <p className={styles.people}>
                                <span>{t.kind === "tv" ? "Created by" : "Directed by"}</span> {t.creators.join(", ")}
                            </p>
                        )}
                        <TitleActions id={t.id} title={t.title} image={t.poster} isSeries={t.kind === "tv"} />
                    </div>
                </div>

                {t.overview && (
                    <section>
                        <h2>{t.title} synopsis</h2>
                        <p className={styles.plot}>{t.overview}</p>
                    </section>
                )}
                {t.trailerKey && (
                    <section>
                        <h2>Trailer</h2>
                        <Trailer videoKey={t.trailerKey} title={t.title} />
                    </section>
                )}
                {t.cast.length > 0 && (
                    <section>
                        <h2>Cast</h2>
                        <ul className={styles.cast}>
                            {t.cast.map((c, i) => (
                                <li key={i}><strong>{c.name}</strong>{c.role && <span>{c.role}</span>}</li>
                            ))}
                        </ul>
                    </section>
                )}
                {t.providers.length > 0 && (
                    <section>
                        <h2>Where to watch {t.title}</h2>
                        <ul className={styles.providers}>
                            {t.providers.map((p) => (
                                <li key={p.region}>
                                    <strong>{regionName(p.region).replace("the ", "")}</strong>
                                    <a href={p.link} target="_blank" rel="noopener noreferrer">{p.names.join(", ")}</a>
                                </li>
                            ))}
                        </ul>
                        <p className={styles.muted}>Streaming data by JustWatch.</p>
                    </section>
                )}
                {questions.length > 0 && (
                    <section>
                        <h2>Questions about {t.title}</h2>
                        <dl className={styles.faq}>
                            {questions.map((f) => (
                                <div key={f.q}><dt>{f.q}</dt><dd>{f.a}</dd></div>
                            ))}
                        </dl>
                    </section>
                )}
                {related.length > 0 && (
                    <section>
                        <h2>More like {t.title}</h2>
                        <div className={styles.grid}>
                            {/* Unlisted pages are not offered to crawlers, which would walk the whole catalogue. */}
                            {related.map((r) => (
                                <Link key={r.id} href={`/mv/${titleSlug(r)}`} prefetch={false} className={styles.card}
                                    rel={CURATED_IDS.includes(r.id) ? undefined : "nofollow"}>
                                    <div className={styles.poster}>
                                        {r.poster
                                            ? <img src={r.poster} alt={`${r.title} poster`} loading="lazy" />
                                            : <span className={styles.no_poster}>No poster</span>}
                                    </div>
                                    <div className={styles.card_body}><h3>{r.title}</h3><p>{r.year}</p></div>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </article>
        </Shell>
    )
}
