import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    proxy: {
      // Forward all /api/* requests from the Vite dev server (http://localhost:5173)
      // directly to the ASP.NET Core backend (https://localhost:7033).
      // This bypasses self-signed TLS certificate rejections in the browser
      // and eliminates any CORS preflight issues during development.
      '/api': {
        target: 'http://localhost:5292',
        changeOrigin: true,
        secure: false,      // accept the self-signed dev certificate
        rewrite: (path) => path,
      },
      '/hubs': {
        target: 'http://localhost:5292',
        ws: true,
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
