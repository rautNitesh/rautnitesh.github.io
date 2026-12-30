"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { menuSupabase } from "@/lib/menu/supabase"
import ui from "./ui.module.scss"

export default function MenuShell({ children }: { children: React.ReactNode }) {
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

    return (
        <main className={ui.app}>
            <nav className={ui.top} aria-label="QR menu">
                <Link href="/menu">QR Menu</Link>
                <div>
                    {signedIn ? (
                        <>
                            <Link href="/menu/account">Account</Link>
                            <button type="button" onClick={() => { void logout() }}>Log out</button>
                        </>
                    ) : <Link href="/menu/login">Log in</Link>}
                </div>
            </nav>
            <div className={ui.body}>{children}</div>
        </main>
    )
}
