"use client"

import { useQuery } from "@tanstack/react-query"
import { FormEvent, useRef, useState } from "react"
import { refreshMenu } from "@/app/menu/actions"
import {
    cleanContent, Content, DIETS, DraftItem, emptyInfo, fullFile, Info, MAX_ITEMS, photoFiles, slugFor, smallFile,
} from "@/lib/menu/menu"
import { photoUrl, removeFiles, uploadPhoto } from "@/lib/menu/photos"
import { menuSupabase } from "@/lib/menu/supabase"
import shared from "@/components/nepse/nepse.module.scss"
import QrCard from "./QrCard"
import styles from "./menu.module.scss"

interface Menu { id: string; slug: string; name: string; description: string; content: Content }

const COLUMNS = "id, slug, name, description, content"

export default function Editor() {
    const menu = useQuery({
        queryKey: ["menu"],
        refetchOnWindowFocus: false,
        queryFn: async () => {
            const { data, error } = await menuSupabase().from("menus").select(COLUMNS).maybeSingle()
            if (error) throw new Error(error.message)
            return data as Menu | null
        },
    })
    if (menu.isError) return <p className={shared.error} role="alert">{menu.error.message}</p>
    if (menu.isPending) return <p className={shared.lede}>Loading your menu…</p>
    if (!menu.data) return <Create done={() => { void menu.refetch() }} />
    return <Edit key={menu.data.id} menu={menu.data} gone={() => { void menu.refetch() }} />
}

function Create({ done }: { done: () => void }) {
    const [name, setName] = useState("")
    const [error, setError] = useState("")
    const [busy, setBusy] = useState(false)

    const submit = async (e: FormEvent) => {
        e.preventDefault()
        setBusy(true)
        setError("")
        const suffix = crypto.randomUUID().slice(0, 4)
        const { error } = await menuSupabase().from("menus")
            .insert({ name: name.trim(), slug: slugFor(name, suffix), content: { info: emptyInfo, items: [] } })
        if (error) {
            setError(error.message)
            setBusy(false)
        } else done()
    }

    return (
        <div className={shared.narrow}>
            <h1>Create your menu</h1>
            <p className={shared.lede}>The name also becomes part of your menu’s link, which never changes.</p>
            <form className={shared.form} onSubmit={submit}>
                <label htmlFor="name">Restaurant or shop name</label>
                <input id="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
                {error && <p className={shared.error} role="alert">{error}</p>}
                <button type="submit" className={shared.primary} disabled={busy || !name.trim()}>Create menu</button>
            </form>
        </div>
    )
}

type Row = DraftItem & { key: string }

const toRows = (content: Content): Row[] =>
    content.items.map((i) => ({ ...i, price: String(i.price), key: crypto.randomUUID() }))

