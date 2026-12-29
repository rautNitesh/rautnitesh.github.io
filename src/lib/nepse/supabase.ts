import { createBrowserClient } from "@supabase/ssr"

/** Browser client. The publishable key is public; row level security protects the data. */
export function supabase() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    if (!url || !key) throw new Error("This page is not configured yet.")
    return createBrowserClient(url, key)
}
