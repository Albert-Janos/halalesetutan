import type { QuoteInterest } from './site.ts'

export const extremePath = '/extrem-takaritas/'
export const retiredTreatmentPath = '/fertotlenites/'

export const servicePaths = {
  halaleset: '/specialis-takaritas/#halaleset',
  specialis: '/specialis-takaritas/',
  fertotlenites: `${extremePath}#fertotlenites`,
  szagtalanitas: `${extremePath}#szagtalanitas`,
  hagyatek: '/hagyatekkiurites/',
  'teljes-koru': '/hagyatekkiurites/#teljes-koru',
} as const

export type LandingService = keyof typeof servicePaths
const paths = new Set<string>(['/', '/arak/', '/rolunk/', '/kapcsolat/', ...Object.values(servicePaths).map(path => path.split('#')[0])])

export function pagePath(value: unknown) {
  if (value === retiredTreatmentPath) return extremePath
  return typeof value === 'string' && paths.has(value) ? value : null
}

export function journeyLink(destination: '/arak/' | '/kapcsolat/', from: string, service?: QuoteInterest) {
  const params = new URLSearchParams({ from })
  if (service) params.set('service', service)
  return `${destination}?${params}${destination === '/arak/' ? '#kalkulator' : '#urlap'}`
}
