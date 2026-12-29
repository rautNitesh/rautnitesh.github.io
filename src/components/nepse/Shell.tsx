"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { supabase } from "@/lib/nepse/supabase"
import styles from "./nepse.module.scss"

const MEMBER = [["/nepse", "Portfolio"], ["/nepse/stocks", "Share prices"], ["/nepse/upload", "Upload"], ["/nepse/account", "Account"]]
const VISITOR = [["/nepse", "Tracker"], ["/nepse/stocks", "Share prices"], ["/nepse/login", "Log in"]]

export default function Shell({ children }: { children: React.ReactNode }) {
    const path = usePathname()
    // Starts as a visitor, which is what search engines see.
    const [signedIn, setSignedIn] = useState(false)

    useEffect(() => {
        if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return
        const { data } = supabase().auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)))
        return () => data.subscription.unsubscribe()
    }, [])

    const logout = async () => {
        await supabase().auth.signOut({ scope: "local" })
        // A full load drops every cached portfolio query.
        window.location.assign("/nepse/login")
    }

    return (
        <main className={styles.page}>
            <div className="container">
                <nav className={styles.tabs} aria-label="Tracker">
                    {(signedIn ? MEMBER : VISITOR).map(([href, label]) => (
                        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
                    ))}
                    {signedIn && <button type="button" onClick={() => { void logout() }}>Log out</button>}
                </nav>
                {children}
                <p className={styles.disclaimer}>
                    Delayed prices, refreshed about hourly on market days, from unofficial sources (<a href="https://github.com/Shubhamnpk/yonepse">yonepse</a>),
                    so they can be wrong or late. Forecasts are estimates from past prices, not investment advice.
                    Not affiliated with NEPSE, CDSC or MeroShare. <Link href="/nepse/privacy">Privacy</Link>
                </p>
            </div>
        </main>
    )
}
