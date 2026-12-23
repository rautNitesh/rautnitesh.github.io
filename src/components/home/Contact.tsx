import s from "./home.module.scss"

export default function Contact() {
    return (
        <footer className={s.contact}>
            <h2>Say namaste</h2>
            <a className={s.mail} href="mailto:rautesh6@gmail.com">rautesh6@gmail.com</a>
            <p>&copy; niteshraut.com.np</p>
        </footer>
    )
}
