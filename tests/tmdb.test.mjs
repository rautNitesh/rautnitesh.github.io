import test from "node:test"
import assert from "node:assert/strict"
import { toSeoTitle } from "../src/lib/seo/tmdb-map.ts"
import { getSeoTitle, getRelatedIds } from "../src/lib/server/tmdb.ts"

const json = (body, status = 200) => Response.json(body, { status })
const fake = (t, answer) => {
    process.env.TMDB_READ_TOKEN = "test-token"
    return t.mock.method(globalThis, "fetch", async (url, init) => answer(String(url), init))
}

test("an empty record maps to safe defaults", () => {
    const t = toSeoTitle("tt0000001", "movie", { title: "X" })
    assert.deepEqual([t.year, t.poster, t.overview, t.cast, t.providers, t.related, t.trailerKey], [null, null, "", [], [], [], null])
})
test("a full record is mapped", () => {
    const t = toSeoTitle("tt0903747", "tv", {
        name: "Breaking Bad", first_air_date: "2008-01-20", number_of_seasons: 5, number_of_episodes: 62,
        poster_path: "/p.jpg", created_by: [{ name: "Vince Gilligan" }], genres: [{ name: "Crime" }],
        credits: { cast: [{ name: "Bryan Cranston", character: "Walter White" }] },
        videos: { results: [{ site: "YouTube", type: "Trailer", key: "abc123XYZ_-" }] },
        "watch/providers": { results: { US: { link: "https://www.themoviedb.org/tv/1/watch", flatrate: [{ provider_name: "Netflix" }], buy: [{ provider_name: "Netflix" }] }, FR: {} } },
        recommendations: { results: [{ id: 7, name: "Ozark", first_air_date: "2017-07-21", poster_path: null }] },
    })
    assert.equal(t.year, 2008)
    assert.equal(t.poster, "https://image.tmdb.org/t/p/w500/p.jpg")
    assert.equal(t.trailerKey, "abc123XYZ_-")
    assert.deepEqual(t.providers, [{ region: "US", link: "https://www.themoviedb.org/tv/1/watch", names: ["Netflix"] }])
    assert.deepEqual(t.related, [{ tmdbId: 7, kind: "tv", title: "Ozark", year: 2017, poster: null }])
})
test("unknown to TMDB is null", async (t) => {
    const f = fake(t, () => json({ movie_results: [], tv_results: [] }))
    assert.equal(await getSeoTitle("tt0000001"), null)
    assert.equal(f.mock.calls[0].arguments[1].headers.authorization, "Bearer test-token")
})
test("a busy or broken TMDB throws instead of looking like 'unknown'", async (t) => {
    for (const status of [429, 500, 401]) {
        fake(t, () => json({}, status))
        await assert.rejects(getSeoTitle("tt0000001"), new RegExp(String(status)))
    }
})
test("finds then loads the title", async (t) => {
    fake(t, (url) => url.includes("/find/") ? json({ movie_results: [{ id: 27205 }], tv_results: [] })
        : json({ title: "Inception", release_date: "2010-07-15" }))
    const r = await getSeoTitle("tt1375666")
    assert.deepEqual([r.id, r.kind, r.title, r.year], ["tt1375666", "movie", "Inception", 2010])
})
test("no token means no lookup", async (t) => {
    const f = fake(t, () => json({}))
    delete process.env.TMDB_READ_TOKEN
    assert.equal(await getSeoTitle("tt1375666"), null)
    assert.equal(f.mock.callCount(), 0)
})
test("related titles without an IMDb id are dropped", async (t) => {
    fake(t, (url) => url.includes("/movie/1/") ? json({ imdb_id: "tt0000009" }) : json({}, 500))
    const item = { kind: "movie", title: "A", year: 2000, poster: null }
    assert.deepEqual(await getRelatedIds([{ ...item, tmdbId: 1 }, { ...item, tmdbId: 2 }]),
        [{ id: "tt0000009", title: "A", year: 2000, poster: null }])
})
