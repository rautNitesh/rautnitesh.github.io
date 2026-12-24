import { createHash, randomBytes } from "node:crypto"
import { cookies } from "next/headers"
import { sql } from "./db"

const COOKIE = "mv_session"
const MAX_AGE = 30 * 24 * 60 * 60

export type User = { id: string; email: string }

// Only the hash is stored, so a leaked table cannot be replayed as cookies.
const digest = (token: string) => createHash("sha256").update(token).digest("hex")

export async function createSession(userId: string): Promise<void> {
    const token = randomBytes(32).toString("base64url")
    const expires = new Date(Date.now() + MAX_AGE * 1000).toISOString()
    await sql()`delete from sessions where user_id = ${userId} and expires_at < now()`
    await sql()`insert into sessions (token_hash, user_id, expires_at)
                values (${digest(token)}, ${userId}, ${expires})`
    const jar = await cookies()
    jar.set(COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: MAX_AGE,
    })
}

export async function currentUser(): Promise<User | null> {
    const token = (await cookies()).get(COOKIE)?.value
    if (!token) return null
    const rows = await sql()`select u.id, u.email from sessions s join users u on u.id = s.user_id
                             where s.token_hash = ${digest(token)} and s.expires_at > now()`
    return (rows[0] as User | undefined) ?? null
}

export async function destroySession(): Promise<void> {
    const jar = await cookies()
    const token = jar.get(COOKIE)?.value
    if (token) await sql()`delete from sessions where token_hash = ${digest(token)}`
    jar.delete(COOKIE)
}
