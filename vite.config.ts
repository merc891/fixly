import { copyFile, cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { dashboardSections, flowCreationPagePaths, flowSetupPages, mobileTypographyPreviewFile } from './src/features/dashboard/dashboard-sections'

import { offerDetailIds, offerDetailPath, offerGeographyPreviewPath, searchMotionPreviewPath } from './src/features/offers/offer-routes'

const root = fileURLToPath(new URL('.', import.meta.url))
const appPages = [
  'design-system',
  'design-system/preview',
  'preview/flows/new',
  'preview/postback-status-options',
  ...flowSetupPages.map(page => page.path.slice(1)),
  ...Object.values(flowCreationPagePaths).map(path => path.slice(1)),
  'preview/flows/connection-preview',
  ...['1042', '1047', '1048', '1051', '1060', '1061', '1062', '1063', '1070', '1072', '1075', '1080', '1083', '1084', '1081', '1082', '1031', '1093', '1094', '1095', '1096'].map(id => 'preview/flows/' + id),
  offerGeographyPreviewPath.slice(1),
  searchMotionPreviewPath.slice(1),
  ...dashboardSections.map(({ id }) => `preview/${id}`),
  ...offerDetailIds.map((id) => offerDetailPath(id).slice(1)),
]

export default defineConfig({
  base: `${(process.env.FIXLY_BASE_PATH ?? '').replace(/\/+$/, '')}/`,
  build: {
    rollupOptions: {
      input: [resolve(root, 'index.html'), resolve(root, mobileTypographyPreviewFile)],
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'publish-static-pages',
      apply: 'build',
      async writeBundle({ dir }) {
        if (!dir) return
        const index = resolve(dir, 'index.html')
        const prototypes = (await readdir(root)).filter((file) =>
          file !== mobileTypographyPreviewFile && /^fixly-[\w-]+\.html$/.test(file),
        )

        await Promise.all([
          // The HTML prototypes use their original relative asset URLs.
          cp(resolve(root, 'assets'), resolve(dir, 'assets'), {
            recursive: true,
            filter: (source) => !source.endsWith('/.DS_Store'),
          }),
          ...prototypes.map(async (file) => {
            const html = await readFile(resolve(root, file), 'utf8')
            // Hide the legacy navigation placeholder in the public copies.
            await writeFile(resolve(dir, file), html.replace(/^[\t ]*<a href="#" title="Статистика">[^\r\n]*<\/a>\r?\n/gm, ''))
          }),
          // Pages serves directory indexes for direct links and refreshes.
          ...appPages.map(async (page) => {
            const folder = resolve(dir, page)
            await mkdir(folder, { recursive: true })
            await copyFile(index, resolve(folder, 'index.html'))
          }),
        ])
      },
    },
  ],
  optimizeDeps: { entries: ['index.html'] },
  server: { host: '127.0.0.1', port: 4173 },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
