"use client"

import { useTitle } from "@/lib/mv-queries"
import Shell from "./Shell"
import { DetailSkeleton, ErrorState, Poster, useShowLoading } from "./Skeletons"
import TitleActions from "./TitleActions"
import styles from "./mv.module.scss"

/** For titles TMDB does not know: the previous API, rendered in the browser. */
export default function ApiTitle({ id }: { id: string }) {
    const { data, isError, refetch } = useTitle(id)
    const showSkeleton = useShowLoading(!data && !isError)
    return (
        <Shell>
            {isError && !data && <ErrorState message="Couldn't load this title." onRetry={() => { void refetch() }} />}
            {showSkeleton && !data && <DetailSkeleton />}
            {data && (
                <article className={styles.title_page}>
                    <div className={styles.detail_body}>
                        <div className={styles.detail_poster}><Poster src={data.image} alt={data.title} eager /></div>
                        <div className={styles.detail_info}>
                            <h1>{data.title}</h1>
                            {data.year ? <div className={styles.chips}><span className={styles.chip}>{data.year}</span></div> : null}
                            {data.plot && <p className={styles.plot}>{data.plot}</p>}
                            <TitleActions id={id} title={data.title} image={data.image} isSeries={!!data.isSeries} />
                        </div>
                    </div>
                </article>
            )}
        </Shell>
    )
}
