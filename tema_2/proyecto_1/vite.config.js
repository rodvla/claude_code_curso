import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,           // escucha en 0.0.0.0
    port: 5173,
    open: true,
    strictPort: false,
    // Acepta cualquier host de la red local (móvil, otro PC, etc.)
    // En producción cambia esto a una whitelist.
    allowedHosts: true,
  },
})
