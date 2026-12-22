import MvClient from "@/components/mv/MvClient"
import QueryProvider from "@/components/mv/QueryProvider"
import { SkeletonProvider } from "@/components/mv/Skeletons"

export const metadata = { title: "Movies & Series | Nitesh" }

export default function MvPage() {
    return (
        <QueryProvider>
            <SkeletonProvider>
                <MvClient />
            </SkeletonProvider>
        </QueryProvider>
    )
}
