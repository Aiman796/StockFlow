
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/StockFlow/',
  devtools: {
    apply: 'serve',
  },
  plugins: [react()],
})
