import { createBrowserClient } from "@supabase/ssr"
import type { SupabaseClient } from "@supabase/supabase-js"
import { menuProject } from "./project.ts"

let client: SupabaseClient | undefined

/** Browser client for the menu project. */
export function menuSupabase() {
    const { url, key } = menuProject()
    if (!url || !key) throw new Error("This page is not configured yet.")
    // The library's own cache holds one client for all projects, so it would hand back the tracker's.
    return (client ??= createBrowserClient(url, key, { isSingleton: false }))
}
