import { defineConfig } from 'astro/config'
import { localApi } from './scripts/local-api.mjs'

export default defineConfig({
  devToolbar: { enabled: false },
  vite: { plugins: [localApi()] },
})
