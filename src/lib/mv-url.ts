/** The query string for a search, leaving other parameters (campaign tags) alone. */
export function searchUrl(current: string, query: string, filter: string): string {
    const p = new URLSearchParams(current)
    p.delete("q")
    p.delete("type")
    if (query) p.set("q", query)
    if (filter !== "all") p.set("type", filter)
    const search = p.toString()
    return search ? `?${search}` : ""
}
