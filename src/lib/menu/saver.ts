/**
 * Saves changes one at a time and shows each at once. A change that fails is undone;
 * the ones queued behind it still apply.
 */
export function createSaver<T>(initial: T, write: (value: T) => Promise<void>, show: (value: T) => void) {
    let saved = initial
    const pending: ((value: T) => T)[] = []
    let queue: Promise<unknown> = Promise.resolve()
    const view = () => pending.reduce((value, change) => change(value), saved)

    /** Resolves to null once stored, or to the reason it could not be. */
    return (change: (value: T) => T): Promise<string | null> => {
        pending.push(change)
        show(view())
        const done = queue.then(async () => {
            try {
                const next = change(saved)
                await write(next)
                saved = next
                return null
            } catch (err) {
                return (err as Error).message
            } finally {
                pending.shift()
                show(view())
            }
        })
        queue = done
        return done
    }
}
