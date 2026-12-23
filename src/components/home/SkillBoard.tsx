import s from "./home.module.scss"

const groups = [
    ["Core", ["React.js", "Next.js", "TypeScript", "JavaScript (ES2023)", "HTML5", "CSS3"]],
    ["State & Data", ["Redux", "Redux Toolkit", "React Query", "Context API", "REST APIs"]],
    ["Styling", ["SCSS / Sass", "CSS Modules", "Tailwind CSS", "Styled Components"]],
    ["Tools", ["Git & GitHub", "Webpack", "Vite", "Figma", "Vercel", "Storybook"]],
] as const

export default function SkillBoard() {
    return (
        <section id="skills" className={s.section}>
            <h2>Tech stack</h2>
            <p className={s.lede}>Tools and technologies I reach for every day.</p>
            {groups.map(([label, skills]) => (
                <div key={label} className={s.keyRow}>
                    <h3>{label}</h3>
                    <ul>
                        {skills.map((skill) => <li key={skill} className={s.key}>{skill}</li>)}
                    </ul>
                </div>
            ))}
        </section>
    )
}
