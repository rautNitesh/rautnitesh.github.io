import type { Metadata } from "next"
import Link from "next/link"
import Icon, { IconName } from "@/components/menu/Icon"
import MenuView from "@/components/menu/MenuView"
import ui from "@/components/menu/ui.module.scss"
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

const sample = {
    info: { hours: "8 am to 9 pm", address: "Bharatpur", phone: "", note: "" },
    items: [
        { id: "1", name: "Chicken Momo", category: "Snacks", price: 220, description: "Steamed, with tomato achar", photo: null, diet: "nonveg" as const, popular: true, soldOut: false },
        { id: "2", name: "Veg Chowmein", category: "Snacks", price: 180, description: "", photo: null, diet: "veg" as const, popular: false, soldOut: false },
        { id: "3", name: "Masala Tea", category: "Drinks", price: 60, description: "Milk tea with spices", photo: null, diet: "veg" as const, popular: false, soldOut: false },
    ],
}

const features: [IconName, string, string][] = [
    ["qr", "One QR code", "Print it once. The same code opens your latest menu every time."],
    ["bolt", "Instant changes", "Change a price or mark a dish sold out, and customers see it."],
    ["photo", "Photos that load fast", "Large pictures are shrunk for you to under 100 KB."],
    ["search", "Easy to browse", "Categories and search help people find a dish quickly."],
    ["phone", "No app to install", "It opens in the phone’s browser, straight from the camera."],
    ["tag", "Your brand", "Your logo on the menu and on the printed QR card."],
]

const steps: [IconName, string, string][] = [
    ["user", "Create an account", "Add your business name and logo."],
    ["list", "Add your items", "Name, price and category. Description and photo if you like."],
    ["print", "Print the QR card", "Put it on tables, counters or flyers."],
]

const uses: [IconName, string, string][] = [
    ["plate", "Restaurants", "Dishes with veg, non-veg and egg marks."],
    ["cup", "Cafés and bakeries", "Daily specials and sold-out items."],
    ["bag", "Shops", "A simple product catalogue with prices."],
    ["scissors", "Salons and services", "A price list customers can read while they wait."],
]

const faqs = [
    ["Is it free?", "Yes. You can create one menu per account at no charge."],
    ["Do my customers need an app?", "No. They point their phone camera at the QR code and the menu opens in the browser."],
    ["If I change a price, do I have to print the code again?", "No. The code always opens the same link, so printed cards stay valid after any change."],
    ["How many items can I add?", "Up to 100 items, each with its own category, price, description and photo."],
    ["Can people find my menu on Google?", "No. Menu pages are hidden from search engines. Anyone who has the link or scans the code can see it."],
    ["What happens if I delete my menu?", "Its link and printed QR codes stop working for good. The link is never given to anyone else."],
    ["I forgot my password. What do I do?", "Email rautesh6@gmail.com from the address on your account and it will be reset for you."],
]

const questions = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
}

function Cards({ items, numbered, three }: { items: [IconName, string, string][]; numbered?: boolean; three?: boolean }) {
    const List = numbered ? "ol" : "ul"
    return (
        <List className={three ? `${ui.cards} ${ui.three}` : ui.cards}>
            {items.map(([icon, title, body]) => (
                <li key={title}>
                    <span className={ui.badge}><Icon name={icon} /></span>
                    <h3>{title}</h3>
                    <p>{body}</p>
                </li>
            ))}
        </List>
    )
}

export default function MenuWelcomePage() {
    return (
        <article>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(app) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(questions) }} />
            <div className={ui.hero}>
                <div className={ui.stack}>
                    <h1>Your menu, one QR code away</h1>
                    <p>Add dishes or products with prices and photos, and your logo. Print the QR code once; customers
                        scan it and read the menu in their browser, with no app to install.</p>
                    <div><Link href="/menu/login" className={ui.btn}>Create your free menu</Link></div>
                </div>
                <div className={ui.mock} aria-label="Example menu">
                    <MenuView name="Himalayan Cafe" description="Home-style Nepali food" content={sample} />
                </div>
            </div>
            <section className={ui.block}>
                <h2>What you get</h2>
                <Cards items={features} three />
            </section>

            <section className={ui.block}>
                <h2>How it works</h2>
                <Cards items={steps} numbered />
            </section>

            <section className={ui.block}>
                <h2>Who it is for</h2>
                <Cards items={uses} />
            </section>

            <section className={ui.block}>
                <h2>Questions</h2>
                <div className={ui.faq}>
                    {faqs.map(([q, answer]) => (
                        // A shared name keeps one answer open at a time, with no script.
                        <details key={q} {...({ name: "faq" } as object)}>
                            <summary>{q}</summary>
                            <p>{answer}</p>
                        </details>
                    ))}
                </div>
            </section>

            <section className={ui.cta}>
                <h2>Make your menu today</h2>
                <p>Free, and ready to print in a few minutes.</p>
                <Link href="/menu/login" className={ui.btn}>Create your free menu</Link>
                <p className={ui.muted}>Your menu’s text, photos and logo are public to anyone with its link. Your email
                    and password are not shown. You can delete your account at any time.</p>
                <p className={ui.muted}>Powered by <a href={SITE_URL}>niteshraut.com.np</a></p>
            </section>
        </article>
    )
}
