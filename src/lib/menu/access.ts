/** Who may see which /menu page. null means "serve it as asked". */
export function access(path: string, signedIn: boolean): { redirect: string } | { rewrite: string } | null {
    if (signedIn) return path === "/menu/login" ? { redirect: "/menu" } : null
    if (path === "/menu") return { rewrite: "/menu/welcome" }
    return path === "/menu/login" || path === "/menu/welcome" ? null : { redirect: "/menu/login" }
}
