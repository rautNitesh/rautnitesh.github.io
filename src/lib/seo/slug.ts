/** "inception-2010-tt1375666": words for people, the IMDb id at the end so it always resolves. */
export function titleSlug({ id, title, year }: { id: string; title: string; year?: number | null }): string {
    const words = title
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
    return [words, words && year, id].filter(Boolean).join("-")
}

export const parseSlug = (slug: string): string | null => /(?:^|-)(tt\d{5,12})$/.exec(slug)?.[1] ?? null
