"use client"

import { FormEvent, useState } from "react"
import type { Account } from "./useAccount"
import styles from "./mv.module.scss"

export default function AuthPanel({ account }: { account: Account }) {
    const [open, setOpen] = useState(false)
    const [creating, setCreating] = useState(false)
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")
    const [busy, setBusy] = useState(false)

    if (!account.ready) return <div className={styles.account} />

    if (account.user) {
        return (
            <div className={styles.account}>
                <p>Signed in as <strong>{account.user.email}</strong></p>
                <button type="button" className={styles.mark_btn} onClick={() => { void account.logout() }}>
                    Log out
                </button>
                {account.syncError && (
                    <p className={styles.account_error} role="status">
                        Changes not synced yet.{" "}
                        <button type="button" className={styles.mark_btn} onClick={() => { void account.retry() }}>
                            Retry
                        </button>
                    </p>
                )}
            </div>
        )
    }

    if (!open) {
        return (
            <div className={styles.account}>
                <button type="button" className={styles.mark_btn} onClick={() => setOpen(true)}>
                    Log in to sync across devices
                </button>
            </div>
        )
    }

    const submit = async (e: FormEvent) => {
        e.preventDefault()
        setBusy(true)
        setError("")
        try {
            await (creating ? account.signup : account.login)(email, password)
            setOpen(false)
            setPassword("")
        } catch (err) {
            setError((err as Error).message)
        } finally {
            setBusy(false)
        }
    }

    return (
        <form className={styles.account_form} onSubmit={submit} aria-label={creating ? "Sign up" : "Log in"}>
            <label htmlFor="account-email">Email</label>
            <input id="account-email" type="email" autoComplete="email" required maxLength={254}
                value={email} onChange={(e) => setEmail(e.target.value)} />
            <label htmlFor="account-password">Password</label>
            <input id="account-password" type="password" required minLength={8} maxLength={200}
                autoComplete={creating ? "new-password" : "current-password"}
                value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p className={styles.account_error} role="alert">{error}</p>}
            <div>
                <button type="submit" className={styles.mark_btn} disabled={busy}>
                    {creating ? "Sign up" : "Log in"}
                </button>
                <button type="button" className={styles.mark_btn} onClick={() => { setCreating(!creating); setError("") }}>
                    {creating ? "Have an account? Log in" : "New here? Sign up"}
                </button>
                <button type="button" className={styles.mark_btn} onClick={() => setOpen(false)}>Cancel</button>
            </div>
        </form>
    )
}
