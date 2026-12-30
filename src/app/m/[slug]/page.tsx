import type { Metadata, Viewport } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"
import { font } from "@/components/menu/font"
import MenuView from "@/components/menu/MenuView"
import styles from "@/components/menu/view.module.scss"
import { SLUG } from "@/lib/menu/menu"
import { getMenu } from "@/lib/server/menu"
import { SITE_URL } from "@/lib/seo/site"

// Built on first visit, rebuilt when the owner saves and at least every five minutes.
export const revalidate = 300
export const generateStaticParams = async () => []
export const viewport: Viewport = { themeColor: "#ffffff" }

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
    return (
        <div className={`${font} ${styles.page}`}>
            <MenuView slug={slug} name={menu.name} description={menu.description} content={menu.content} />
        </div>
    )
}
