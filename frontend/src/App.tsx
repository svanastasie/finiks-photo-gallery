import type { CSSProperties } from 'react'
import styles from './App.module.css'

const categories = ['Все фото', 'Сон', 'Портреты', 'Будни', 'Смешное']

const galleryColumns = [
  [
    { color: '#ddba97', height: 309 },
    { color: '#b7c7b3', height: 400 },
    { color: '#aebecc', height: 384 },
  ],
  [
    { color: '#cc6c6d', height: 405 },
    { color: '#e6c3c7', height: 389 },
    { color: '#cbc6d9', height: 251 },
  ],
  [
    { color: '#c98f78', height: 229 },
    { color: '#ded1be', height: 341 },
  ],
]

export default function App() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.brand}>meowments</p>
        <p className={styles.about}>О котике</p>
      </header>

      <main className={styles.main}>
        <section className={styles.hero} aria-labelledby="gallery-title">
          <div className={styles.intro}>
            <p className={styles.eyebrow} lang="en">THE LITTLE THINGS IN LIFE</p>
            <h1 id="gallery-title">Маленькая жизнь кота Финика</h1>
            <p className={styles.description}>Галерея фотографий, созданная в память о любимом котике</p>
          </div>
          <p className={styles.count}>24 фотографии</p>
        </section>

        <section className={styles.gallery} aria-label="Галерея">
          <ul className={styles.categories} aria-label="Категории">
            {categories.map((category, index) => (
              <li key={category} className={index === 0 ? styles.currentCategory : undefined}>
                {category}
              </li>
            ))}
          </ul>

          <div className={styles.masonry} aria-hidden="true">
            {galleryColumns.map(column => (
              <div className={styles.column} key={column[0].color}>
                {column.map(({ color, height }) => (
                  <div
                    className={styles.tile}
                    key={color}
                    style={{ '--tile-color': color, '--tile-ratio': `356 / ${height}` } as CSSProperties}
                  />
                ))}
              </div>
            ))}
          </div>
        </section>
      </main>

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
