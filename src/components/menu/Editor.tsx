"use client"

import { useQuery } from "@tanstack/react-query"
import { FormEvent, useEffect, useState } from "react"
import { refreshMenu } from "@/app/menu/actions"
import { Content, droppedFiles, emptyInfo, Item, photoFiles, slugFor, withIds } from "@/lib/menu/menu"
import { removeAllPhotos, removeFiles } from "@/lib/menu/photos"
import { createSaver } from "@/lib/menu/saver"
import { menuSupabase } from "@/lib/menu/supabase"
import Details, { Doc } from "./Details"
import Items from "./Items"
import Logo from "./Logo"
import LogoField from "./LogoField"
import MenuView from "./MenuView"
import QrCard from "./QrCard"
import ui from "./ui.module.scss"

interface Menu { id: string; slug: string; name: string; description: string; content: Content }

export default function Editor() {
    const menu = useQuery({
        queryKey: ["menu"],
        refetchOnWindowFocus: false,
        queryFn: async () => {
            const { data, error } = await menuSupabase().from("menus").select("id, slug, name, description, content").maybeSingle()
            if (error) throw new Error(error.message)
            return data ? { ...(data as Menu), content: withIds((data as Menu).content) } : null
        },
    })
    if (menu.isError) return <p className={ui.error} role="alert">{menu.error.message}</p>
    if (menu.isPending) return <p className={ui.muted}>Loading your menu…</p>
    if (!menu.data) return <Create done={() => { void menu.refetch() }} />
    return <Dashboard key={menu.data.id} menu={menu.data} gone={() => { void menu.refetch() }} />
}

function Create({ done }: { done: () => void }) {
    const [name, setName] = useState("")
    const [logo, setLogo] = useState<string | null>(null)
    const [error, setError] = useState("")
    const [busy, setBusy] = useState(false)
    const forget = (photo: string | null) => { if (photo) void removeFiles(photoFiles({ items: [{ photo }] })) }

    const submit = async (e: FormEvent) => {
        e.preventDefault()
        if (!name.trim()) return setError("Enter your restaurant or shop name.")
        setBusy(true)
        setError("")
        const suffix = crypto.randomUUID().slice(0, 4)
        const { error } = await menuSupabase().from("menus")
            .insert({ name: name.trim(), slug: slugFor(name, suffix), content: { info: emptyInfo, logo, items: [] } })
        if (error) {
            setError(error.message)
            setBusy(false)
        } else done()
    }

    return (
        <form className={ui.narrow} onSubmit={submit} noValidate>
            <h1>Start with your name and logo</h1>
            <p className={ui.muted}>The name also becomes part of your menu’s link, which never changes.</p>
            <label className={ui.field}>
                <span>Restaurant or shop name</span>
                <input maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <LogoField name={name} logo={logo} onBusy={setBusy}
                onUpload={(next) => { forget(logo); setLogo(next) }}
                onRemove={() => { forget(logo); setLogo(null) }} />
            {error && <p className={ui.error} role="alert">{error}</p>}
            <button type="submit" className={ui.btn} disabled={busy}>Continue</button>
        </form>
    )
}

const TABS = [["items", "Items"], ["details", "Details"], ["qr", "QR code"]] as const

function Dashboard({ menu, gone }: { menu: Menu; gone: () => void }) {
    const [doc, setDoc] = useState<Doc>(menu)
    const [tab, setTab] = useState<(typeof TABS)[number][0]>("items")
    const [notice, setNotice] = useState("")
    const [save] = useState(() => {
        let stored: Doc = menu
        return createSaver<Doc>(menu, async (next) => {
            const { name, description, content } = next
            const { error } = await menuSupabase().from("menus").update({ name, description, content }).eq("id", menu.id)
            if (error) throw new Error(error.message)
            await removeFiles(droppedFiles(stored.content, content))
            stored = next
            void refreshMenu(menu.slug)
        }, setDoc)
    })

    useEffect(() => {
        if (!notice) return
        const timer = setTimeout(() => setNotice(""), 4000)
        return () => clearTimeout(timer)
    }, [notice])

    const update = async (change: (doc: Doc) => Doc) => {
        const problem = await save(change)
        setNotice(problem ? `Not saved: ${problem}` : "Saved")
        return problem
    }
    const updateItems = (change: (items: Item[]) => Item[]) =>
        update((d) => ({ ...d, content: { ...d.content, items: change(d.content.items) } }))

    const removeMenu = async () => {
        const db = menuSupabase()
        const user = (await db.auth.getUser()).data.user
        const { error } = await db.from("menus").delete().eq("id", menu.id)
        if (error) return setNotice(`Not deleted: ${error.message}`)
        if (user) await removeAllPhotos(user.id)
        await refreshMenu(menu.slug)
        gone()
    }

    const soldOut = doc.content.items.filter((i) => i.soldOut).length

    return (
        <div className={ui.dash}>
            <div className={ui.side}>
                <div className={ui.head}>
                    <Logo name={doc.name} logo={doc.content.logo} size={48} />
                    <div className={ui.grow}>
                        <h2>{doc.name}</h2>
                        <p className={ui.muted}>{doc.content.items.length} items{soldOut > 0 && `, ${soldOut} sold out`}</p>
                    </div>
                    <a className={ui.ghost} href={`/m/${menu.slug}`} target="_blank" rel="noreferrer">View</a>
                </div>
                <div className={ui.tabs} role="group" aria-label="Sections">
                    {TABS.map(([key, label]) => (
                        <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>
                    ))}
                </div>
            </div>

            {/* All stay mounted, so switching tabs keeps what is half typed. */}
            <div>
                <div hidden={tab !== "items"}><Items content={doc.content} update={updateItems} /></div>
                <div hidden={tab !== "details"}><Details doc={doc} update={update} onDeleteMenu={() => { void removeMenu() }} /></div>
                <div hidden={tab !== "qr"}><QrCard slug={menu.slug} name={doc.name} logo={doc.content.logo ?? null} /></div>
            </div>

            <aside className={ui.preview} aria-label="Preview of your menu">
                <MenuView name={doc.name} description={doc.description} content={doc.content} />
            </aside>

            <p className={ui.toast} role="status">{notice}</p>
        </div>
    )
}
