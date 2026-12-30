import { initials, smallFile } from "@/lib/menu/menu"
import { photoUrl } from "@/lib/menu/photos"
import ui from "./ui.module.scss"

/** The brand's logo, or its initials until one is uploaded. */
export default function Logo({ name, logo, size }: { name: string; logo?: string | null; size: number }) {
    return (
        <span className={ui.logo} style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">
            {logo
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={photoUrl(smallFile(logo))} width={size} height={size} alt="" />
                : initials(name)}
        </span>
    )
}
