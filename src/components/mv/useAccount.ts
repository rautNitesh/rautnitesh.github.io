import { useCallback, useEffect, useRef, useState } from "react"
import type { Op, State } from "@/lib/mv-ops"
import { clearLocal, queueOp, sync } from "@/lib/mv-sync"

export type User = { id: string; email: string }
export type Account = ReturnType<typeof useAccount>

class SignedOut extends Error {}

async function post(path: string, body: unknown): Promise<Response> {
    const res = await fetch(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
    }).catch(() => null)
    if (!res) throw new Error("Couldn't reach the server. Try again.")
    if (res.ok) return res
    const { error } = await res.json().catch(() => ({ error: null }))
    const message = error ?? "Something went wrong. Try again."
    throw res.status === 401 ? new SignedOut(message) : new Error(message)
}

const send = async (ops: Op[]): Promise<State> => (await post("/api/mv/sync", { ops })).json()

/** Who is signed in, and keeping this browser's history in step with their account. */
export function useAccount(onState: () => void) {
    const [user, setUser] = useState<User | null>(null)
    const [ready, setReady] = useState(false)
    const [syncError, setSyncError] = useState(false)
    const current = useRef<User | null>(null)
    const queue = useRef<Promise<unknown>>(Promise.resolve())

    const become = useCallback((u: User | null) => {
        current.current = u
        setUser(u)
    }, [])

    // One sync at a time; resolves to whether the server now has everything.
    const syncNow = useCallback((): Promise<boolean> => {
        const run = queue.current.then(async () => {
            const u = current.current
            if (!u) return false
            try {
                await sync(u.id, send)
                setSyncError(false)
                onState()
                return true
            } catch (e) {
                // An expired session keeps the local data, to be sent after the next login.
                if (e instanceof SignedOut) become(null)
                else setSyncError(true)
                return false
            }
        })
        queue.current = run
        return run
    }, [become, onState])

    useEffect(() => {
        fetch("/api/auth/me")
            .then((r) => (r.ok ? r.json() : { user: null }))
            .catch(() => ({ user: null }))
            .then(({ user }) => {
                setReady(true)
                if (!user) return
                become(user)
                void syncNow()
            })
        const again = () => { if (document.visibilityState === "visible") void syncNow() }
        document.addEventListener("visibilitychange", again)
        window.addEventListener("online", again)
        return () => {
            document.removeEventListener("visibilitychange", again)
            window.removeEventListener("online", again)
        }
    }, [become, syncNow])

    const enter = useCallback(async (path: string, email: string, password: string) => {
        const { user } = await (await post(path, { email, password })).json()
        become(user)
        await syncNow()
    }, [become, syncNow])

    const signup = useCallback((email: string, password: string) =>
        enter("/api/auth/signup", email, password), [enter])
    const login = useCallback((email: string, password: string) =>
        enter("/api/auth/login", email, password), [enter])

    const logout = useCallback(async () => {
        if (!(await syncNow()) && current.current &&
            !window.confirm("Some changes have not synced and will be lost. Log out anyway?")) return
        try {
            await post("/api/auth/logout", {})
        } catch {
            setSyncError(true)
            return
        }
        become(null)
        setSyncError(false)
        clearLocal()
        onState()
    }, [become, onState, syncNow])

    const push = useCallback((op: Op) => {
        queueOp(op)
        if (current.current) void syncNow()
    }, [syncNow])

    return { user, ready, syncError, signup, login, logout, push, retry: syncNow }
}
