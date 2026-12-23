import test from "node:test"
import assert from "node:assert/strict"
import { parseCredentials, hashPassword, verifyPassword } from "../src/lib/server/password.ts"

test("email is normalised", () =>
    assert.equal(parseCredentials({ email: "  Me@X.com ", password: "12345678" }).email, "me@x.com"))
test("rejects bad input", () => {
    for (const b of [null, {}, { email: "nope", password: "12345678" }, { email: "a@b.co", password: "1234567" },
        { email: "a@b.co", password: "x".repeat(201) }, { email: 1, password: 2 }]) assert.equal(parseCredentials(b), null)
})
test("hash round trip", async () => {
    const h = await hashPassword("correct horse")
    assert.equal(await verifyPassword("correct horse", h), true)
    assert.equal(await verifyPassword("wrong horse!", h), false)
    assert.equal(await verifyPassword("x", "garbage"), false)
    assert.notEqual(h, await hashPassword("correct horse"))
})
