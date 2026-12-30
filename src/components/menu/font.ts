import { Plus_Jakarta_Sans } from "next/font/google"

// One clean family for the whole menu app, served from this site so menus do not wait on another host.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-menu", display: "swap" })

export const font = jakarta.variable
