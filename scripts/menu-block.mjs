// Takes down an abusive menu and deletes its photos.
//   node --env-file=.env.local scripts/menu-block.mjs <link-name>
// Needs MENU_SUPABASE_SECRET_KEY (the menu project's secret key) set in your shell. The page disappears within five minutes.
import { createClient } from "@supabase/supabase-js"

const slug = process.argv[2]
const url = process.env.NEXT_PUBLIC_MENU_SUPABASE_URL
const key = process.env.MENU_SUPABASE_SECRET_KEY
if (!slug || !url || !key) {
    console.error("Usage: menu-block.mjs <link-name>, with NEXT_PUBLIC_MENU_SUPABASE_URL and MENU_SUPABASE_SECRET_KEY set.")
    process.exit(1)
}
const db = createClient(url, key, { auth: { persistSession: false } })

const { data, error } = await db.from("menus").update({ blocked: true }).eq("slug", slug).select("user_id").maybeSingle()
if (error || !data) {
    console.error(error?.message ?? "No menu with that link name.")
    process.exit(1)
}
const bucket = db.storage.from("menu")
const files = await bucket.list(data.user_id, { limit: 1000 })
if (files.error) throw files.error
if (files.data.length) await bucket.remove(files.data.map((f) => `${data.user_id}/${f.name}`))
console.log(`Blocked ${slug} and removed ${files.data.length} photo files.`)
