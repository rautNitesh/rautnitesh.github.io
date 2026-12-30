"use client"

import { useEffect, useState } from "react"
import { BRAND, byCategory, Content, DIETS, filterItems, fullFile, smallFile } from "@/lib/menu/menu"
import { photoUrl } from "@/lib/menu/photos"
import { num } from "@/lib/nepse/format"
import { SITE_URL } from "@/lib/seo/site"
import Logo from "./Logo"
import ui from "./ui.module.scss"
import styles from "./view.module.scss"

interface Props {
    name: string
    description: string
    content: Content
    /** Public link name. Without it this is a preview: no search, zoom or report link. */
    slug?: string
}

export default function MenuView({ name, description, content, slug }: Props) {
    const [query, setQuery] = useState("")
    const [active, setActive] = useState("c0")
    const { info, items, logo } = content
    const groups = byCategory(filterItems(items, query))

    // Highlights the category being read.
    useEffect(() => {
        if (!slug) return
        const watcher = new IntersectionObserver(
            (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id) }),
            { rootMargin: "-130px 0px -60% 0px" },
        )
        document.querySelectorAll("[data-category]").forEach((s) => watcher.observe(s))
        return () => watcher.disconnect()
    }, [slug, query, content])

    useEffect(() => {
        if (slug) document.querySelector(`a[href="#${active}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" })
    }, [slug, active])

    const Tag = slug ? "main" : "div"
    return (
        <Tag className={slug ? styles.menu : `${styles.menu} ${styles.small}`}>
            <header>
                <Logo name={name} logo={logo} size={slug ? 80 : 52} />
                <h1>{name}</h1>
                {description && <p>{description}</p>}
                <div>
                    {info?.hours && <span>{info.hours}</span>}
                    {info?.address && <span>{info.address}</span>}
                    {info?.phone && <a href={`tel:${info.phone.replace(/[^\d+]/g, "")}`}>Call {info.phone}</a>}
                </div>
            </header>

            {slug && items.length > 0 && (
                <div className={styles.bar}>
                    <input type="search" className={ui.search} placeholder="Search the menu" aria-label="Search the menu"
                        value={query} onChange={(e) => setQuery(e.target.value)} />
                    {groups.length > 1 && (
                        <nav aria-label="Categories">
                            {groups.map((g, n) => (
                                <a key={g.category} href={`#c${n}`} className={ui.chip} aria-current={active === `c${n}`}
                                    onClick={() => setActive(`c${n}`)}>{g.category}</a>
                            ))}
                        </nav>
                    )}
                </div>
            )}

            {items.length === 0 && <section><p>This menu has no items yet.</p></section>}
            {items.length > 0 && groups.length === 0 && <section><p>Nothing matches “{query}”.</p></section>}
            {groups.map((g, n) => (
                <section key={g.category} id={slug ? `c${n}` : undefined} data-category={slug ? "" : undefined}>
                    <h2>{g.category}</h2>
                    <ul>
                        {g.items.map((item, i) => {
                            const key = item.id ?? `${n}-${i}`
                            const image = item.photo && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={photoUrl(smallFile(item.photo))} width={96} height={96} loading="lazy" alt={item.name} />
                            )
                            return (
                                <li key={key} className={item.soldOut ? styles.sold : undefined}>
                                    {image && (slug ? (
                                        <>
                                            <button type="button" className={styles.photo} aria-label={`Larger photo of ${item.name}`}
                                                {...({ popoverTarget: `p${key}` } as object)}>{image}</button>
                                            {/* The full picture is only downloaded once opened. */}
                                            <div {...({ popover: "auto" } as object)} id={`p${key}`} className={styles.full}>
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img src={photoUrl(fullFile(item.photo!))} loading="lazy" alt={item.name} />
                                            </div>
                                        </>
                                    ) : <span className={styles.photo}>{image}</span>)}
                                    <div className={styles.text}>
                                        <div className={styles.lead}>
                                            <h3>
                                                {item.diet && <span className={styles[item.diet]} title={DIETS[item.diet]} aria-label={DIETS[item.diet]} />}
                                                {item.name}
                                            </h3>
                                            <i aria-hidden="true" />
                                            <b aria-label={`Rs ${num(item.price)}`}>{num(item.price)}</b>
                                        </div>
                                        {item.description && <p>{item.description}</p>}
                                        {item.popular && <span className={styles.tag}>Popular</span>}
                                        {item.soldOut && <span className={styles.tag}>Sold out</span>}
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                </section>
            ))}

            <footer>
                <p>Prices in rupees{info?.note && `. ${info.note}`}</p>
                <p>Powered by <a href={SITE_URL}>{BRAND}</a></p>
                {slug && <a href={`mailto:rautesh6@gmail.com?subject=${encodeURIComponent(`Report menu: ${slug}`)}`}>Report this menu</a>}
            </footer>
        </Tag>
    )
}
