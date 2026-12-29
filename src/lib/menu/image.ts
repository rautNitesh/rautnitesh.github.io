/** Shrinks a picture until its JPEG fits a byte limit. The encoder is passed in. */
export function fitWithin(width: number, height: number, maxSide: number) {
    const scale = Math.min(1, maxSide / Math.max(width, height))
    return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

export async function compress<T extends { size: number }>(
    encode: (width: number, height: number, quality: number) => Promise<T>,
    width: number, height: number, { maxBytes, maxSide }: { maxBytes: number; maxSide: number },
): Promise<T> {
    // Lower the quality first, then the dimensions.
    for (let side = maxSide; side >= 80; side = Math.floor(side * 0.8)) {
        const size = fitWithin(width, height, side)
        for (const quality of [0.82, 0.7, 0.58]) {
            const out = await encode(size.width, size.height, quality)
            if (out.size <= maxBytes) return out
        }
    }
    throw new Error("This picture could not be made small enough. Try another one.")
}
