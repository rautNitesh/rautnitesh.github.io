import { PROJECTS } from "@/lib/projects"
import s from "./home.module.scss"

export default function WorkIndex() {
    return (
        <section id="work" className={s.section}>
            <h2>Work</h2>
            <p className={s.lede}>Among the many works, these are some of the projects I am very proud of.</p>
            <ul className={s.index}>
                {PROJECTS.map((p) => (
                    <li key={p.slug}>
                        <a href={p.href} target="_blank" rel="noopener noreferrer" style={{ "--shell": p.color } as React.CSSProperties}>
                            <span className={s.swatch} aria-hidden="true" />
                            <span className={s.indexTitle}>{p.title}</span>
                            <span>{p.tag}</span>
                            <span aria-hidden="true">↗</span>
                        </a>
                    </li>
                ))}
            </ul>
        </section>
    )
}
