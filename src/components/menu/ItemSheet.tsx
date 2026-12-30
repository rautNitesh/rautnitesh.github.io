"use client"

import { FormEvent, useEffect, useRef, useState } from "react"
import { cleanItem, DIETS, DraftItem, Item, ItemErrors, newId, photoFiles, smallFile } from "@/lib/menu/menu"
import { photoUrl, removeFiles, uploadPhoto } from "@/lib/menu/photos"
import ui from "./ui.module.scss"

interface Props {
    item: Item | null
    categories: string[]
    onSave: (item: Item) => Promise<string | null>
    onDelete: () => void
    onClose: () => void
}

/** Adds or edits one item. */
export default function ItemSheet({ item, categories, onSave, onDelete, onClose }: Props) {
    const [draft, setDraft] = useState<DraftItem>(() => item
        ? { ...item, price: String(item.price) }
        : { id: newId(), name: "", category: categories.at(-1) ?? "", price: "", description: "", photo: null, diet: "", popular: false, soldOut: false })
    const [start] = useState(() => JSON.stringify(draft))
    const [errors, setErrors] = useState<ItemErrors>({})
    const [failure, setFailure] = useState("")
    const [busy, setBusy] = useState<"" | "photo" | "save">("")
    const [deleting, setDeleting] = useState(false)
    const dialog = useRef<HTMLDialogElement>(null)
    const uploads = useRef<string[]>([])
    const closed = useRef(false)
    const dirty = JSON.stringify(draft) !== start

    useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal() }, [])
    useEffect(() => {
        if (!dirty) return
        const warn = (e: BeforeUnloadEvent) => e.preventDefault()
        window.addEventListener("beforeunload", warn)
        return () => window.removeEventListener("beforeunload", warn)
    }, [dirty])

    // A field being corrected stops showing its error.
    const change = (patch: Partial<DraftItem>) => {
        setDraft((d) => ({ ...d, ...patch }))
        setErrors((e) => Object.fromEntries(Object.entries(e).filter(([key]) => !(key in patch))))
    }
    // Pictures uploaded here that the menu will not use.
    const discard = (keep: string | null) =>
        void removeFiles(photoFiles({ items: uploads.current.filter((p) => p !== keep).map((photo) => ({ photo })) }))

    const leave = (keep: string | null) => {
        closed.current = true
        discard(keep)
        onClose()
    }
    const cancel = () => { if (!dirty || window.confirm("Discard your changes?")) leave(null) }

    const pick = async (file: File) => {
        setFailure("")
        setBusy("photo")
        try {
            const photo = await uploadPhoto(file)
            uploads.current.push(photo)
            if (closed.current) discard(null)
            else change({ photo })
        } catch (err) {
            setFailure((err as Error).message)
        }
        setBusy("")
    }

    const submit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const result = cleanItem(draft)
        setErrors(result.errors)
        if (!result.item) {
            const first = Object.keys(result.errors)[0]
            return (e.currentTarget.elements.namedItem(first) as HTMLInputElement | null)?.focus()
        }
        setBusy("save")
        setFailure("")
        const problem = await onSave(result.item)
        if (problem) {
            setFailure(problem)
            setBusy("")
        } else leave(result.item.photo)
    }

    const field = (key: "name" | "price" | "category", label: string, extra: object) => (
        <label className={ui.field}>
            <span>{label}</span>
            <input name={key} value={draft[key]} aria-invalid={Boolean(errors[key])} {...extra}
                onChange={(e) => change({ [key]: e.target.value })} />
            {errors[key] && <span className={ui.error}>{errors[key]}</span>}
        </label>
    )

    return (
        <dialog ref={dialog} className={ui.sheet} aria-label={item ? `Edit ${item.name}` : "Add item"}
            onCancel={(e) => { e.preventDefault(); cancel() }}>
            <form className={ui.stack} onSubmit={submit} noValidate>
                <div className={ui.row}>
                    <h2 className={ui.grow}>{item ? "Edit item" : "New item"}</h2>
                    <button type="button" className={ui.ghost} onClick={cancel}>Close</button>
                </div>

                <div className={ui.row}>
                    <label className={`${ui.drop} ${ui.grow}`}>
                        {draft.photo
                            // eslint-disable-next-line @next/next/no-img-element
                            ? <img className={ui.thumb} src={photoUrl(smallFile(draft.photo))} alt="" />
                            : <span className={ui.thumb} />}
                        <b>{busy === "photo" ? "Uploading…" : draft.photo ? "Change photo" : "Add a photo"}</b>
                        <input type="file" accept="image/*" disabled={busy !== ""}
                            onChange={(e) => {
                                const file = e.target.files?.[0]
                                e.target.value = ""
                                if (file) void pick(file)
                            }} />
                    </label>
                    {draft.photo && <button type="button" className={ui.ghost} onClick={() => change({ photo: null })}>Remove</button>}
                </div>

                {field("name", "Name", { maxLength: 80, autoComplete: "off" })}
                <div className={ui.two}>
                    {field("price", "Price (Rs)", { inputMode: "decimal", maxLength: 10 })}
                    {field("category", "Category", { maxLength: 40, placeholder: "e.g. Drinks" })}
                </div>
                {categories.length > 0 && (
                    <div className={ui.chips}>
                        {categories.map((c) => (
                            <button key={c} type="button" className={ui.chip} aria-pressed={draft.category === c}
                                onClick={() => change({ category: c })}>{c}</button>
                        ))}
                    </div>
                )}

                <div className={ui.chips} role="group" aria-label="Food mark">
                    {[["", "No mark"], ...Object.entries(DIETS)].map(([value, label]) => (
                        <button key={value} type="button" className={ui.chip} aria-pressed={draft.diet === value}
                            onClick={() => change({ diet: value as DraftItem["diet"] })}>{label}</button>
                    ))}
                </div>

                <label className={ui.field}>
                    <span>Description (optional)</span>
                    <textarea rows={2} maxLength={200} value={draft.description}
                        onChange={(e) => change({ description: e.target.value })} />
                </label>

                <div className={ui.row}>
                    <span className={ui.grow}>Show as popular</span>
                    <button type="button" role="switch" aria-checked={draft.popular} aria-label="Show as popular"
                        className={ui.switch} onClick={() => change({ popular: !draft.popular })} />
                </div>

                {failure && <p className={ui.error} role="alert">{failure}</p>}
                <div className={ui.row}>
                    {item && (deleting
                        ? <button type="button" className={ui.danger} onClick={() => { onDelete(); leave(null) }}>Confirm delete</button>
                        : <button type="button" className={ui.danger} onClick={() => setDeleting(true)}>Delete</button>)}
                    <button type="submit" className={`${ui.btn} ${ui.grow}`} disabled={busy !== ""}>
                        {busy === "save" ? "Saving…" : "Save item"}
                    </button>
                </div>
            </form>
        </dialog>
    )
}
