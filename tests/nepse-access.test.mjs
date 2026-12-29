import { test } from "node:test"
import assert from "node:assert/strict"
import { access } from "../src/lib/nepse/access.ts"

test("visitors see the landing page at /nepse without changing the address", () => {
    assert.deepEqual(access("/nepse", false), { rewrite: "/nepse/welcome" })
    assert.equal(access("/nepse", true), null)
})

test("market pages are open to everyone, including search engines", () => {
    for (const path of ["/nepse/stocks", "/nepse/stock/NABIL", "/nepse/privacy", "/nepse/login",
        "/nepse/welcome", "/nepse/opengraph-image"])
        assert.equal(access(path, false), null, path)
})

test("personal pages need a login", () => {
    for (const path of ["/nepse/upload", "/nepse/account", "/nepse/anything-else", "/nepse/stockfoo"])
        assert.deepEqual(access(path, false), { redirect: "/nepse/login" }, path)
})

test("signed-in users skip the login page", () => {
    assert.deepEqual(access("/nepse/login", true), { redirect: "/nepse" })
    assert.equal(access("/nepse/upload", true), null)
})
