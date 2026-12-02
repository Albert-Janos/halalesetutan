export const pricing = {
  version: '2026-12-02.1',
  services: {
    halaleset: { from: 89900, fixedRange: true },
    fertotlenites: { from: 49900, fixedRange: true },
    specialis: { from: 149900, fixedRange: false },
    szagtalanitas: { from: 29900, fixedRange: false },
    hagyatek: { from: 59900, fixedRange: false },
    'teljes-koru': { from: 199900, fixedRange: false },
  },
  areas: {
    unknown: { label: 'Nem tudom', percent: null },
    up20: { label: '20 m²-ig', percent: 100 },
    up40: { label: '20–40 m²', percent: 130 },
    up60: { label: '40–60 m²', percent: 160 },
    up100: { label: '60–100 m²', percent: 200 },
    over100: { label: '100 m² felett', percent: null },
  },
  zones: {
    unknown: { label: 'Nem tudom pontosan', fee: null },
    budapest: { label: 'Budapest', fee: 0 },
    up30: { label: 'Budapesttől 30 km-en belül', fee: 9900 },
    up60: { label: '30–60 km', fee: 19900 },
    up100: { label: '60–100 km', fee: 29900 },
  },
  extras: {
    szagtalanitas: { label: 'Szagtalanítás', fee: 29900 },
    hagyatek: { label: 'Hagyatékkiürítés', fee: null },
    butor: { label: 'Bútorok és ingóságok eltávolítása', fee: null },
  },
  included: {
    szagtalanitas: ['szagtalanitas'],
    hagyatek: ['hagyatek', 'butor'],
    'teljes-koru': ['hagyatek', 'butor'],
  },
  upperPercent: 125,
  upperStep: 1000,
  surcharges: { night: 0, weekend: 0, holiday: 0 },
} as const

export const urgencies = {
  urgent: 'Minél hamarabb',
  today: 'A mai napon',
  soon: '1–2 napon belül',
  scheduled: 'Előre egyeztetett időpontban',
} as const

export const conditions = {
  unknown: 'Nem tudom megítélni',
  known: 'Az érintett felületek és a szennyeződés ismertek',
  complex: 'Összetett vagy erős szennyeződés',
} as const

export type Service = keyof typeof pricing.services | 'unknown'
export type Extra = keyof typeof pricing.extras
export type Urgency = keyof typeof urgencies
export type EstimateInput = {
  service: Service
  area: keyof typeof pricing.areas
  zone: keyof typeof pricing.zones
  condition: keyof typeof conditions
  urgency: Urgency
  extras: Extra[]
}
