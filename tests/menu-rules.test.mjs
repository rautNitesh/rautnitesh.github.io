import { test } from "node:test"
import assert from "node:assert/strict"
import { access } from "../src/lib/menu/access.ts"
import { byCategory, cleanContent, photoFiles, qrSvg, slugFor } from "../src/lib/menu/menu.ts"

const item = (over = {}) => ({ name: "Momo", category: "Snacks", price: "220", description: "", photo: null,
    diet: "", popular: false, soldOut: false, ...over })
const info = { phone: "", address: "", hours: "", note: "" }

test("links are readable and end in a random part", () => {
    assert.equal(slugFor("Himalayan Café & Bar!", "x7k2"), "himalayan-cafe-bar-x7k2")
    assert.equal(slugFor("नेपाली भान्सा", "x7k2"), "menu-x7k2")
    assert.ok(slugFor("a".repeat(200), "x7k2").length <= 50)
})

test("content is trimmed, prices become numbers and blank rows are dropped", () => {
    const { content, error } = cleanContent({ ...info, phone: " 9800000000 " }, [
        item({ name: " Momo ", category: " Snacks ", price: " 220.50 ", diet: "veg" }),
        item({ name: "", category: "Snacks", price: "" }),
    ])
    assert.equal(error, null)
    assert.equal(content.info.phone, "9800000000")
    assert.deepEqual(content.items, [{ name: "Momo", category: "Snacks", price: 220.5, description: "",
        photo: null, diet: "veg", popular: false, soldOut: false }])
})

test("every item needs a name, a category and a price", () => {
    const check = (over) => cleanContent(info, [item(over)]).error
    assert.match(check({ name: "" }), /name/i)
    assert.match(check({ category: " " }), /category/i)
    assert.match(check({ price: "" }), /price/i)
    assert.match(check({ price: "abc" }), /price/i)
    assert.match(check({ price: "-1" }), /price/i)
    assert.match(cleanContent(info, Array.from({ length: 101 }, () => item())).error, /100/)
})

test("items are grouped by category in the order categories first appear", () => {
    const groups = byCategory([item({ name: "a", category: "Drinks" }), item({ name: "b", category: "Food" }),
        item({ name: "c", category: "Drinks" })])
    assert.deepEqual(groups.map((g) => [g.category, g.items.map((i) => i.name)]), [["Drinks", ["a", "c"]], ["Food", ["b"]]])
})

test("each photo has a full file and a small one", () => {
    assert.deepEqual(photoFiles({ items: [{ photo: "u/a" }, { photo: null }] }), ["u/a.jpg", "u/a_s.jpg"])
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
