import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Em desenvolvimento o site roda no Vite (porta 5173) e a API no FastAPI (porta 8000).
    // O proxy repassa tudo que começa com /api para o FastAPI, então o código usa só "/api/...".
    proxy: { '/api': 'http://localhost:8000' },
  },
})
