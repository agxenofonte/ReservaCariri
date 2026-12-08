import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/auth': 'http://127.0.0.1:8000',
      '/owner': 'http://127.0.0.1:8000',
      '/platform-admin': 'http://127.0.0.1:8000',
      '/public': 'http://127.0.0.1:8000',
    },
  },
})