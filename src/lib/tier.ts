export type Tier = "full" | "light" | "still"

export type Env = {
    width: number
    finePointer: boolean
    reducedMotion: boolean
    webgl: boolean
    memory?: number
    saveData?: boolean
}

export function getTier(e: Env): Tier {
    if (e.reducedMotion || !e.webgl) return "still"
    const weak = e.width < 992 || !e.finePointer || e.saveData || (e.memory !== undefined && e.memory <= 4)
    return weak ? "light" : "full"
}
