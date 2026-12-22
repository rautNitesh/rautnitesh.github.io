import MvClient from "@/components/mv/MvClient"
import QueryProvider from "@/components/mv/QueryProvider"

export const metadata = { title: "Movies & Series | Nitesh" }

export default function MvPage() {
    return (
        <QueryProvider>
            <MvClient />
        </QueryProvider>
    )
}
