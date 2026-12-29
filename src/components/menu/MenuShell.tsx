"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { menuSupabase } from "@/lib/menu/supabase"
import styles from "@/components/nepse/nepse.module.scss"

export default function MenuShell({ children }: { children: React.ReactNode }) {
    const path = usePathname()
    const [signedIn, setSignedIn] = useState(false)

    useEffect(() => {
        if (!process.env.NEXT_PUBLIC_MENU_SUPABASE_URL) return
        const { data } = menuSupabase().auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)))
        return () => data.subscription.unsubscribe()
    }, [])

    const logout = async () => {
        await menuSupabase().auth.signOut({ scope: "local" })
        window.location.assign("/menu/login")
    }
    const links = signedIn
        ? [["/menu", "My menu"], ["/menu/account", "Account"]]
        : [["/menu", "QR menu"], ["/menu/login", "Log in"]]

    return (
        <main className={styles.page}>
            <div className="container">
                <nav className={styles.tabs} aria-label="QR menu">
                    {links.map(([href, label]) => (
                        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
                    ))}
                    {signedIn && <button type="button" onClick={() => { void logout() }}>Log out</button>}
                </nav>
                {children}
            </div>
        </main>
    )
}
