/** Menu content and the rules it must meet. The database enforces the same limits. */
export const MAX_ITEMS = 100
export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const BRAND = "niteshraut.com.np"
export const DIETS = { veg: "Veg", nonveg: "Non-veg", egg: "Contains egg" } as const

export interface Info { phone: string; address: string; hours: string; note: string }
export interface Item {
    id: string; name: string; category: string; price: number; description: string; photo: string | null
    diet: "" | keyof typeof DIETS; popular: boolean; soldOut: boolean
}
export interface Content { info: Info; items: Item[]; logo?: string | null }
/** What the editor holds while typing: the price is still text. */
export type DraftItem = Omit<Item, "price"> & { price: string }

export const emptyInfo: Info = { phone: "", address: "", hours: "", note: "" }

export function slugFor(name: string, suffix: string) {
    const base = name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
        .replace(/[^a-z0-9]+/g, "-").slice(0, 45).replace(/^-+|-+$/g, "")
    return `${base || "menu"}-${suffix}`
}

export const newId = () => crypto.randomUUID().slice(0, 8)

export type ItemErrors = Partial<Record<"name" | "price" | "category", string>>

/** A draft as it will be stored, or what is wrong with each field. */
export function cleanItem(draft: DraftItem): { item: Item | null; errors: ItemErrors } {
    const name = draft.name.trim(), category = draft.category.trim(), priceText = draft.price.trim()
    const price = Number(priceText)
    const errors: ItemErrors = {}
    if (!name) errors.name = "Give the item a name."
    if (!priceText || !Number.isFinite(price) || price < 0) errors.price = "Enter the price in numbers."
    if (!category) errors.category = "Choose or type a category."
    if (Object.keys(errors).length) return { item: null, errors }
    return { item: { ...draft, name, category, price, description: draft.description.trim() }, errors }
}

export const cleanInfo = (info: Info): Info => ({
    phone: info.phone.trim(), address: info.address.trim(), hours: info.hours.trim(), note: info.note.trim(),
})

/** Stored content with every field present. */
export const withIds = (content: Content): Content => ({
    info: { ...emptyInfo, ...content.info },
    logo: content.logo ?? null,
    items: content.items.map((i) => ({ ...i, id: i.id || newId() })),
})

export function filterItems<T extends { name: string; description: string; category: string }>(items: T[], query: string) {
    const q = query.trim().toLowerCase()
    // Matches from the start of a word, so "tea" does not find "steamed".
    const starts = (text: string) => ` ${text.toLowerCase().replace(/\s+/g, " ")}`.includes(` ${q}`)
    return q ? items.filter((i) => [i.name, i.description, i.category].some(starts)) : items
}

export const initials = (name: string) =>
    name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0] ?? "").join("").toUpperCase() || "?"

export function byCategory<T extends { category: string }>(items: T[]) {
    const groups = new Map<string, T[]>()
    for (const item of items) groups.set(item.category, [...(groups.get(item.category) ?? []), item])
    return [...groups].map(([category, items]) => ({ category, items }))
}

export const fullFile = (photo: string) => `${photo}.jpg`
export const smallFile = (photo: string) => `${photo}_s.jpg`

type Pictures = { logo?: string | null; items: { photo: string | null }[] }

export const photoFiles = (content: Pictures) =>
    [content.logo, ...content.items.map((i) => i.photo)].flatMap((p) => (p ? [fullFile(p), smallFile(p)] : []))

/** Stored files that a change stopped using. */
export function droppedFiles(before: Pictures, after: Pictures) {
    const kept = new Set(photoFiles(after))
    return photoFiles(before).filter((f) => !kept.has(f))
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** A printable card: logo, menu name, QR code and the site's brand. */
export function qrSvg(modules: { size: number; data: ArrayLike<number> }, name: string, logo?: string | null) {
    // The card is 600 by 900 with a 440 square code. Sizes are written out: the production
    // minifier corrupted this markup when it folded them in from constants.
    const cell = 440 / modules.size
    let path = ""
    for (let i = 0; i < modules.data.length; i++)
        if (modules.data[i]) path += `M${i % modules.size} ${Math.floor(i / modules.size)}h1v1h-1z`
    const title = name.length > 28 ? `${name.slice(0, 27)}…` : name
    const text = (y: number, size: number, value: string, weight = 400, fill = "#14161a") =>
        `<text x="300" y="${y}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" `
        + `font-size="${size}" font-weight="${weight}" fill="${fill}">${escape(value)}</text>`
    const mark = logo
        ? `<image x="230" y="36" width="140" height="140" preserveAspectRatio="xMidYMid meet" href="${escape(logo)}"/>`
        : '<rect x="230" y="36" width="140" height="140" rx="36" fill="#14161a"/>' + text(125, 54, initials(name), 700, "#fff")
    return [
        '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">',
        '<rect width="600" height="900" fill="#fff"/>',
        mark,
        text(234, 34, title, 700),
        `<path transform="translate(80 270) scale(${cell})" d="${path}" fill="#000"/>`,
        text(770, 30, "Scan to see the menu"),
        '<rect x="0" y="820" width="600" height="80" fill="#e8a020"/>',
        text(870, 30, `Powered by ${BRAND}`, 700),
        "</svg>",
    ].join("")
}
