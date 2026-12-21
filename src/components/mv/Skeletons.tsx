import styles from "./mv.module.scss"

export function GridSkeleton({ count = 8 }: { count?: number }) {
    return (
        <div className={styles.grid} aria-hidden="true">
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className={styles.card + " " + styles.skeleton}>
                    <div className={styles.poster} />
                    <div className={styles.card_body}><h3>&nbsp;</h3><p>&nbsp;</p></div>
                </div>
            ))}
        </div>
    )
}

export function DetailSkeleton() {
    return (
        <div className={styles.detail_body + " " + styles.skeleton} aria-hidden="true">
            <div className={styles.detail_poster} />
            <div className={styles.detail_info}>
                <h2>&nbsp;</h2><p>&nbsp;</p><p>&nbsp;</p><p>&nbsp;</p>
            </div>
        </div>
    )
}
