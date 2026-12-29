import type { Metadata } from "next"
import Link from "next/link"
import styles from "@/components/nepse/nepse.module.scss"
import { jsonLd, OG_IMAGE } from "@/lib/nepse/seo"
import { SITE_URL } from "@/lib/seo/site"

const title = "NEPSE Portfolio Tracker: Profit and Loss from MeroShare Files"
const description = "Free NEPSE portfolio tracker. Upload your MeroShare portfolio and WACC reports to see profit and loss, charts and likely price ranges for every scrip."
const url = `${SITE_URL}/nepse`

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description },
}

const app = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "NEPSE Portfolio Tracker",
    url,
    description,
    applicationCategory: "FinanceApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "NPR" },
}

export default function WelcomePage() {
    return (
        <article className={styles.prose}>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(app) }} />
            <h1>Track your NEPSE portfolio’s profit and loss</h1>
            <p>Upload the two files MeroShare already gives you and see what your shares are worth against what you
                paid. Free, and your Demat number is never read.</p>
            <p><Link href="/nepse/login">Create a free account or log in</Link></p>

            <h2>How it works</h2>
            <ol>
                <li>In MeroShare, download <strong>My Shares Values</strong> as CSV.</li>
                <li>Download <strong>My WACC Report</strong> as CSV.</li>
                <li>Upload both here. Your profit and loss appears straight away.</li>
            </ol>

            <h2>What you get</h2>
            <ul>
                <li>Profit and loss for each scrip against your WACC, and for the whole portfolio.</li>
                <li>Charts of allocation by scrip and sector, value over time and the NEPSE index.</li>
                <li>A likely price range for the next 30 and 90 trading days, tested against past prices.</li>
            </ul>
            <p>Browse <Link href="/nepse/stocks">share prices for all traded NEPSE scrips</Link> without an account.</p>

            <h2>Common questions</h2>
            <h3>Is it free?</h3>
            <p>Yes.</p>
            <h3>Are the prices live?</h3>
            <p>No. They are delayed and refreshed about hourly on market days, from unofficial sources.</p>
            <h3>Is the forecast advice?</h3>
            <p>No. It is an estimate from past prices and can be wrong. Do not treat it as a promise.</p>
        </article>
    )
}
