/** The QR menu has its own Supabase project, apart from the tracker's. Never fall back from one to the other. */
export const menuProject = () => ({
    url: process.env.NEXT_PUBLIC_MENU_SUPABASE_URL,
    key: process.env.NEXT_PUBLIC_MENU_SUPABASE_PUBLISHABLE_KEY,
})

export const trackerProject = () => ({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
})

export const projectFor = (path: string) =>
    path === "/menu" || path.startsWith("/menu/") ? menuProject() : trackerProject()
