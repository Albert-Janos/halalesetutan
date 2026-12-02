import { readFile, writeFile } from 'node:fs/promises'
import { indexingEnabled } from './src/indexing.mjs'
import { defineConfig } from 'astro/config'
import { localApi } from './scripts/local-api.mjs'

export default defineConfig({
  site: 'https://halaleset-utan.hu',
  devToolbar: { enabled: false },
  integrations: [{
    name: 'approved-production-indexing',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        if (!indexingEnabled) return
        const headers = new URL('_headers', dir)
        const defaults = await readFile(headers, 'utf8')
        await writeFile(headers, defaults.replace(/^  X-Robots-Tag:.*\n/m, ''))
        await writeFile(new URL('robots.txt', dir), 'User-agent: *\nAllow: /\nSitemap: https://halaleset-utan.hu/sitemap.xml\n')
      },
    },
  }],
  vite: { plugins: [localApi()] },
})
