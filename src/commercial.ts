import { servicePaths } from './routes.ts'
import type { LandingService } from './routes.ts'

type Pair = readonly [string, string]
type CommercialService = 'specialis' | 'fertotlenites' | 'hagyatek'

type Block = 'scope' | 'process' | 'price' | 'faq'
type Landing = {
  title: string
  h1: string
  description: string
  lead: string
  scopeTitle: string
  scope: Pair[]
  processTitle: string
  process: Pair[]
  price: string
  faq: Pair[]
  image: string
  imageAlt: string
  hero: 'split' | 'reverse' | 'wide'
  order: Block[]
  related: LandingService[]
}

export const landings: Record<CommercialService, Landing> = {
  specialis: {
    title: 'Haláleset utáni speciális takarítás Budapesten',
    h1: 'Haláleset utáni speciális takarítás',
    description: 'Haláleset utáni helyszíni takarítás és segítség későn felfedezett esetben. A felmérés menete és a jóváhagyott induló árak Budapesten és környékén.',
    lead: 'Átvállaljuk az érintett helyiségek takarítását, és felmérjük a fertőtlenítés szükségességét. Későn felfedezett halálesetnél az anyagok állapota és a szagforrás is meghatározza a munkát.',
    scopeTitle: 'Mit vizsgálunk a helyszínen?',
    scope: [['Felületek és anyagok', 'Megnézzük, mely kemény és porózus felületek érintettek, és mit lehet tisztítással rendezni.'], ['Tartós szag', 'A szag forrása alapján döntjük el, indokolt-e külön szagtalanítás.'], ['Átadás feltételei', 'Megbeszéljük, mely helyiségek használhatók, és van-e további teendő az átadás után.']],
    processTitle: 'A munkát a helyszín állapota határozza meg',
    process: [['A helyzet tisztázása', 'Egyeztetjük, mikor vált hozzáférhetővé a helyszín, és mely részek érintettek.'], ['Munkasorrend', 'A felmérésből derül ki, hogyan épüljön egymásra a tisztítás, a fertőtlenítés és az esetleges szagtalanítás.'], ['Átadás', 'Áttekintjük a kezelt területet, és egyeztetjük az újbóli használat feltételeit.']],
    price: 'Az összetett munkához egyedi ajánlat készül. A kiinduló ár mellett a felületek anyaga, az érintettség mértéke és a szükséges kezelések határozzák meg a költséget.',
    faq: [['Kell előzetesen képeket küldenem?', 'A telefonos egyeztetéshez elég röviden leírni a helyzetet. Az oldalon nincs nyilvános képfeltöltés.'], ['A szagtalanítás a takarítás része?', 'A szagforrás felmérése után egyeztetjük, szükséges-e külön szagtalanítás, és hogyan illeszkedik a munkasorrendbe.'], ['Mikor használható újra a helyiség?', 'Ez a helyszíntől és az alkalmazott eljárástól függ. Az átadáskor egyeztetjük.']],
    image: 'special', imageAlt: 'Előkészített szakmai felszerelés és védőruha, illusztráció', hero: 'wide',
    order: ['process', 'scope', 'price', 'faq'], related: ['fertotlenites', 'hagyatek'],
  },
  fertotlenites: {
    title: 'Fertőtlenítés és szagtalanítás lakásban',
    h1: 'Fertőtlenítés és szagtalanítás',
    description: 'Célzott felületfertőtlenítés és tartós szagok kezelése. Ismerje meg a két szolgáltatás menetét és induló árát.',
    lead: 'Felületfertőtlenítésnél a kezelendő felületeket vizsgáljuk. Tartós szagnál a forrás felmérésével kezdünk. A szükséges kezelést mindkét esetben a helyszínhez igazítjuk.',
    scopeTitle: 'A felület anyaga és használata számít',
    scope: [['Érintési pontok és munkafelületek', 'A felmérésen áttekintjük a gyakran megérintett és a szennyeződés által érintett felületeket.'], ['Tisztítás és kezelés', 'Az eljárást a szennyeződéshez és a felület anyagához választjuk ki.']],
    processTitle: 'A felméréstől a fertőtlenítésig',
    process: [['A feladat kijelölése', 'Egyeztetjük a helyiségek használatát és a kezelendő felületeket.'], ['Kivitelezés', 'A szükséges tisztítást és fertőtlenítést egyeztetett sorrendben végezzük.'], ['Használat', 'Átadáskor jelezzük, mikor és hogyan vehető újra használatba a kezelt terület.']],
    price: 'Az ár a munkával érintett területtől és a kezelendő felületektől függ. Ismert területnél és kiszállási zónánál a kalkulátor előzetes ársávot mutat.',
    faq: [['Egyetlen helyiség fertőtlenítése is kérhető?', 'A felmérésen az érintett helyiségek alapján egyeztetjük a munka terjedelmét.'], ['Az ózonos szagtalanítás felületfertőtlenítésnek számít?', 'A szagtalanítás és a felületfertőtlenítés külön célú eljárás. Felmérés után javasoljuk a helyzethez illő kezelést.'], ['Anyagfüggő a kezelés?', 'Igen, számít például, hogy zárt, mosható vagy porózus felületről van szó.']],
    image: 'disinf', imageAlt: 'Felület tisztítása kék kendővel, illusztráció', hero: 'reverse',
    order: ['scope', 'price', 'process', 'faq'], related: ['fertotlenites', 'hagyatek'],
  },
  hagyatek: {
    title: 'Hagyatékkiürítés és ingóságok elszállítása',
    h1: 'Hagyatékkiürítés egyeztetett válogatással',
    description: 'Hagyatékkiürítés Budapesten és környékén. A megőrzendő iratokat és tárgyakat egyeztetés szerint elkülönítjük, a többit elszállítjuk.',
    lead: 'Segítünk átlátni a hátramaradt tárgyakat. Önnel egyeztetjük, mi maradjon meg, mit különítsünk el, és mi szállítható el.',
    scopeTitle: 'Mi maradjon, és mit szállítsunk el?',
    scope: [['Iratok és emléktárgyak', 'A megőrzendő iratok és személyes tárgyak körét előre tisztázzuk.'], ['Bútorok és ingóságok', 'Az egyeztetett tárgyakat válogatjuk és elszállítjuk. A hozzáférést és a rakodást is felmérjük.']],
    processTitle: 'Válogatás, elszállítás, átadás',
    process: [['Kiválogatási szempontok', 'Egyeztetjük, mire kell külön figyelni, és mihez kér külön jóváhagyást.'], ['Kiürítés', 'Az elkülönítés után a megbeszélt ingóságokat elszállítjuk.'], ['Átadás', 'Áttekintjük a helyiségeket és átadjuk a megőrzésre kijelölt tárgyakat az egyeztetett módon.']],
    price: 'A mennyiség, a pakolás, az emelet, a lift és a megközelíthetőség is befolyásolja az árat. A felmérés után részletezzük a feladatot és a költséget.',
    faq: [['Mi történik, ha fényképeket vagy iratokat találnak?', 'A megőrzés szempontjait előre egyeztetjük, hogy a fontos iratok és emlékek külön kerüljenek.'], ['Távolról is egyeztethetem a kiürítést?', 'Igen, előzetes kulcsátadással és a válogatási döntések egyeztetésével.'], ['Kérhető a kiürítés takarítással együtt?', 'Igen, ilyen esetben a teljes körű szolgáltatásnál egyben egyeztetjük a feladatokat.']],
    image: 'estate', imageAlt: 'Személyes tárgyak válogatása kartondobozokba, illusztráció', hero: 'split',
    order: ['scope', 'process', 'faq', 'price'], related: ['specialis', 'fertotlenites'],
  },

}

export const serviceEntries = (Object.keys(landings) as CommercialService[]).map(id => ({
  id, href: servicePaths[id], ...landings[id],
}))
