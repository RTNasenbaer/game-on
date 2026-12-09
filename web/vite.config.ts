import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Relative base: läuft unter GitHub Pages (/game-on/) und in der Android-App.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
