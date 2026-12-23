import test from "node:test"
import assert from "node:assert/strict"
import { clientIp, handle } from "../src/lib/server/http.ts"

const req = (headers = {}) => new Request("http://x/api", { headers })

test("a thrown error becomes a JSON 500 without leaking details", async (t) => {
    const log = t.mock.method(console, "error", () => {})
    const res = await handle(async () => { throw new Error("password=hunter2 refused") })(req())
    assert.equal(res.status, 500)
    assert.deepEqual(await res.json(), { error: "Something went wrong. Try again." })
    assert.equal(log.mock.callCount(), 1)
})
test("a normal response passes through", async () =>
    assert.equal((await handle(async () => new Response(null, { status: 204 }))(req())).status, 204))
test("the platform's client address wins over a forwardable one", () => {
    assert.equal(clientIp(req({ "x-nf-client-connection-ip": "1.1.1.1", "x-forwarded-for": "9.9.9.9" })), "1.1.1.1")
    assert.equal(clientIp(req({ "x-forwarded-for": "2.2.2.2, 3.3.3.3" })), "2.2.2.2")
    assert.equal(clientIp(req()), "unknown")
})
