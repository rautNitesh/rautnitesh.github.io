import type { Metadata } from "next"
import AuthForm from "@/components/nepse/AuthForm"

export const metadata: Metadata = { title: "Log in | NEPSE Portfolio Tracker", robots: { index: false } }

export default function LoginPage() {
    return <AuthForm />
}
