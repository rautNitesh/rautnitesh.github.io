import type { Metadata } from "next"
import { SITE_URL } from "@/lib/seo/site"
import styles from "@/components/nepse/nepse.module.scss"

export const metadata: Metadata = {
    title: "Privacy | NEPSE Portfolio Tracker",
    description: "What the NEPSE Portfolio Tracker stores, who can see it and how to delete it.",
    alternates: { canonical: `${SITE_URL}/nepse/privacy` },
}

export default function PrivacyPage() {
    return (
        <article className={styles.prose}>
            <h1>Privacy</h1>
            <p>The tracker stores your email address, a hashed password, and from each upload the scrip symbols,
                quantities, WACC, total cost and price. Your Demat number is never read or sent.</p>
            <p>Data is kept in Supabase. Only your account can read your portfolio; the site owner can reach the
                database to run the service.</p>
            <p>You can delete your account and every upload from the Account page at any time.</p>
            <p>For questions or a password reset, email <a href="mailto:rautesh6@gmail.com">rautesh6@gmail.com</a> from
                the address you signed up with.</p>
        </article>
    )
}
