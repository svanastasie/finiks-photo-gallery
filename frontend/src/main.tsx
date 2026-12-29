import { createRoot } from 'react-dom/client'
import '@fontsource/montserrat/latin-400.css'
import '@fontsource/montserrat/cyrillic-400.css'
import '@fontsource/montserrat/latin-500.css'
import '@fontsource/montserrat/cyrillic-500.css'
import '@fontsource/montserrat/cyrillic-600.css'
import '@fontsource/montserrat/latin-500-italic.css'
import App from './App'
import './base.css'

createRoot(document.getElementById('root')!).render(<App />)
