/** Browser side of menu photos: shrink, upload and remove. */
import { menuSupabase } from "./supabase.ts"
import { compress } from "./image.ts"
import { fullFile, smallFile } from "./menu.ts"

export const BUCKET = "menu"

export const photoUrl = (file: string) =>
    `${process.env.NEXT_PUBLIC_MENU_SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${file}`

function encoder(picture: ImageBitmap) {
    return (width: number, height: number, quality: number) => new Promise<Blob>((resolve, reject) => {
        const canvas = document.createElement("canvas")
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext("2d")!
        // JPEG has no transparency.
        context.fillStyle = "#fff"
        context.fillRect(0, 0, width, height)
        context.drawImage(picture, 0, 0, width, height)
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read that picture."))), "image/jpeg", quality)
    })
}

/** Uploads a full picture (100 KB at most) and a small one for the list. Returns their shared name. */
export async function uploadPhoto(file: File) {
    const db = menuSupabase()
    const user = (await db.auth.getUser()).data.user
    if (!user) throw new Error("Log in again to add photos.")
    const picture = await createImageBitmap(file).catch(() => {
        throw new Error("That file is not a picture this browser can read. Use a JPG or PNG.")
    })
    const encode = encoder(picture)
    const full = await compress(encode, picture.width, picture.height, { maxBytes: 100_000, maxSide: 1200 })
    const small = await compress(encode, picture.width, picture.height, { maxBytes: 15_000, maxSide: 320 })
    picture.close()

    const name = `${user.id}/${crypto.randomUUID()}`
    for (const [path, blob] of [[fullFile(name), full], [smallFile(name), small]] as const) {
        const { error } = await db.storage.from(BUCKET)
            .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" })
        if (error) throw new Error(error.message)
    }
    return name
}

export async function removeFiles(files: string[]) {
    if (files.length) await menuSupabase().storage.from(BUCKET).remove(files)
}

/** Everything a user has uploaded, for account deletion. */
export async function removeAllPhotos(userId: string) {
    const bucket = menuSupabase().storage.from(BUCKET)
    const { data, error } = await bucket.list(userId, { limit: 1000 })
    if (error) throw new Error(error.message)
    await removeFiles(data.map((f) => `${userId}/${f.name}`))
}
