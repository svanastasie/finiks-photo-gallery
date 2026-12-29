import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  publicDir: command === 'serve' && !isPreview ? '../assets/gallery' : 'public',
}))
