import { test } from "node:test"
import assert from "node:assert/strict"
import { compress, fitWithin } from "../src/lib/menu/image.ts"

// Stands in for the browser's JPEG encoder: size grows with area and quality.
const encoder = (bytesPerPixel) => async (width, height, quality) =>
    ({ size: Math.round(width * height * quality * bytesPerPixel), width, height, quality })

test("pictures shrink to fit but never grow", () => {
    assert.deepEqual(fitWithin(4000, 3000, 1200), { width: 1200, height: 900 })
    assert.deepEqual(fitWithin(300, 200, 1200), { width: 300, height: 200 })
})

test("an easy picture keeps full size and good quality", async () => {
    const out = await compress(encoder(0.05), 4000, 3000, { maxBytes: 100_000, maxSide: 1200 })
    assert.equal(out.width, 1200)
    assert.equal(out.quality, 0.82)
})

test("a heavy picture is reduced until it is within the limit", async () => {
    const out = await compress(encoder(1), 4000, 3000, { maxBytes: 100_000, maxSide: 1200 })
    assert.ok(out.size <= 100_000)
    assert.ok(out.width < 1200)
})

test("a picture that cannot be made small enough is refused", async () => {
    await assert.rejects(compress(async () => ({ size: 999_999 }), 4000, 3000, { maxBytes: 100_000, maxSide: 1200 }), /small/)
})
