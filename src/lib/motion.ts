const clamp = (v: number) => Math.min(1, Math.max(0, v))

// One eased full turn, in radians. A finished turn equals no turn.
export function spin(elapsed: number, duration: number) {
    const t = elapsed / duration
    if (t <= 0 || t >= 1) return 0
    return Math.PI * 2 * t * t * (3 - 2 * t)
}

// Height above the resting place for the staggered entrance.
export function dropIn(elapsed: number, index: number) {
    const t = clamp((elapsed - index * 90) / 600)
    return 6 * Math.pow(1 - t, 3)
}

export const bob = (time: number, seed: number) => ({
    y: Math.sin(time / 900 + seed) * 0.07,
    ry: Math.sin(time / 1500 + seed * 2) * 0.1,
})
