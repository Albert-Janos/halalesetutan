export const pricing = {
  version: '2026-12-02.2',
  vatPercent: 27,
  floorNet: 25000,
  materialHandlingNet: 0,
  zones: {
    budapest: { label: 'Budapest', net: 0 },
    pest: { label: 'Pest vármegye (Budapesten kívül)', net: 25000 },
    regional: { label: 'Pest vármegyén kívül, Budapesttől 100 km-ig', net: 35000 },
  },
} as const

export const items = {
  normal: { label: 'Normál lakás- és hagyatékkiürítés', net: 10000, unit: 'm³' },
  contaminated: { label: 'Szennyezett bútorok és lomok elszállítása', net: 17000, unit: 'm³' },
  fluids: { label: 'Testnedvvel közvetlenül szennyezett tárgyak elszállítása', net: 20000, unit: 'm³' },
  textiles: { label: 'Szennyezett ruházat, ágynemű és kisebb tárgyak elszállítása', net: 20000, unit: 'zsák' },
  surface: { label: 'Szennyezett felületek takarítása és fertőtlenítése', net: 5000, unit: 'm²' },
  fluidSurface: { label: 'Testnedvvel szennyezett felületek takarítása és fertőtlenítése', net: 10000, unit: 'm²' },
  ozone: { label: 'Ózonos szagtalanítás', net: 10000, unit: 'm²', block: 30 },
  ulv: { label: 'ULV-fertőtlenítés', net: 10000, unit: 'm²', block: 50 },
} as const

export type Item = keyof typeof items
export const removal = ['normal', 'contaminated', 'fluids', 'textiles'] as const
const dirtyRemoval = ['contaminated', 'fluids', 'textiles'] as const
const surfaces = ['surface', 'fluidSurface'] as const
const treatments = ['ozone', 'ulv'] as const
type Flow = { title: string; description: string; work: readonly Item[]; extras: readonly Item[] }
export const flows = {
  halaleset: { title: 'Haláleset utáni takarítás', description: 'Felületek tisztítása és fertőtlenítése, szükség esetén elszállítással.', work: surfaces, extras: [...dirtyRemoval, ...treatments] },
  kiurites: { title: 'Haláleset utáni kiürítés', description: 'Bútorok, lomok, tárgyak és textíliák elszállítása.', work: removal, extras: [...surfaces, ...treatments] },
  hagyatek: { title: 'Normál lakás- és hagyatékkiürítés', description: 'Nem szennyezett bútorok és ingóságok elszállítása.', work: ['normal'], extras: [] },
  extrem: { title: 'Extrém takarítás', description: 'Elhanyagolt vagy felhalmozással érintett ingatlanok rendbetétele.', work: ['normal', 'contaminated', ...surfaces], extras: treatments },
  fertotlenites: { title: 'Fertőtlenítés és szagtalanítás', description: 'Felületkezelés, ózonos szagtalanítás és ULV-fertőtlenítés.', work: [], extras: [...surfaces, ...treatments] },
  'teljes-koru': { title: 'Teljes körű takarítás és kiürítés', description: 'A takarítási, fertőtlenítési és kiürítési munkák együtt.', work: [...removal, ...surfaces], extras: treatments },
} as const satisfies Record<string, Flow>
export type Service = keyof typeof flows
export type Zone = keyof typeof pricing.zones | 'outside'
export type EstimateInput = {
  service: Service | null
  amounts: Partial<Record<Item, number>>
  zone: Zone | null
  floor: number | null
  lift: boolean | null
}
export const urgencies = { urgent: 'Sürgős', today: 'Ma', flexible: 'Egyeztethető' } as const
export type Urgency = keyof typeof urgencies

export function resolveService(value: unknown): Service | null {
  if (value === 'specialis') return 'halaleset'
  if (value === 'szagtalanitas') return 'fertotlenites'
  return typeof value === 'string' && Object.hasOwn(flows, value) ? value as Service : null
}
