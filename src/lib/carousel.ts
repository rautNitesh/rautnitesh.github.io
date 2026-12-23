export const wrap = (i: number, n: number) => ((i % n) + n) % n

// Shortest signed distance from the active slot to slot i.
export function offset(i: number, active: number, n: number) {
    const d = wrap(i - active, n)
    return d > n / 2 ? d - n : d
}

export function swipeDir(dx: number, dy: number): -1 | 0 | 1 {
    if (Math.abs(dx) <= 40 || Math.abs(dx) <= Math.abs(dy)) return 0
    return dx < 0 ? 1 : -1
}

// Where a cartridge rests. With an even count, the one opposite the front hides behind it.
export function ringSpot(o: number, n: number, spread: number) {
    if (n % 2 === 0 && Math.abs(o) === n / 2) return { x: 0, y: 0.15, z: -4.5 }
    return { x: o * spread, y: o === 0 ? 0 : 0.15, z: -Math.abs(o) * 1.6 }
}
