import AboutDialog from './about/AboutDialog'
import Gallery from './gallery/Gallery'
import Footer from './Footer'
import styles from './App.module.css'

export default function App() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.brand}>meowments</p>
        <AboutDialog />
      </header>

      <Gallery />

      <Footer />
    </div>
  )
}
