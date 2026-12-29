import type { Metadata } from "next"
import Link from "next/link"
import styles from "@/components/nepse/nepse.module.scss"
import { jsonLd, OG_IMAGE } from "@/lib/nepse/seo"
import { SITE_URL } from "@/lib/seo/site"

const title = "Free QR Code Menu Maker for Restaurants and Shops"
const description = "Make a mobile-friendly menu or catalog with photos and prices, then download its QR code. Change prices any time without reprinting."
const url = `${SITE_URL}/menu`

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: true },
    openGraph: { title, description, url, type: "website", images: [OG_IMAGE] },
}

const app = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "QR Menu",
    url,
    description,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "NPR" },
}

export default function MenuWelcomePage() {
    return (
        <article className={styles.prose}>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(app) }} />
            <h1>Your menu, one QR code away</h1>
            <p>Add your dishes or products with prices and photos. Print the QR code once; customers scan it and see
                the menu in their browser, with no app to install.</p>
            <p><Link href="/menu/login">Create your free menu</Link></p>
            <h2>How it works</h2>
            <ol>
                <li>Create an account and name your menu.</li>
                <li>Add items with a category, price, description and photo.</li>
                <li>Download the QR code and put it on tables, counters or flyers.</li>
            </ol>
            <h2>Change it any time</h2>
            <p>The QR code always opens the same link, so new prices and sold-out items show without reprinting.</p>
            <h2>What is public</h2>
            <p>Your menu&apos;s text and photos can be seen by anyone with its link. Your email address and password
                are not shown. You can delete your account from its Account page at any time.</p>
        </article>
    )
}
