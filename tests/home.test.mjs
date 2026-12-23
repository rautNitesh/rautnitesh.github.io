import test from "node:test"
import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { getTier } from "../src/lib/tier.ts"
import { wrap, offset, swipeDir, ringSpot } from "../src/lib/carousel.ts"
import { spin, dropIn, bob } from "../src/lib/motion.ts"
import { PROJECTS, inkOn, contrast } from "../src/lib/projects.ts"

const desktop = { width: 1440, finePointer: true, reducedMotion: false, webgl: true, memory: 8, saveData: false }

test("desktop gets full motion", () => assert.equal(getTier(desktop), "full"))
test("reduced motion or no webgl gets still", () => {
    assert.equal(getTier({ ...desktop, reducedMotion: true }), "still")
    assert.equal(getTier({ ...desktop, webgl: false }), "still")
})
test("narrow, coarse, low memory or save-data gets light", () => {
    for (const weak of [{ width: 991 }, { finePointer: false }, { memory: 4 }, { saveData: true }])
        assert.equal(getTier({ ...desktop, ...weak }), "light")
})
test("unknown memory does not downgrade", () => assert.equal(getTier({ ...desktop, memory: undefined }), "full"))

test("wrap and offset take the short way round", () => {
    assert.equal(wrap(-1, 5), 4)
    assert.equal(wrap(5, 5), 0)
    assert.equal(offset(4, 0, 5), -1)
    assert.equal(offset(0, 4, 5), 1)
})
test("swipe ignores vertical and tiny drags", () => {
    assert.equal(swipeDir(-60, 10), 1)
    assert.equal(swipeDir(60, 10), -1)
    assert.equal(swipeDir(50, 80), 0)
    assert.equal(swipeDir(20, 0), 0)
})

test("four projects in order, without Suqo", () =>
    assert.deepEqual(PROJECTS.map((p) => p.title), ["Suggestic", "SiPhoX Health", "Aveva Insights", "COR"]))
test("text on every shell colour passes AA", () => {
    for (const p of PROJECTS) assert.ok(contrast(p.color, inkOn(p.color)) >= 4.5, p.title)
})
test("every project image exists", () => {
    for (const p of PROJECTS) assert.ok(existsSync("public" + p.image), p.title)
})

test("the About portrait is light enough for phones", () => {
    const src = readFileSync("src/components/home/About.tsx", "utf8").match(/src="([^"]+)"/)[1]
    assert.ok(statSync("public" + src).size < 200_000, src)
})

test("spin is one full turn that rests at zero", () => {
    assert.equal(spin(0, 700), 0)
    assert.ok(Math.abs(spin(350, 700) - Math.PI) < 1e-9)
    assert.equal(spin(700, 700), 0)
    assert.equal(spin(-5, 700), 0)
})
test("cartridges drop in one after another and land", () => {
    assert.equal(dropIn(0, 0), 6)
    assert.equal(dropIn(50, 2), 6)
    assert.ok(dropIn(300, 0) < dropIn(300, 1))
    assert.equal(dropIn(5000, 3), 0)
})
test("idle float stays subtle", () => {
    for (let t = 0; t < 20000; t += 137) {
        const b = bob(t, 1)
        assert.ok(Math.abs(b.y) <= 0.08 && Math.abs(b.ry) <= 0.12)
    }
})

test("four cartridges sit symmetrically, the fourth behind the front one", () => {
    assert.equal(ringSpot(1, 4, 3).x, -ringSpot(-1, 4, 3).x)
    const back = ringSpot(2, 4, 3)
    assert.equal(back.x, 0)
    assert.ok(back.z < ringSpot(1, 4, 3).z)
})
test("five cartridges still fan out to both sides", () => assert.equal(ringSpot(2, 5, 3).x, 6))
test("one email address across the site", () => {
    for (const file of readdirSync("src", { recursive: true }).filter((f) => f.endsWith(".tsx")))
        for (const [, to] of readFileSync("src/" + file, "utf8").matchAll(/mailto:([^"]+)/g))
            assert.equal(to, "rautesh6@gmail.com", file)
})
