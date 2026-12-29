import type { Metadata } from "next"
import Link from "next/link"
import styles from "@/components/nepse/nepse.module.scss"
import { num, pct } from "@/lib/nepse/format"
import { OG_IMAGE } from "@/lib/nepse/seo"
import { tradedScrips } from "@/lib/server/nepse"
import { SITE_URL } from "@/lib/seo/site"

export const revalidate = 3600

const title = "NEPSE Share Prices Today: All Traded Scrips"
const description = "Latest delayed share prices and daily change for every scrip traded on NEPSE, with charts and price history."
const url = `${SITE_URL}/nepse/stocks`

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", images: [OG_IMAGE] },
}

export default async function StocksPage() {
    // A database hiccup must not fail the whole site's build.
    const scrips = await tradedScrips().catch(() => [])
    const latest = scrips.reduce((d, s) => (s.date > d ? s.date : d), "")

    return (
        <>
            <h1>NEPSE share prices</h1>
            <p className={styles.lede}>
                {latest ? `${scrips.length} scrips, delayed prices up to ${latest}.` : "Prices are not available right now."}
            </p>
            <div className={styles.table_wrap}>
                <table>
                    <thead><tr><th>Scrip</th><th>Company</th><th>Price</th><th>Change</th></tr></thead>
                    <tbody>
                        {scrips.map((s) => (
                            <tr key={s.symbol}>
                                <th scope="row"><Link href={`/nepse/stock/${s.symbol}`} prefetch={false}>{s.symbol}</Link></th>
                                <td>{s.name}</td>
                                <td>{num(s.close)}</td>
                                <td>{pct(s.prevClose ? Math.round((s.close / s.prevClose - 1) * 10000) / 100 : null)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    )
}
