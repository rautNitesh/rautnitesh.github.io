import s from "./home.module.scss"

const services = [
    ["Frontend Development", "Web and mobile-based software development to build enterprise solutions. Modern JAM Stack development."],
    ["Latest Technology", "Constantly upgrading to keep pace with the industry’s latest conventions and technology."],
    ["100% End Result", "The goal is to push limits and consistently meet your expectations."],
]

export default function About() {
    return (
        <section id="about" className={s.section}>
            <h2>About me</h2>
            <div className={s.about}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/nitesh-about.webp" alt="Portrait of Nitesh Raut" loading="lazy" />
                <div>
                    <p className={s.bio}>
                        IT enthusiast versed in the frontend aspect of web development — skilled with a great ability to learn,
                        communicate, and solve problems. Bachelors in Computer Science &amp; Information Technology (Bsc. CSIT).
                        Working as a Software Engineer since 2020, part of several teams and lead a few, delivering results
                        across different tech stacks while maintaining consumer satisfaction.
                    </p>
                    <dl className={s.services}>
                        {services.map(([name, text]) => (
                            <div key={name}>
                                <dt>{name}</dt>
                                <dd>{text}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </div>
        </section>
    )
}
