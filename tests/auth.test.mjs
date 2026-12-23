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
test("rejects emails the database cannot store", () => {
    for (const email of ["a\u0000@b.co", "a\u0007@b.co", "a\ud800@b.co"])
        assert.equal(parseCredentials({ email, password: "12345678" }), null, JSON.stringify(email))
})
