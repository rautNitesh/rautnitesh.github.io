import { neon, NeonQueryFunction } from "@neondatabase/serverless"

let client: NeonQueryFunction<false, false> | undefined

/** Created on first use, so a build without DATABASE_URL still succeeds. Server only. */
export function sql() {
    if (!client) {
        const url = process.env.DATABASE_URL
        if (!url) throw new Error("DATABASE_URL is not set")
        client = neon(url)
    }
    return client
}
