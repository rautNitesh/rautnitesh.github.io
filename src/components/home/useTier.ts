"use client"

import { useEffect, useState } from "react"
import { getTier, Tier } from "@/lib/tier"

// "still" on the server and first paint, so content shows before any 3D.
export function useTier(): Tier {
    const [tier, setTier] = useState<Tier>("still")

    useEffect(() => {
        const webgl = !!document.createElement("canvas").getContext("webgl2")
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
        const fine = window.matchMedia("(pointer: fine)")
        const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
        const read = () => setTier(getTier({
            width: window.innerWidth,
            finePointer: fine.matches,
            reducedMotion: reduced.matches,
            webgl,
            memory: nav.deviceMemory,
            saveData: nav.connection?.saveData,
        }))
        read()
        window.addEventListener("resize", read)
        reduced.addEventListener("change", read)
        return () => {
            window.removeEventListener("resize", read)
            reduced.removeEventListener("change", read)
        }
    }, [])

    return tier
}
