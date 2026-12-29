/** Who may see which /nepse page. null means "serve it as asked". */
export function access(path: string, signedIn: boolean): { redirect: string } | { rewrite: string } | null {
    if (signedIn) return path === "/nepse/login" ? { redirect: "/nepse" } : null
    // Visitors and search engines get the landing page at the tracker's own address.
    if (path === "/nepse") return { rewrite: "/nepse/welcome" }
    const open = ["/nepse/login", "/nepse/privacy", "/nepse/welcome", "/nepse/stocks", "/nepse/opengraph-image"]
    return open.includes(path) || path.startsWith("/nepse/stock/") ? null : { redirect: "/nepse/login" }
}
