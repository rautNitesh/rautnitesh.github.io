import s from "./home.module.scss"

export default function SiteHeader() {
    return (
        <header className={s.header}>
            <a href="#top" className={s.mark}>Nitesh;</a>
            <nav aria-label="Main">
                <a href="#work">Work</a>
                <a href="#about">About</a>
                <a href="#skills">Skills</a>
                <a href="mailto:rautesh6@gmail.com">Mail</a>
            </nav>
        </header>
    )
}
