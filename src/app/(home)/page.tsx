import About from "@/components/home/About"
import Contact from "@/components/home/Contact"
import Hero from "@/components/home/Hero"
import Numbers from "@/components/home/Numbers"
import SiteHeader from "@/components/home/SiteHeader"
import SkillBoard from "@/components/home/SkillBoard"
import WorkIndex from "@/components/home/WorkIndex"

export default function Home() {
    return (
        <>
            <SiteHeader />
            <main>
                <Hero />
                <WorkIndex />
                <About />
                <Numbers />
                <SkillBoard />
            </main>
            <Contact />
        </>
    )
}
