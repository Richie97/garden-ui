import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: {
    // In dev, proxy /api to the local Express server (port 3001).
    // If the server isn't running, API calls time out and the app
    // falls back to localStorage automatically.
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})
