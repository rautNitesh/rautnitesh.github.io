import styles from "./mv.module.scss"

export type TypeFilter = "all" | "movie" | "series"

type Props = {
    value: string
    onChange: (v: string) => void
    filter: TypeFilter
    onFilter: (f: TypeFilter) => void
}

const FILTERS: { key: TypeFilter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "movie", label: "Movies" },
    { key: "series", label: "Series" },
]

export default function SearchBar({ value, onChange, filter, onFilter }: Props) {
    return (
        <div className={styles.search}>
            <input
                type="search"
                className={styles.input}
                placeholder="Search movies and series…"
                aria-label="Search movies and series"
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
            <div className={styles.filters} role="group" aria-label="Filter by type">
                {FILTERS.map((f) => (
                    <button
                        key={f.key}
                        type="button"
                        className={styles.filter + (filter === f.key ? " " + styles.active : "")}
                        aria-pressed={filter === f.key}
                        onClick={() => onFilter(f.key)}
                    >
                        {f.label}
                    </button>
                ))}
            </div>
        </div>
    )
}
