"use client"

import { useState } from "react"
import { byCategory, Content, filterItems, Item, MAX_ITEMS, smallFile } from "@/lib/menu/menu"
import { photoUrl } from "@/lib/menu/photos"
import { num } from "@/lib/nepse/format"
import ItemSheet from "./ItemSheet"
import ui from "./ui.module.scss"

interface Props {
    content: Content
    /** Applies a change to the items; resolves to null once saved. */
    update: (change: (items: Item[]) => Item[]) => Promise<string | null>
}

export default function Items({ content, update }: Props) {
    const [query, setQuery] = useState("")
    // "new", the id being edited, or nothing.
    const [open, setOpen] = useState<string | null>(null)
    const { items } = content
    const groups = byCategory(filterItems(items, query))
    const editing = items.find((i) => i.id === open) ?? null

    const patch = (id: string, change: Partial<Item>) => update((all) => all.map((i) => (i.id === id ? { ...i, ...change } : i)))

    return (
        <>
            {items.length > 0 && (
                <input type="search" className={ui.search} placeholder="Search items" aria-label="Search items"
                    value={query} onChange={(e) => setQuery(e.target.value)} />
            )}
            {items.length === 0 && (
                <div className={ui.empty}>
                    <h2>Add your first item</h2>
                    <p className={ui.muted}>A name, a price and a category are enough. A photo can come later.</p>
                </div>
            )}
            {items.length > 0 && groups.length === 0 && <p className={ui.muted}>Nothing matches “{query}”.</p>}

            {groups.map((g) => (
                <section key={g.category}>
                    <h2 className={ui.cat}>{g.category}</h2>
                    <ul className={ui.list}>
                        {g.items.map((item) => (
                            <li key={item.id} className={ui.line}>
                                <button type="button" onClick={() => setOpen(item.id)} aria-label={`Edit ${item.name}`}>
                                    {item.photo
                                        // eslint-disable-next-line @next/next/no-img-element
                                        ? <img className={ui.thumb} src={photoUrl(smallFile(item.photo))} alt="" loading="lazy" />
                                        : <span className={ui.thumb} />}
                                    <span>
                                        <strong>{item.name}</strong>
                                        <span className={ui.muted}>Rs {num(item.price)}{item.soldOut && " · Sold out"}</span>
                                    </span>
                                </button>
                                <button type="button" role="switch" aria-checked={!item.soldOut} className={ui.switch}
                                    aria-label={`${item.name} in stock`} onClick={() => { void patch(item.id, { soldOut: !item.soldOut }) }} />
                            </li>
                        ))}
                    </ul>
                </section>
            ))}

            <div className={ui.dock}>
                <button type="button" className={`${ui.btn} ${ui.wide}`} disabled={items.length >= MAX_ITEMS} onClick={() => setOpen("new")}>
                    {items.length >= MAX_ITEMS ? `A menu holds ${MAX_ITEMS} items` : "Add item"}
                </button>
            </div>

            {(open === "new" || editing) && (
                <ItemSheet key={open} item={editing} categories={byCategory(items).map((g) => g.category)}
                    onClose={() => setOpen(null)}
                    onSave={(item) => editing
                        // Stock is switched on the list, so the sheet must not put back an old value.
                        ? update((all) => all.map((i) => (i.id === item.id ? { ...item, soldOut: i.soldOut } : i)))
                        : update((all) => [...all, item])}
                    onDelete={() => { void update((all) => all.filter((i) => i.id !== open)) }} />
            )}
        </>
    )
}
