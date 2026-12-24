import test from "node:test"
import assert from "node:assert/strict"
import { pageTitle, pageDescription, faq, jsonLd } from "../src/lib/seo/content.ts"
import { CURATED_IDS } from "../src/lib/seo/curated.ts"

const movie = {
    id: "tt1375666", kind: "movie", title: "Inception", year: 2010, overview: "A thief steals secrets.",
    poster: "https://image.tmdb.org/t/p/w500/p.jpg", backdrop: null, genres: ["Action"], runtime: 148,
    released: "2010-07-15", seasons: null, episodes: null, creators: ["Christopher Nolan"],
    cast: [{ name: "Leonardo DiCaprio", role: "Cobb" }], trailerKey: null,
    providers: [{ region: "US", link: "https://www.themoviedb.org/x", names: ["Netflix"] }], related: [],
}
const show = { ...movie, kind: "tv", title: "Breaking Bad", seasons: 5, episodes: 62, providers: [] }

test("titles only promise what the page has", () => {
    assert.equal(pageTitle(movie), "Inception (2010): Synopsis, Cast and Where to Watch")
    assert.equal(pageTitle({ ...movie, providers: [] }), "Inception (2010): Synopsis and Cast")
    assert.equal(pageTitle({ ...show, year: null }), "Breaking Bad: Seasons, Episodes and Cast")
})
test("description is short and complete", () => {
    const d = pageDescription({ ...movie, overview: "word ".repeat(100) })
    assert.ok(d.length <= 160 && d.endsWith("…") && !d.endsWith(" …"))
    assert.ok(!pageDescription({ ...movie, overview: "", year: null }).includes("null"))
})
test("questions only where there is an answer", () => {
    assert.equal(faq(movie).length, 5)
    assert.deepEqual(faq({ ...movie, cast: [], runtime: null, released: null, creators: [], providers: [] }), [])
})
test("json-ld cannot close its script tag and claims no rating", () => {
    const out = jsonLd({ ...movie, overview: "</script><script>x" }, "https://x/y")
    assert.ok(!out.includes("</script") && !out.includes("aggregateRating"))
    assert.equal(JSON.parse(out)["@graph"][0]["@type"], "Movie")
    assert.equal(JSON.parse(jsonLd(show, "https://x/y"))["@graph"][0]["@type"], "TVSeries")
})
test("curated ids start from the landing seeds", () => assert.ok(CURATED_IDS.includes("tt1375666") && CURATED_IDS.length >= 8))
