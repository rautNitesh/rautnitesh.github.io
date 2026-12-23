export const fail = (status: number, error: string) => Response.json({ error }, { status })

/**
 * Requiring a JSON content type keeps cross-site HTML forms from reaching the handlers.
 * Returns the parsed body (null if unreadable), or a 415 response to send back.
 */
export async function readJson(req: Request): Promise<{ body: unknown } | Response> {
    if (!req.headers.get("content-type")?.startsWith("application/json"))
        return fail(415, "Expected application/json.")
    return { body: await req.json().catch(() => null) }
}
