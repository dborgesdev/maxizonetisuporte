import { cpSync, mkdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

const pdfAssets = { 'standard_fonts': 'pdf-fonts', cmaps: 'pdf-cmaps', wasm: 'pdf-wasm', iccs: 'pdf-iccs' }
export default defineConfig(({ mode }) => ({
  plugins: [
    react(), tailwind(),
    {
      name: 'local-preview',
      async configureServer(server) {
        if (mode === 'demo') server.middlewares.use((await import('./scripts/demo')).demo)
      },
      async configurePreviewServer(server) {
        if (mode === 'demo') server.middlewares.use((await import('./scripts/demo')).demo)
      },
    },
    {
      name: 'pdf-resources',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          for (const [source, target] of Object.entries(pdfAssets)) {
            if (req.url?.startsWith('/' + target + '/')) req.url = req.url.replace('/' + target + '/', '/node_modules/pdfjs-dist/' + source + '/')
          }
          next()
        })
      },
      closeBundle() {
        mkdirSync('dist', { recursive: true })
        for (const [source, target] of Object.entries(pdfAssets)) cpSync('node_modules/pdfjs-dist/' + source, 'dist/' + target, { recursive: true })
        cpSync('node_modules/pdfjs-dist/LICENSE', 'dist/pdfjs-LICENSE.txt')
      },
    },
  ],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/pdfs/**', '**/docs/**', '**/conversa_*.pdf', '**/wordpress/**', '**/.qa/**'] } },
}))
