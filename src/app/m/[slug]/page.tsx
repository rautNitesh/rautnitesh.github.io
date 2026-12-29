import type { Metadata, Viewport } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"
import { BRAND, byCategory, DIETS, fullFile, SLUG, smallFile } from "@/lib/menu/menu"
import { photoUrl } from "@/lib/menu/photos"
import { num } from "@/lib/nepse/format"
import { getMenu } from "@/lib/server/menu"
import { SITE_URL } from "@/lib/seo/site"
import styles from "./public.module.scss"

// Built on first visit, rebuilt when the owner saves and at least every five minutes.
export const revalidate = 300
export const generateStaticParams = async () => []
export const viewport: Viewport = { themeColor: "#fbfaf7" }

const load = cache(async (slug: string) => (SLUG.test(slug) && slug.length <= 60 ? getMenu(slug) : null))

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params
    const menu = await load(slug)
    // Anyone can publish a menu, so none of them are offered to search engines.
    if (!menu) return { title: "Menu not found", robots: { index: false } }
    const title = `${menu.name} menu`
    const description = menu.description || `See the menu and prices of ${menu.name}.`
    return { title, description, robots: { index: false }, openGraph: { title, description, url: `${SITE_URL}/m/${slug}` } }
}

export default async function PublicMenu({ params }: Props) {
    const { slug } = await params
    const menu = await load(slug)
    if (!menu) notFound()
    const { info, items } = menu.content
    const groups = byCategory(items)

    return (
        <main className={styles.menu}>
            <header>
                <h1>{menu.name}</h1>
                {menu.description && <p>{menu.description}</p>}
                <p className={styles.info}>
                    {info?.hours && <span>{info.hours}</span>}
                    {info?.address && <span>{info.address}</span>}
                    {info?.phone && <a href={`tel:${info.phone.replace(/[^\d+]/g, "")}`}>{info.phone}</a>}
                </p>
            </header>

            {groups.length > 1 && (
                <nav aria-label="Categories">
                    {groups.map((g, n) => <a key={g.category} href={`#c${n}`}>{g.category}</a>)}
                </nav>
            )}

            {groups.length === 0 && <p>This menu has no items yet.</p>}
            {groups.map((g, n) => (
                <section key={g.category} id={`c${n}`}>
                    <h2>{g.category}</h2>
                    <ul>
                        {g.items.map((item, i) => (
                            <li key={i} className={item.soldOut ? styles.sold : undefined}>
                                {item.photo && (
                                    <>
                                        <button type="button" {...({ popoverTarget: `p${n}-${i}` } as object)} aria-label={`Larger photo of ${item.name}`}>
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={photoUrl(smallFile(item.photo))} width={88} height={88} loading="lazy" alt={item.name} />
                                        </button>
                                        {/* The full picture is only downloaded once opened. */}
                                        <div {...({ popover: "auto" } as object)} id={`p${n}-${i}`} className={styles.full}>
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={photoUrl(fullFile(item.photo))} loading="lazy" alt={item.name} />
                                        </div>
                                    </>
                                )}
                                <div>
                                    <h3>
                                        {item.diet && <span className={styles[item.diet]} title={DIETS[item.diet]} aria-label={DIETS[item.diet]} />}
                                        {item.name}
                                    </h3>
                                    {item.description && <p>{item.description}</p>}
                                    <p className={styles.price}>
                                        Rs {num(item.price)}
                                        {item.popular && <em>Popular</em>}
                                        {item.soldOut && <em>Sold out</em>}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}

            {info?.note && <p className={styles.note}>{info.note}</p>}
            <footer>
                <p>Powered by <a href={SITE_URL}>{BRAND}</a></p>
                <a href={`mailto:rautesh6@gmail.com?subject=${encodeURIComponent(`Report menu: ${slug}`)}`}>Report this menu</a>
            </footer>
        </main>
    )
}
