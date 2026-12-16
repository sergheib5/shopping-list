import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// Get base path from environment variable, default to '/' for local dev and Vercel
// For GitHub Pages, set VITE_BASE_PATH to your repo name (e.g., '/shopping-list/')
const base = process.env.VITE_BASE_PATH || '/'

export default defineConfig({
  plugins: [react()],
  base: base,
  server: process.env.VITE_USE_FIRESTORE_EMULATOR === 'true' ? {
    proxy: {
      '/google.firestore.v1.Firestore': { target: 'http://127.0.0.1:8080' },
      '/v1/projects/demo-': { target: 'http://127.0.0.1:8080' }
    }
  } : undefined,
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: true,
  },
})
