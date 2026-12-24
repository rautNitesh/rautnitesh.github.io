import Gtm from "@/components/mv/Gtm"
import { MvProvider } from "@/components/mv/MvProvider"
import QueryProvider from "@/components/mv/QueryProvider"
import { SkeletonProvider } from "@/components/mv/Skeletons"
import TmdbCredit from "@/components/mv/TmdbCredit"

export default function MvLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <Gtm />
            <QueryProvider>
                <SkeletonProvider>
                    <MvProvider>{children}</MvProvider>
                </SkeletonProvider>
            </QueryProvider>
            <TmdbCredit />
        </>
    )
}
