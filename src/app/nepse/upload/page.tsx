import type { Metadata } from "next"
import UploadForm from "@/components/nepse/UploadForm"

export const metadata: Metadata = { title: "Upload | NEPSE Portfolio Tracker", robots: { index: false } }

export default function UploadPage() {
    return <UploadForm />
}
