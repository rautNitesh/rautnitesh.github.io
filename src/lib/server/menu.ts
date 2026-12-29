/** One public menu, read without cookies so the page can be cached. */
import { createClient } from "@supabase/supabase-js"
import type { Content } from "@/lib/menu/menu"
import { menuProject } from "@/lib/menu/project"

export async function getMenu(slug: string) {
    const { url, key } = menuProject()
    if (!url || !key) return null
    const { data, error } = await createClient(url, key, { auth: { persistSession: false } })
        .rpc("get_menu", { link: slug })
    if (error) throw new Error(error.message)
    return data as { name: string; description: string; content: Content } | null
}
