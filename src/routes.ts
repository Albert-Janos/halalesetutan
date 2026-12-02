export const servicePaths = {
  halaleset: '/specialis-takaritas/#halaleset',
  specialis: '/specialis-takaritas/',
  fertotlenites: '/fertotlenites/',
  szagtalanitas: '/fertotlenites/#szagtalanitas',
  hagyatek: '/hagyatekkiurites/',
  'teljes-koru': '/hagyatekkiurites/#teljes-koru',
} as const

export type LandingService = keyof typeof servicePaths
const paths = new Set<string>(['/', '/arak/', '/rolunk/', '/kapcsolat/', ...Object.values(servicePaths).map(path => path.split('#')[0])])

export function pagePath(value: unknown) {
  return typeof value === 'string' && paths.has(value) ? value : null
}

export function journeyLink(destination: '/arak/' | '/kapcsolat/', from: string, service?: LandingService) {
  const params = new URLSearchParams({ from })
  if (service) params.set('service', service)
  return `${destination}?${params}${destination === '/arak/' ? '#kalkulator' : '#urlap'}`
}
