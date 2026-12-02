import { pricing } from './pricing.config.ts'
import { formatFt } from './estimate.ts'

export const site = {
  name: 'Haláleset Után',
  phone: '+36 70 803 5094',
  tel: 'tel:+36708035094',
  email: 'halalesetutansegitunk@gmail.com',
  area: 'Budapest és 100 km-es körzete',
}

export const services = [
  { id: 'halaleset', title: 'Haláleset utáni takarítás', price: pricing.services['halaleset'].from, image: 'clean-01', summary: 'Az érintett helyiségek megtisztítása és higiéniai rendbetétele.', detail: 'A szennyeződés jellegéhez választjuk meg a tisztítás és a fertőtlenítés módját. A későn felfedezett esetekben is segítünk.' },
  { id: 'fertotlenites', title: 'Fertőtlenítő takarítás', price: pricing.services['fertotlenites'].from, image: 'disinf-01', summary: 'Célzott fertőtlenítés az érintett felületeken és helyiségekben.', detail: 'Felmérjük, mely felületek igényelnek kezelést, és az anyagukhoz illő eljárást alkalmazzuk.' },
  { id: 'specialis', title: 'Összetett speciális takarítás', price: pricing.services['specialis'].from, image: 'special-01', summary: 'Többféle beavatkozást igénylő vagy erősen szennyezett helyszínekhez.', detail: 'A felmérés alapján állítjuk össze az egymásra épülő munkafolyamatokat. Baleset után és extrém szennyezettségnél is segítünk.' },
  { id: 'szagtalanitas', title: 'Szagtalanítás', price: pricing.services['szagtalanitas'].from, image: 'ozone-01', summary: 'Tartósan megmaradó szagok kezelése a szagforrás felmérésével.', detail: 'A megfelelő módszert a szagforrás és az ingatlan adottságai határozzák meg. Indokolt esetben ózongenerátort is alkalmazunk.' },
  { id: 'hagyatek', title: 'Hagyatékkiürítés', price: pricing.services['hagyatek'].from, image: 'estate-01', summary: 'Ingóságok válogatása és elszállítása az Ön útmutatása szerint.', detail: 'A megőrzendő tárgyakat elkülönítjük, a bútorok és egyéb ingóságok elszállítását pedig előre egyeztetjük.' },
  { id: 'teljes-koru', title: 'Teljes körű takarítás és kiürítés', price: pricing.services['teljes-koru'].from, image: 'result-03', summary: 'Kiürítés és higiéniai rendbetétel egy kézben, egyeztetett sorrendben.', detail: 'Egy szervezésben végezzük a válogatást, az elszállítást és a speciális takarítást. Indokolt esetben a kapcsolódó kártevőirtásról is egyeztetünk.' },
] as const

export const extremeService = { id: 'extrem', title: 'Extrém takarítás' } as const
export const quoteInterests = [...services, extremeService] as const
export type QuoteInterest = typeof quoteInterests[number]['id']

export const money = (price: number) => formatFt(price) + '-tól'

export const steps = [
  ['Kapcsolatfelvétel', 'Meghallgatjuk, miben van szüksége segítségre.'],
  ['Ingyenes felmérés', 'Tisztázzuk a helyszínt és a munkálatok körét.'],
  ['Árajánlat és időpont', 'Egyeztetjük a költséget és a munkakezdést.'],
  ['Diszkrét munkavégzés', 'Jelöletlen járművel, saját felszereléssel érkezünk.'],
  ['Ellenőrzés és átadás', 'Áttekintjük az elvégzett munkát. Kérésre írásban is dokumentáljuk.'],
]

export const faqs = [
  ['Milyen gyorsan tudnak kijönni?', 'Sürgős esetben a kapacitásunktól függően akár azonnal is indulhatunk. A várható érkezést telefonon egyeztetjük.'],
  ['Éjszaka is dolgoznak?', 'Igen, telefonon és helyszíni munkára is a nap 24 órájában rendelkezésre állunk.'],
  ['Van éjszakai felár?', 'Éjszaka, hétvégén és ünnepnapokon is felár nélkül dolgozunk.'],
  ['Mennyibe kerül a takarítás?', 'Az induló árakat fent találja. A pontos összeg az érintett területtől, a szennyeződéstől és a szükséges munkálatoktól függ. A felmérés és az ajánlat ingyenes.'],
  ['Nekem is ott kell lennem?', 'Előzetes egyeztetéssel a kulcsátadástól az átadásig távolról is intézhető a munka.'],
  ['A bútorokat is elszállítják?', 'A hagyatékkiürítés részeként az előre egyeztetett bútorokat és ingóságokat elszállítjuk.'],
  ['Mi történik a személyes tárgyakkal?', 'A megőrzendő tárgyakat az Ön útmutatása szerint különválogatjuk.'],
  ['Mennyi ideig tart a munka?', 'A várható időtartamot a méret és a szükséges munkafolyamatok alapján mondjuk meg a felmérés után.'],
  ['Mikor kezdhető meg a takarítás?', 'Miután a helyszín hozzáférhető és az esetleges hatósági intézkedések lezárultak, egyeztethetjük a munkakezdést.'],
  ['Mikor használható újra az ingatlan?', 'Ez az alkalmazott eljárástól függ. Az átadáskor egyeztetjük a biztonságos visszatérés feltételeit.'],
  ['Milyen területen dolgoznak?', 'Budapesten és 100 km-es körzetében. A pontos települést az első beszélgetéskor egyeztetjük.'],
]
