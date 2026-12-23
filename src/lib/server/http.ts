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

/** Log unexpected failures and answer with JSON that gives nothing away. */
export const handle = (fn: (req: Request) => Promise<Response>) => async (req: Request) => {
    try {
        return await fn(req)
    } catch (err) {
        console.error(err)
        return fail(500, "Something went wrong. Try again.")
    }
}

/** Netlify sets the first header itself; the second is what `next dev` provides. */
export const clientIp = (req: Request) =>
    req.headers.get("x-nf-client-connection-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    "unknown"
