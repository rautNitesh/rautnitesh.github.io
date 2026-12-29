import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { cache } from "react"
import styles from "@/components/nepse/nepse.module.scss"
import StockView from "@/components/nepse/StockView"
import { num, pct, signed } from "@/lib/nepse/format"
import { jsonLd, OG_IMAGE, stockFacts, stockMeta, stockUrl, SYMBOL } from "@/lib/nepse/seo"
import { scrip } from "@/lib/server/nepse"
import { SITE_URL } from "@/lib/seo/site"

// Built on first visit, then refreshed at most hourly.
export const revalidate = 3600
export const generateStaticParams = async () => []

const load = cache(scrip)

type Props = { params: Promise<{ symbol: string }> }

const symbolOf = async (params: Props["params"]) => (await params).symbol.toUpperCase()

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const symbol = await symbolOf(params)
    const data = SYMBOL.test(symbol) ? await load(symbol) : null
    if (!data) return { title: "Scrip not found", robots: { index: false, follow: true } }
    const { title, description, url } = stockMeta(symbol, data.name, data.points.at(-1)!)
    return {
        title,
        description,
        alternates: { canonical: url },
        openGraph: { title, description, url, type: "website", images: [OG_IMAGE] },
        twitter: { card: "summary", title, description },
    }
}

export default async function StockPage({ params }: Props) {
    const symbol = await symbolOf(params)
    const data = SYMBOL.test(symbol) ? await load(symbol) : null
    const facts = data && stockFacts(data.points)
    if (!data || !facts) notFound()

    const crumbs = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
            ["NEPSE tracker", `${SITE_URL}/nepse`],
            ["Share prices", `${SITE_URL}/nepse/stocks`],
            [symbol, stockUrl(symbol)],
        ].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
    }

    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(crumbs) }} />
            <header className={styles.summary}>
                <div>
                    <h1>{data.name} ({symbol}) share price</h1>
                    <p>
                        Rs {num(facts.close)} on {facts.date}, {signed(facts.change)} ({pct(facts.changePct)})
                        {data.sector && ` · ${data.sector}`}
                    </p>
                </div>
                <dl>
                    <div><dt>52-week high</dt><dd>{num(facts.high)}</dd></div>
                    <div><dt>52-week low</dt><dd>{num(facts.low)}</dd></div>
                </dl>
            </header>

            <StockView symbol={symbol} />

            {data.actions.length > 0 && (
                <section>
                    <h2>{symbol} bonus and cash dividend history</h2>
                    <div className={styles.table_wrap}>
                        <table>
                            <thead><tr><th>Book close</th><th>Bonus</th><th>Cash</th></tr></thead>
                            <tbody>
                                {data.actions.map((a) => (
                                    <tr key={a.book_close_date}>
                                        <th scope="row">{a.book_close_date}</th>
                                        <td>{num(Number(a.bonus_pct))}%</td>
                                        <td>{num(Number(a.cash_pct))}%</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
            <p><Link href="/nepse/stocks">All NEPSE share prices</Link></p>
        </>
    )
}
