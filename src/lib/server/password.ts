import { randomBytes, scrypt, timingSafeEqual } from "node:crypto"

const KEY_LENGTH = 64

const derive = (pw: string, salt: Buffer) =>
    new Promise<Buffer>((resolve, reject) =>
        scrypt(pw, salt, KEY_LENGTH, (err, key) => (err ? reject(err) : resolve(key))))

export function parseCredentials(body: unknown): { email: string; password: string } | null {
    const { email, password } = (body ?? {}) as Record<string, unknown>
    if (typeof email !== "string" || typeof password !== "string") return null
    const clean = email.trim().toLowerCase()
    if (clean.length > 254 || /[\p{Cc}\p{Surrogate}]/u.test(clean) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return null
    if (password.length < 8 || password.length > 200) return null
    return { email: clean, password }
}

export async function hashPassword(pw: string): Promise<string> {
    const salt = randomBytes(16)
    const key = await derive(pw, salt)
    return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`
}

export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
    const [scheme, salt, hash] = stored.split("$")
    if (scheme !== "scrypt" || !salt || !hash) return false
    const expected = Buffer.from(hash, "base64")
    if (expected.length !== KEY_LENGTH) return false
    return timingSafeEqual(await derive(pw, Buffer.from(salt, "base64")), expected)
}
