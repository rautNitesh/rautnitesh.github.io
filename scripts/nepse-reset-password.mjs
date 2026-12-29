// Sets a temporary password for a user who asked by email.
//   SUPABASE_SECRET_KEY=... node --env-file=.env.local scripts/nepse-reset-password.mjs user@example.com
// For a QR menu account add --menu and set MENU_SUPABASE_SECRET_KEY instead.
// Only do this when the request came from that same address.
import { randomBytes } from "node:crypto"
import { createClient } from "@supabase/supabase-js"

const args = process.argv.slice(2)
const menu = args.includes("--menu")
const url = menu ? process.env.NEXT_PUBLIC_MENU_SUPABASE_URL
    : process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
const key = menu ? process.env.MENU_SUPABASE_SECRET_KEY : process.env.SUPABASE_SECRET_KEY
const email = args.find((a) => !a.startsWith("--"))?.trim().toLowerCase()
if (!url || !key || !email) {
    console.error("Usage: nepse-reset-password.mjs [--menu] <email>, with that project's URL and secret key set.")
    process.exit(1)
}
const admin = createClient(url, key, { auth: { persistSession: false } }).auth.admin

let user
for (let page = 1; !user; page++) {
    const { data, error } = await admin.listUsers({ page, perPage: 1000 })
    if (error) throw error
    user = data.users.find((u) => u.email?.toLowerCase() === email)
    if (data.users.length < 1000) break
}
if (!user) {
    console.error("No account with that email.")
    process.exit(1)
}
const password = randomBytes(12).toString("base64url")
const { error } = await admin.updateUserById(user.id, { password })
if (error) throw error
console.log(`Temporary password for ${email}: ${password}\nAsk them to change it on /${menu ? "menu" : "nepse"}/account.`)