function Edit({ menu, gone }: { menu: Menu; gone: () => void }) {
    const [name, setName] = useState(menu.name)
    const [description, setDescription] = useState(menu.description)
    const [info, setInfo] = useState<Info>({ ...emptyInfo, ...menu.content.info })
    const [rows, setRows] = useState<Row[]>(() => toRows(menu.content))
    const [error, setError] = useState("")
    const [message, setMessage] = useState("")
    const [busy, setBusy] = useState(false)
    const [uploading, setUploading] = useState(0)
    const [confirming, setConfirming] = useState(false)
    // Every picture stored for this menu, so ones no longer used can be removed after saving.
    const stored = useRef(new Set(photoFiles(menu.content)))

    const categories = [...new Set(rows.map((r) => r.category.trim()).filter(Boolean))]
    const change = (key: string, patch: Partial<Row>) => {
        setMessage("")
        setRows((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)))
    }
    const add = () => setRows((all) => [...all, {
        key: crypto.randomUUID(), name: "", category: all.at(-1)?.category ?? "", price: "", description: "",
        photo: null, diet: "", popular: false, soldOut: false,
    }])

    const pick = async (key: string, file: File) => {
        setError("")
        setUploading((n) => n + 1)
        try {
            const photo = await uploadPhoto(file)
            stored.current.add(fullFile(photo)).add(smallFile(photo))
            change(key, { photo })
        } catch (err) {
            setError((err as Error).message)
        }
        setUploading((n) => n - 1)
    }

    const save = async (e: FormEvent) => {
        e.preventDefault()
        setMessage("")
        const { content, error: problem } = cleanContent(info, rows)
        if (problem) return setError(problem)
        setError("")
        setBusy(true)
        const { error } = await menuSupabase().from("menus")
            .update({ name: name.trim(), description: description.trim(), content }).eq("id", menu.id)
        if (error) setError(error.message)
        else {
            const used = new Set(photoFiles(content))
            const unused = [...stored.current].filter((f) => !used.has(f))
            await removeFiles(unused)
            stored.current = used
            await refreshMenu(menu.slug)
            setMessage("Saved. Your menu is up to date.")
        }
        setBusy(false)
    }

    const remove = async () => {
        const { error } = await menuSupabase().from("menus").delete().eq("id", menu.id)
        if (error) return setError(error.message)
        await removeFiles([...stored.current])
        await refreshMenu(menu.slug)
        gone()
    }

    const field = (key: keyof Info, label: string, max: number) => (
        <>
            <label htmlFor={key}>{label}</label>
            <input id={key} maxLength={max} value={info[key]} onChange={(e) => setInfo({ ...info, [key]: e.target.value })} />
        </>
    )

    return (
        <div className={styles.editor}>
            <form onSubmit={save} noValidate>
                <h1>Your menu</h1>
                <div className={shared.form}>
                    <label htmlFor="name">Restaurant or shop name</label>
                    <input id="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
                    <label htmlFor="about">Short description</label>
                    <input id="about" maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} />
                    {field("phone", "Phone", 30)}
                    {field("address", "Address", 120)}
                    {field("hours", "Opening hours", 80)}
                    {field("note", "Price note, for example: includes 13% VAT", 120)}
                </div>

                <h2>Items ({rows.length} of {MAX_ITEMS})</h2>
                <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
                {rows.map((r, n) => (
                    <fieldset key={r.key} className={styles.item}>
                        <legend>Item {n + 1}</legend>
                        <input aria-label="Name" placeholder="Name" maxLength={80} value={r.name}
                            onChange={(e) => change(r.key, { name: e.target.value })} />
                        <input aria-label="Category" placeholder="Category, e.g. Drinks" list="categories" maxLength={40}
                            value={r.category} onChange={(e) => change(r.key, { category: e.target.value })} />
                        <input aria-label="Price in rupees" placeholder="Price (Rs)" inputMode="decimal" maxLength={10}
                            value={r.price} onChange={(e) => change(r.key, { price: e.target.value })} />
                        <select aria-label="Veg or non-veg" value={r.diet}
                            onChange={(e) => change(r.key, { diet: e.target.value as Row["diet"] })}>
                            <option value="">No food mark</option>
                            {Object.entries(DIETS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                        <textarea aria-label="Description" placeholder="Description (optional)" maxLength={200} rows={2}
                            value={r.description} onChange={(e) => change(r.key, { description: e.target.value })} />
                        <div className={styles.photo}>
                            {r.photo && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={photoUrl(smallFile(r.photo))} width={64} height={64} alt="" />
                            )}
                            <label className={shared.link}>
                                {r.photo ? "Change photo" : "Add photo"}
                                <input type="file" accept="image/*" hidden
                                    onChange={(e) => {
                                        const file = e.target.files?.[0]
                                        e.target.value = ""
                                        if (file) void pick(r.key, file)
                                    }} />
                            </label>
                            {r.photo && (
                                <button type="button" className={shared.link} onClick={() => change(r.key, { photo: null })}>
                                    Remove photo
                                </button>
                            )}
                        </div>
                        <div className={styles.flags}>
                            <label><input type="checkbox" checked={r.popular}
                                onChange={(e) => change(r.key, { popular: e.target.checked })} /> Popular</label>
                            <label><input type="checkbox" checked={r.soldOut}
                                onChange={(e) => change(r.key, { soldOut: e.target.checked })} /> Sold out</label>
                            <button type="button" className={shared.link}
                                onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))}>Remove item</button>
                        </div>
                    </fieldset>
                ))}
                {rows.length < MAX_ITEMS && <button type="button" className={shared.link} onClick={add}>+ Add item</button>}

                <div className={styles.savebar}>
                    <button type="submit" className={shared.primary} disabled={busy || uploading > 0 || !name.trim()}>
                        {uploading > 0 ? "Uploading photo…" : busy ? "Saving…" : "Save menu"}
                    </button>
                    {error && <p className={shared.error} role="alert">{error}</p>}
                    {message && <p role="status">{message}</p>}
                </div>

                {confirming ? (
                    <div className={shared.row}>
                        <p className={shared.note}>Printed QR codes for this menu will stop working for good.</p>
                        <button type="button" className={shared.danger} onClick={() => { void remove() }}>Yes, delete menu</button>
                        <button type="button" className={shared.link} onClick={() => setConfirming(false)}>Keep it</button>
                    </div>
                ) : (
                    <button type="button" className={shared.danger} onClick={() => setConfirming(true)}>Delete menu</button>
                )}
            </form>
            <QrCard slug={menu.slug} name={menu.name} />
        </div>
    )
}
