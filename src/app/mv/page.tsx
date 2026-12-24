import Gtm from "@/components/mv/Gtm"
import MvClient from "@/components/mv/MvClient"
import QueryProvider from "@/components/mv/QueryProvider"
import { SkeletonProvider } from "@/components/mv/Skeletons"

export const metadata = { title: "Movies & Series | Nitesh" }

export default function MvPage() {
    return (
        <>
            <Gtm />
            <QueryProvider>
                <SkeletonProvider>
                    <MvClient />
                </SkeletonProvider>
            </QueryProvider>
        </>
    )
}
