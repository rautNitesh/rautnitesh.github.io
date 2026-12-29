/** Menu content and the rules it must meet. The database enforces the same limits. */
export const MAX_ITEMS = 100
export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const BRAND = "niteshraut.com.np"
export const DIETS = { veg: "Veg", nonveg: "Non-veg", egg: "Contains egg" } as const

export interface Info { phone: string; address: string; hours: string; note: string }
export interface Item {
    name: string; category: string; price: number; description: string; photo: string | null
    diet: "" | keyof typeof DIETS; popular: boolean; soldOut: boolean
}
export interface Content { info: Info; items: Item[] }
/** What the editor holds while typing: the price is still text. */
export type DraftItem = Omit<Item, "price"> & { price: string }

export const emptyInfo: Info = { phone: "", address: "", hours: "", note: "" }

export function slugFor(name: string, suffix: string) {
    const base = name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
        .replace(/[^a-z0-9]+/g, "-").slice(0, 45).replace(/^-+|-+$/g, "")
    return `${base || "menu"}-${suffix}`
}

export function cleanContent(info: Info, draft: DraftItem[]): { content: Content; error: string | null } {
    let error: string | null = null
    const items = draft.flatMap((i) => {
        const name = i.name.trim(), category = i.category.trim(), description = i.description.trim()
        const priceText = i.price.trim()
        // A new row often has the last category filled in already; that alone does not count.
        if (!name && !priceText && !description && !i.photo) return []
        const price = Number(priceText)
        if (!name) error ??= "Every item needs a name."
        else if (!category) error ??= `Add a category for ${name}.`
        else if (!priceText || !Number.isFinite(price) || price < 0) error ??= `Add a price for ${name}, in numbers.`
        return [{ name, category, price, description, photo: i.photo, diet: i.diet, popular: i.popular, soldOut: i.soldOut }]
    })
    if (items.length > MAX_ITEMS) error ??= `A menu can hold ${MAX_ITEMS} items.`
    const trimmed = { phone: info.phone.trim(), address: info.address.trim(), hours: info.hours.trim(), note: info.note.trim() }
    return { content: { info: trimmed, items }, error }
}

export function byCategory<T extends { category: string }>(items: T[]) {
    const groups = new Map<string, T[]>()
    for (const item of items) groups.set(item.category, [...(groups.get(item.category) ?? []), item])
    return [...groups].map(([category, items]) => ({ category, items }))
}

export const fullFile = (photo: string) => `${photo}.jpg`
export const smallFile = (photo: string) => `${photo}_s.jpg`

export const photoFiles = (content: { items: { photo: string | null }[] }) =>
    content.items.flatMap((i) => (i.photo ? [fullFile(i.photo), smallFile(i.photo)] : []))

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** A printable card: menu name, QR code and the site's brand. */
export function qrSvg(modules: { size: number; data: ArrayLike<number> }, name: string) {
    // The card is 600 by 760 with a 480 square code. Sizes are written out: the production
    // minifier corrupted this markup when it folded them in from constants.
    const cell = 480 / modules.size
    let path = ""
    for (let i = 0; i < modules.data.length; i++)
        if (modules.data[i]) path += `M${i % modules.size} ${Math.floor(i / modules.size)}h1v1h-1z`
    const title = name.length > 28 ? `${name.slice(0, 27)}…` : name
    const text = (y: number, size: number, value: string, weight = 400) =>
        `<text x="300" y="${y}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" `
        + `font-size="${size}" font-weight="${weight}" fill="#0d1117">${escape(value)}</text>`
    return [
        '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="760" viewBox="0 0 600 760">',
        '<rect width="600" height="760" fill="#fff"/>',
        text(62, 34, title, 700),
        `<path transform="translate(60 100) scale(${cell})" d="${path}" fill="#000"/>`,
        text(640, 30, "Scan to see the menu"),
        '<rect x="0" y="680" width="600" height="80" fill="#e8a020"/>',
        text(730, 30, `Powered by ${BRAND}`, 700),
        "</svg>",
    ].join("")
}
