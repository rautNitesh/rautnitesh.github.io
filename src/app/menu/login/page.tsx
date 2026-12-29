import type { Metadata } from "next"
import AuthForm from "@/components/nepse/AuthForm"

export const metadata: Metadata = { title: "Log in | QR Menu", robots: { index: false } }

export default function MenuLoginPage() {
    return <AuthForm app="menu" next="/menu" title="Make your QR menu"
        intro="One free account, one menu. Add your items, download the QR code and put it on your tables." />
}
