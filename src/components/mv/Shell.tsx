"use client"

import Link from "next/link"
import { ReactNode } from "react"
import AuthPanel from "./AuthPanel"
import { useMv } from "./MvProvider"
import styles from "./mv.module.scss"

/** Frame of a title page: way back, account, content. */
export default function Shell({ children }: { children: ReactNode }) {
    const { account } = useMv()
    return (
        <main className={styles.page}>
            <div className="container">
                <Link href="/mv" className={styles.back}>← Movies &amp; Series</Link>
                <AuthPanel account={account} />
                {children}
            </div>
        </main>
    )
}
