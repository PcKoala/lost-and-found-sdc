import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // The API and uploaded photos are served by the Express server. Proxying them keeps
    // everything on one origin, so the httpOnly session cookie is a plain first-party cookie.
    proxy: {
      '/api': 'http://localhost:3001',
      '/uploads': 'http://localhost:3001',
    },
  },
})
