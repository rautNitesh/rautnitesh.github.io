"use client"

import { FormEvent, useEffect, useRef, useState } from "react"
import { cleanInfo, Content, Info, photoFiles } from "@/lib/menu/menu"
import { removeFiles } from "@/lib/menu/photos"
import LogoField from "./LogoField"
import ui from "./ui.module.scss"

export interface Doc { name: string; description: string; content: Content }

interface Props {
    doc: Doc
    update: (change: (doc: Doc) => Doc) => Promise<string | null>
    onDeleteMenu: () => void
}

const toForm = (doc: Doc) => ({ name: doc.name, description: doc.description, info: doc.content.info, logo: doc.content.logo ?? null })

export default function Details({ doc, update, onDeleteMenu }: Props) {
    const [form, setForm] = useState(() => toForm(doc))
    const [saved, setSaved] = useState(() => JSON.stringify(toForm(doc)))
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")
    const [confirming, setConfirming] = useState(false)
    const uploads = useRef<string[]>([])
    const dirty = JSON.stringify(form) !== saved

    useEffect(() => {
        if (!dirty) return
        const warn = (e: BeforeUnloadEvent) => e.preventDefault()
        window.addEventListener("beforeunload", warn)
        return () => window.removeEventListener("beforeunload", warn)
    }, [dirty])

    const submit = async (e: FormEvent) => {
        e.preventDefault()
        if (!form.name.trim()) return setError("Your menu needs a name.")
        const next = { name: form.name.trim(), description: form.description.trim(), info: cleanInfo(form.info), logo: form.logo }
        setError("")
        setBusy(true)
        const problem = await update((d) => ({ name: next.name, description: next.description, content: { ...d.content, info: next.info, logo: next.logo } }))
        setBusy(false)
        if (problem) return setError(problem)
        setForm(next)
        setSaved(JSON.stringify(next))
        // Logos tried and replaced before saving.
        void removeFiles(photoFiles({ items: uploads.current.filter((p) => p !== next.logo).map((photo) => ({ photo })) }))
        uploads.current = []
    }

    const info = (key: keyof Info, label: string, max: number, extra: object = {}) => (
        <label className={ui.field}>
            <span>{label}</span>
            <input maxLength={max} value={form.info[key]} {...extra}
                onChange={(e) => setForm({ ...form, info: { ...form.info, [key]: e.target.value } })} />
        </label>
    )

    return (
        <div className={ui.stack}>
            <form className={ui.stack} onSubmit={submit} noValidate>
                <LogoField name={form.name} logo={form.logo} onBusy={setBusy}
                    onUpload={(logo) => { uploads.current.push(logo); setForm((f) => ({ ...f, logo })) }}
                    onRemove={() => setForm((f) => ({ ...f, logo: null }))} />
                <label className={ui.field}>
                    <span>Restaurant or shop name</span>
                    <input maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </label>
                <label className={ui.field}>
                    <span>Short description</span>
                    <input maxLength={300} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </label>
                {info("phone", "Phone", 30, { inputMode: "tel" })}
                {info("address", "Address", 120)}
                {info("hours", "Opening hours", 80)}
                {info("note", "Price note", 120, { placeholder: "e.g. Includes 13% VAT" })}
                {error && <p className={ui.error} role="alert">{error}</p>}
                <div className={ui.dock}>
                    <button type="submit" className={`${ui.btn} ${ui.wide}`} disabled={busy}>
                        {busy ? "Saving…" : dirty ? "Save details" : "Saved"}
                    </button>
                </div>
            </form>

            {confirming ? (
                <div className={ui.stack}>
                    <p className={ui.error}>Printed QR codes for this menu will stop working for good.</p>
                    <div className={ui.row}>
                        <button type="button" className={ui.danger} onClick={onDeleteMenu}>Yes, delete menu</button>
                        <button type="button" className={ui.ghost} onClick={() => setConfirming(false)}>Keep it</button>
                    </div>
                </div>
            ) : (
                <button type="button" className={ui.danger} onClick={() => setConfirming(true)}>Delete menu</button>
            )}
        </div>
    )
}
