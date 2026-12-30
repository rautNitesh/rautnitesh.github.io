"use client"

import { useQuery } from "@tanstack/react-query"
import { FormEvent, useState } from "react"
import { removeAllPhotos } from "@/lib/menu/photos"
import { menuSupabase } from "@/lib/menu/supabase"
import { supabase } from "@/lib/nepse/supabase"
import ui from "@/components/menu/ui.module.scss"
import nepse from "./nepse.module.scss"

export default function AccountView({ app = "nepse" }: { app?: "nepse" | "menu" }) {
    const client = app === "menu" ? menuSupabase : supabase
    const styles = app === "menu"
        ? { narrow: ui.narrow, lede: ui.muted, form: ui.stack, error: ui.error, primary: ui.btn, note: ui.muted, row: ui.row, danger: ui.danger, link: ui.ghost, field: ui.field }
        : { narrow: nepse.narrow, lede: nepse.lede, form: nepse.form, error: nepse.error, primary: nepse.primary, note: nepse.note, row: nepse.row, danger: nepse.danger, link: nepse.link, field: undefined }
    const [current, setCurrent] = useState("")
    const [next, setNext] = useState("")
    const [message, setMessage] = useState("")
    const [error, setError] = useState("")
    const [confirming, setConfirming] = useState(false)
    const user = useQuery({
        queryKey: [app, "user"],
        queryFn: async () => (await client().auth.getUser()).data.user,
    })

    const change = async (e: FormEvent) => {
        e.preventDefault()
        setError("")
        setMessage("")
        const auth = client().auth
        const check = await auth.signInWithPassword({ email: user.data!.email!, password: current })
        if (check.error) return setError("The current password is not right.")
        const { error } = await auth.updateUser({ password: next })
        if (error) return setError(error.message)
        setCurrent("")
        setNext("")
        setMessage("Password changed.")
    }

    const remove = async () => {
        const db = client()
        // Photos live in file storage, which deleting the account does not clear.
        if (app === "menu") {
            try {
                await removeAllPhotos(user.data!.id)
            } catch (err) {
                return setError((err as Error).message)
            }
        }
        const { error } = await db.rpc("delete_account")
        if (error) return setError(error.message)
        await db.auth.signOut({ scope: "local" })
        window.location.assign(`/${app}/login`)
    }

    return (
        <div className={styles.narrow}>
            <h1>Account</h1>
            <p className={styles.lede}>{user.data?.email}</p>
            <form className={styles.form} onSubmit={change}>
                <label className={styles.field}>
                    <span>Current password</span>
                    <input type="password" autoComplete="current-password" required
                        value={current} onChange={(e) => setCurrent(e.target.value)} />
                </label>
                <label className={styles.field}>
                    <span>New password</span>
                    <input type="password" autoComplete="new-password" required minLength={8} maxLength={72}
                        value={next} onChange={(e) => setNext(e.target.value)} />
                </label>
                {error && <p className={styles.error} role="alert">{error}</p>}
                {message && <p role="status">{message}</p>}
                <button type="submit" className={styles.primary} disabled={!user.data}>Change password</button>
            </form>
            <h2>Delete account</h2>
            <p className={styles.note}>Removes your login and {app === "menu" ? "your menu with its photos. Printed QR codes will stop working" : "every upload"}. This cannot be undone.</p>
            {confirming ? (
                <div className={styles.row}>
                    <button type="button" className={styles.danger} onClick={() => { void remove() }}>
                        Yes, delete everything
                    </button>
                    <button type="button" className={styles.link} onClick={() => setConfirming(false)}>Keep my account</button>
                </div>
            ) : (
                <button type="button" className={styles.danger} onClick={() => setConfirming(true)}>Delete account</button>
            )}
        </div>
    )
}
