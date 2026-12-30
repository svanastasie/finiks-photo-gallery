import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import appPackage from './package.json' with { type: 'json' }

export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  define: { __FRONTEND_VERSION__: JSON.stringify(appPackage.version) },
  publicDir: command === 'serve' && !isPreview ? '../assets/gallery' : 'public',
  server: {
    proxy: { '/api': process.env.MEOWMENTS_API_TARGET || 'http://127.0.0.1:8000' },
  },
}))
