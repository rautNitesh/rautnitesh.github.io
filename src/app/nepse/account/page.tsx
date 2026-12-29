import type { Metadata } from "next"
import AccountView from "@/components/nepse/AccountView"

export const metadata: Metadata = { title: "Account | NEPSE Portfolio Tracker", robots: { index: false } }

export default function AccountPage() {
    return <AccountView />
}
