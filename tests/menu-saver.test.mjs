import { test } from "node:test"
import assert from "node:assert/strict"
import { createSaver } from "../src/lib/menu/saver.ts"

/** A save that the test finishes by hand. */
function setup() {
    const writes = [], shown = []
    const save = createSaver([], (value) => new Promise((ok, fail) => writes.push({ value, ok, fail })), (v) => shown.push(v))
    const tick = () => new Promise((r) => setImmediate(r))
    return { save, writes, last: () => shown.at(-1), tick }
}
const add = (x) => (list) => [...list, x]

test("a change shows at once, before it is saved", async () => {
    const { save, writes, last, tick } = setup()
    const done = save(add("a"))
    assert.deepEqual(last(), ["a"])
    await tick(); writes[0].ok()
    assert.equal(await done, null)
})

test("changes are written one at a time, each on top of the last", async () => {
    const { save, writes, tick } = setup()
    const first = save(add("a")), second = save(add("b"))
    await tick()
    assert.equal(writes.length, 1)
    writes[0].ok(); await first; await tick()
    assert.deepEqual(writes[1].value, ["a", "b"])
    writes[1].ok(); await second
})

test("a failed change is undone and later ones still apply", async () => {
    const { save, writes, last, tick } = setup()
    const first = save(add("a")), second = save(add("b"))
    await tick(); writes[0].fail(new Error("No connection"))
    assert.equal(await first, "No connection")
    assert.deepEqual(last(), ["b"])
    await tick(); writes[1].ok()
    assert.equal(await second, null)
    assert.deepEqual(writes[1].value, ["b"])
})
