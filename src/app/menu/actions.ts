"use server"

import { revalidatePath } from "next/cache"
import { SLUG } from "@/lib/menu/menu"

/** Makes a saved menu show at once. Harmless if anyone else calls it. */
export async function refreshMenu(slug: string) {
    if (SLUG.test(slug) && slug.length <= 60) revalidatePath(`/m/${slug}`)
}
