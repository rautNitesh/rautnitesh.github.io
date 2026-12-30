import { test } from "node:test"
import assert from "node:assert/strict"
import { access } from "../src/lib/menu/access.ts"
import {
    byCategory, cleanInfo, cleanItem, droppedFiles, filterItems, initials, photoFiles, qrSvg, slugFor, withIds,
} from "../src/lib/menu/menu.ts"

const item = (over = {}) => ({ id: "a1", name: "Momo", category: "Snacks", price: "220", description: "", photo: null,
    diet: "", popular: false, soldOut: false, ...over })
const info = { phone: "", address: "", hours: "", note: "" }

test("links are readable and end in a random part", () => {
    assert.equal(slugFor("Himalayan Café & Bar!", "x7k2"), "himalayan-cafe-bar-x7k2")
    assert.equal(slugFor("नेपाली भान्सा", "x7k2"), "menu-x7k2")
    assert.ok(slugFor("a".repeat(200), "x7k2").length <= 50)
})

test("an item is trimmed and its price becomes a number", () => {
    const { item: clean, errors } = cleanItem(item({ name: " Momo ", category: " Snacks ", price: " 220.50 ", diet: "veg" }))
    assert.deepEqual(errors, {})
    assert.deepEqual(clean, { id: "a1", name: "Momo", category: "Snacks", price: 220.5, description: "",
        photo: null, diet: "veg", popular: false, soldOut: false })
})

test("each missing or wrong field is named, so it can be shown beside the field", () => {
    const fields = (over) => Object.keys(cleanItem(item(over)).errors)
    assert.deepEqual(fields({ name: " ", category: " ", price: "" }), ["name", "price", "category"])
    assert.deepEqual(fields({ price: "abc" }), ["price"])
    assert.deepEqual(fields({ price: "-1" }), ["price"])
    assert.equal(cleanItem(item({ name: "" })).item, null)
})

test("menu details are trimmed", () => {
    assert.equal(cleanInfo({ ...info, phone: " 9800000000 " }).phone, "9800000000")
})

test("items saved before they had ids are given different ones", () => {
    const content = withIds({ info, items: [item({ id: undefined }), item({ id: undefined }), item({ id: "keep" })] })
    assert.equal(new Set(content.items.map((i) => i.id)).size, 3)
    assert.equal(content.items[2].id, "keep")
    assert.equal(content.logo, null)
})

test("search looks at names, descriptions and categories, ignoring case", () => {
    const items = [item({ name: "Momo", category: "Snacks" }), item({ name: "Tea", category: "Drinks", description: "With spices" })]
    const names = (q) => filterItems(items, q).map((i) => i.name)
    assert.deepEqual(names("  MOM "), ["Momo"])
    assert.deepEqual(names("spice"), ["Tea"])
    assert.deepEqual(names("drink"), ["Tea"])
    assert.deepEqual(names("pice"), [], "not the middle of a word")
    assert.deepEqual(names("with spi"), ["Tea"])
    assert.deepEqual(names(""), ["Momo", "Tea"])
})

test("without a logo the initials stand in", () => {
    assert.equal(initials("Himalayan Cafe"), "HC")
    assert.equal(initials("  momo "), "M")
    assert.equal(initials("नेपाली भान्सा"), "नभ")
    assert.equal(initials(""), "?")
})

test("only pictures that a change stopped using are removed", () => {
    const menu = (logo, photo) => ({ logo, items: [{ photo }] })
    assert.deepEqual(droppedFiles(menu("u/logo", "u/a"), menu("u/logo", "u/a")), [])
    assert.deepEqual(droppedFiles(menu("u/logo", "u/a"), menu("u/new", "u/a")), ["u/logo.jpg", "u/logo_s.jpg"])
    assert.deepEqual(droppedFiles(menu(null, "u/a"), menu(null, null)), ["u/a.jpg", "u/a_s.jpg"])
})

test("items are grouped by category in the order categories first appear", () => {
    const groups = byCategory([item({ name: "a", category: "Drinks" }), item({ name: "b", category: "Food" }),
        item({ name: "c", category: "Drinks" })])
    assert.deepEqual(groups.map((g) => [g.category, g.items.map((i) => i.name)]), [["Drinks", ["a", "c"]], ["Food", ["b"]]])
})

test("each photo has a full file and a small one", () => {
    assert.deepEqual(photoFiles({ items: [{ photo: "u/a" }, { photo: null }] }), ["u/a.jpg", "u/a_s.jpg"])
    assert.deepEqual(photoFiles({ logo: "u/l", items: [] }), ["u/l.jpg", "u/l_s.jpg"])
})

test("the QR card shows the logo when there is one, and the initials when not", () => {
    const modules = { size: 2, data: [1, 0, 0, 1] }
    assert.match(qrSvg(modules, "Cafe", "data:image/jpeg;base64,AAAA"), /<image [^>]*href="data:image\/jpeg;base64,AAAA"/)
    assert.doesNotMatch(qrSvg(modules, "Himalayan Cafe"), /<image /)
    assert.match(qrSvg(modules, "Himalayan Cafe"), />HC</)
    assert.match(qrSvg(modules, "Cafe"), /viewBox="0 0 600 900"/)
})

test("the QR card carries the site's brand and cannot be broken by the menu name", () => {
    const svg = qrSvg({ size: 2, data: [1, 0, 0, 1] }, "Tom & <Jerry>")
    assert.match(svg, /niteshraut\.com\.np/)
    assert.match(svg, /Tom &amp; &lt;Jerry&gt;/)
    assert.equal(svg.match(/h1v1h-1z/g).length, 2)
})

test("visitors get the landing page, and editing needs a login", () => {
    assert.deepEqual(access("/menu", false), { rewrite: "/menu/welcome" })
    assert.equal(access("/menu", true), null)
    assert.equal(access("/menu/login", false), null)
    assert.equal(access("/menu/welcome", false), null)
    assert.deepEqual(access("/menu/edit/abc", false), { redirect: "/menu/login" })
    assert.deepEqual(access("/menu/login", true), { redirect: "/menu" })
})
