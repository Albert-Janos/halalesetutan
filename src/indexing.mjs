export const indexingEnabled = process.env.CF_PAGES === '1' &&
  process.env.CF_PAGES_BRANCH === 'main' &&
  process.env.ALLOW_PRODUCTION_INDEXING === '1'
