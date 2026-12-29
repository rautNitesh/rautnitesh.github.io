import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { access } from "@/lib/nepse/access"

/** Keeps the Supabase session cookie fresh and applies the tracker's access rules. */
export async function proxy(request: NextRequest) {
    let response = NextResponse.next({ request })
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    if (!url || !key) return response

    const supabase = createServerClient(url, key, {
        cookies: {
            getAll: () => request.cookies.getAll(),
            setAll: (cookies, headers) => {
                cookies.forEach(({ name, value }) => request.cookies.set(name, value))
                response = NextResponse.next({ request })
                cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
                Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v))
            },
        },
    })
    const { data } = await supabase.auth.getClaims()
    const rule = access(request.nextUrl.pathname, Boolean(data?.claims))
    if (!rule) return response
    const to = new URL("redirect" in rule ? rule.redirect : rule.rewrite, request.url)
    const res = "redirect" in rule ? NextResponse.redirect(to) : NextResponse.rewrite(to)
    response.cookies.getAll().forEach((c) => res.cookies.set(c))
    return res
}

export const config = { matcher: "/nepse/:path*" }
