import AboutDialog from './about/AboutDialog'
import Gallery from './gallery/Gallery'
import styles from './App.module.css'

export default function App() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.brand}>meowments</p>
        <AboutDialog />
      </header>

      <Gallery />

      <footer className={styles.footer} lang="en">
        <p className={styles.versions}>
          <span>Frontend v1.0.0</span>
          <span>Backend v1.0.0</span>
          <span>Replica A</span>
        </p>
        <p>Made with love</p>
      </footer>
    </div>
  )
}
