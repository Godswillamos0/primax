import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const DEFAULT_API = 'https://primax.onrender.com/api/v1'

/** Asks for the film list and the main font while the app code is still downloading. */
function earlyRequests(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const api = (env.VITE_API_BASE_URL || DEFAULT_API).replace(/\/$/, '')
  return {
    name: 'primax-early-requests',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, { bundle }) {
        const font = Object.keys(bundle ?? {}).find((file) => /onest-latin-wght-normal.*\.woff2$/.test(file))
        return [
          { tag: 'link', attrs: { rel: 'preload', as: 'fetch', href: `${api}/films`, crossorigin: 'anonymous' }, injectTo: 'head' },
          ...(font
            ? [{ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${font}`, crossorigin: 'anonymous' }, injectTo: 'head' as const }]
            : []),
        ]
      },
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), earlyRequests(mode)],
  build: {
    rollupOptions: {
      output: {
        // Rarely changes, so returning visitors keep it across releases.
        manualChunks: { react: ['react', 'react-dom', 'react-router-dom'] },
      },
    },
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    proxy: {
      '/api': {
        target: 'https://primax.onrender.com',
        changeOrigin: true,
      },
    },
  },
}))
