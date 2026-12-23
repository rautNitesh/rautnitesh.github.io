import s from "./home.module.scss"

const stats = [
    ["5+", "Years of experience"],
    ["10+", "Projects delivered"],
    ["2", "Live products"],
    ["∞", "Curiosity level"],
]

export default function Numbers() {
    return (
        <ul className={s.numbers}>
            {stats.map(([value, label]) => (
                <li key={label}>
                    <strong>{value}</strong>
                    <span>{label}</span>
                </li>
            ))}
        </ul>
    )
}
