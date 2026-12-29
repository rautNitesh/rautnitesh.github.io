"use client"

import { FormEvent, useState } from "react"
import { menuSupabase } from "@/lib/menu/supabase"
import { supabase } from "@/lib/nepse/supabase"
import styles from "./nepse.module.scss"

const NEPSE = {
    next: "/nepse",
    title: "Know where your shares stand",
    intro: "Upload your two MeroShare exports and see profit and loss against your WACC, with a likely price range for every scrip.",
}

type Props = Partial<typeof NEPSE> & { app?: "nepse" | "menu" }

export default function AuthForm({ app = "nepse", next = NEPSE.next, title = NEPSE.title, intro = NEPSE.intro }: Props) {
    const [creating, setCreating] = useState(false)
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")
    const [busy, setBusy] = useState(false)

    const submit = async (e: FormEvent) => {
        e.preventDefault()
        setBusy(true)
        setError("")
        try {
            const auth = (app === "menu" ? menuSupabase : supabase)().auth
            const { data, error } = creating
                ? await auth.signUp({ email, password })
                : await auth.signInWithPassword({ email, password })
            if (error) throw error
            if (!data.session)
                throw new Error("Account created, but sign-in is waiting on a setting. Email rautesh6@gmail.com.")
            window.location.assign(next)
        } catch (err) {
            setError((err as Error).message)
            setBusy(false)
        }
    }

    return (
        <div className={styles.auth}>
            <h1>{title}</h1>
            <p className={styles.lede}>{intro}</p>
            <form className={styles.form} onSubmit={submit}>
                <label htmlFor="email">Email</label>
                <input id="email" type="email" autoComplete="email" required maxLength={254}
                    value={email} onChange={(e) => setEmail(e.target.value)} />
                <label htmlFor="password">Password</label>
                <input id="password" type="password" required minLength={8} maxLength={72}
                    autoComplete={creating ? "new-password" : "current-password"}
                    value={password} onChange={(e) => setPassword(e.target.value)} />
                {error && <p className={styles.error} role="alert">{error}</p>}
                <button type="submit" className={styles.primary} disabled={busy}>
                    {creating ? "Create account" : "Log in"}
                </button>
                <button type="button" className={styles.link} onClick={() => { setCreating(!creating); setError("") }}>
                    {creating ? "Have an account? Log in" : "New here? Create an account"}
                </button>
            </form>
            <p className={styles.note}>
                Forgot your password? Email <a href="mailto:rautesh6@gmail.com">rautesh6@gmail.com</a> from your
                account address and it will be reset for you.
            </p>
        </div>
    )
}
