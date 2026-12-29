import { test } from "node:test"
import assert from "node:assert/strict"

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://tracker.example.co"
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "tracker-key"
process.env.NEXT_PUBLIC_MENU_SUPABASE_URL = "https://menu.example.co"
process.env.NEXT_PUBLIC_MENU_SUPABASE_PUBLISHABLE_KEY = "menu-key"

// Look enough like a browser for the library to turn on its one-client cache.
globalThis.window = { document: {}, addEventListener() {}, removeEventListener() {}, location: new URL("https://site.test/") }
globalThis.document = { cookie: "", visibilityState: "hidden" }
// The auth library would open a channel between tabs, which keeps Node running.
delete globalThis.BroadcastChannel

const { supabase } = await import("../src/lib/nepse/supabase.ts")
const { menuSupabase } = await import("../src/lib/menu/supabase.ts")
const { projectFor } = await import("../src/lib/menu/project.ts")

const host = async (client) => {
    await client.auth.stopAutoRefresh()
    return new URL(client.supabaseUrl).host
}

test("the menu and the tracker keep separate clients, whichever is used first", async () => {
    assert.equal(await host(supabase()), "tracker.example.co")
    assert.equal(await host(menuSupabase()), "menu.example.co")
    assert.equal(await host(supabase()), "tracker.example.co")
})

test("the menu client is made once", () => {
    assert.equal(menuSupabase(), menuSupabase())
})

test("each path is served by its own project", () => {
    for (const path of ["/menu", "/menu/login", "/menu/account"])
        assert.deepEqual(projectFor(path), { url: "https://menu.example.co", key: "menu-key" })
    for (const path of ["/nepse", "/nepse/account"])
        assert.deepEqual(projectFor(path), { url: "https://tracker.example.co", key: "tracker-key" })
})

test("a missing menu project is not replaced by the tracker's", () => {
    delete process.env.NEXT_PUBLIC_MENU_SUPABASE_URL
    assert.equal(projectFor("/menu").url, undefined)
})
