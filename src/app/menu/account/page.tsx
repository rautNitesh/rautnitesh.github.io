import type { Metadata } from "next"
import AccountView from "@/components/nepse/AccountView"

export const metadata: Metadata = { title: "Account | QR Menu", robots: { index: false } }

export default function MenuAccountPage() {
    return <AccountView app="menu" />
}
