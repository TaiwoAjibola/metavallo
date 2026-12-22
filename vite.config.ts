import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import type { IncomingMessage, ServerResponse } from 'node:http'
import groqHandler from './api/groq'

/**
 * Mounts the same Groq proxy used on Vercel inside the Vite dev server, so
 * `npm run dev` behaves like production without needing the Vercel CLI.
 */
function devApi(): Plugin {
  return {
    name: 'metavallo-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/groq', (req, res) => {
        void groqHandler(req as IncomingMessage, res as ServerResponse)
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (env.GROQ_API_KEY) process.env.GROQ_API_KEY = env.GROQ_API_KEY

  return {
    plugins: [
      react(),
      tailwindcss(),
      devApi(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
        manifest: {
          name: 'Metavallo · Family Health Companion',
          short_name: 'Metavallo',
          description:
            'Understand your health, keep track of what matters, and know what to do next. A calm health companion for you and your family.',
          theme_color: '#1F7049',
          background_color: '#FAF8F3',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          categories: ['health', 'medical', 'lifestyle'],
          icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          globIgnores: ['**/pdf-*.js'],
          navigateFallbackDenylist: [/^\/api\//],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        },
      }),
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            supabase: ['@supabase/supabase-js'],
          },
        },
      },
    },
    server: { port: 5173 },
  }
})
