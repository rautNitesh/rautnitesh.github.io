import styles from "./mv.module.scss"

/** Attribution required by TMDB's terms on every page that uses it. */
export default function TmdbCredit() {
    return (
        <aside className={styles.credit} aria-label="Data credit">
            <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer">
                <img src="/images/tmdb.svg" alt="The Movie Database (TMDB)" width={90} />
            </a>
            <p>This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.</p>
        </aside>
    )
}
