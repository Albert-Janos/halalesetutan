# Tesztjelentés

| Ellenőrzés | Eredmény |
|---|---|
| Node 24.22.3 és npm 11.19.1, telepítés zárolt függőségekből | Átment |
| Astro statikus build és fejlesztői indítás | Átment, a főoldal HTTP 200 választ ad |
| Chromium nézetszélességek | 320, 360, 375, 390, 430, 768, 1024, 1280, 1440 és 1920 px, vízszintes túlcsordulás nélkül |
| Belső hivatkozások, telefonos CTA-k, képek, fontok és böngészőhibák | Átment |
| Mobilmenü, szolgáltatásmenü és Escape billentyűs fókusz | Átment |
| Kalkulátor-előnézet | Mind a hat induló ár és az egyedi ajánlat állapota átment |
| GYIK és ajánlatkérő előnézet | 11 nyitható kérdés, inaktív küldés |
| Indexelési beállítás | Meta robots és robots.txt ellenőrizve |
| Axe WCAG 2.0 és 2.1 A/AA automatikus vizsgálat | 390 és 1440 px, 0 jelzett sértés |
| Teljes oldalas képernyőképek | Desktop 1440 px és mobil 390 px |

A 320 px-es képhelytúlcsordulást és a technológiai felsorolás hibás HTML-szerkezetét javítás után újrateszteltük. Az automatikus akadálymentességi futás a géppel ellenőrizhető szabályokat fedi le.

A teljes kalkuláció, ajánlatküldés, spamvédelem, éles analitika és aloldalak ellenőrzése a kapcsolódó későbbi fázisokban esedékes.

## Második fázis

| Ellenőrzés | Eredmény |
|---|---|
| `npm test` | 10 teszt átment, köztük 20 160 árazási kombináció, kerekítés, átfedő kiegészítők és egyedi esetek |
| Szerveroldali API | Klienssel egyező eredmény, megadott végösszeg figyelmen kívül hagyása, hibás eredet, mező és méret elutasítása |
| Ajánlatkérés | Vállalati sablon, opcionális ügyféllevél, telefonszám-normalizálás, HTML-escape, címzettek és tárgy |
| Spamvédelem | Honeypot, Turnstile host és action, kérésszámkorlát, párhuzamos ismétlés és bizonytalan küldés kezelése |
| Chromium | 320, 390, 768, 1024, 1440 és 1920 px; személyes adatok nélküli becslés, visszalépés, mindkét beküldési út |
| Hibajelzés | Valódi helyi 503 hiányzó konfigurációnál, tesztválasszal ellenőrzött 201 és visszaigazolási hiba |
| Build és TypeScript | Astro statikus build és típusellenőrzés átment |
| Cloudflare Pages Functions | Wrangler-fordítás és helyi `/api/estimate` HTTP-próba átment |

A külső szolgáltatói válaszokat a tesztek injektálják, valódi e-mail nem ment ki. Élő Resend-kézbesítés és érvényes Turnstile widgettel végzett ellenőrzés a hozzáférések után végezhető el.

## Harmadik fázis · hat aloldal

| Ellenőrzés | Eredmény |
|---|---|
| Oldaltérkép és statikus build | 7 HTML-oldal, a főoldallal együtt |
| Reszponzív tördelés | 320, 390, 768 és 1440 px, mind a hét oldalon vízszintes túlcsordulás nélkül |
| Képi ellenőrzés | Mind a hat aloldal teljes oldalas felvétele átnézve 1440 és 390 px-en, 12 PNG |
| Akadálymentesség | Axe automatikus WCAG 2.0 és 2.1 A/AA vizsgálat, mind a hat aloldal desktopon és mobilon, 0 jelzett sértés |
| Metaadatok és navigáció | Egyedi title, H1 és leírás; 34 belső útvonal és szakaszhivatkozás ellenőrizve |
| Kalkulátor | Mind a hat szolgáltatási választás előtöltése ellenőrizve a megfelelő aloldalról |
| Ajánlatkérés | Forrás- és beküldési útvonal ellenőrizve a két űrlapnál; a szerver ismeretlen vagy külső útvonalat elutasít |
| Regresszió | 11 automatizált teszt, Astro build és TypeScript-ellenőrzés |

A fejlesztői végpont hiányzó szolgáltatói konfigurációnál 503 választ ad. A teszt nem küld e-mailt.

## Szolgáltatási oldal cseréje

- A statikus build hét érdemi oldalt tartalmaz. Az Astro fejlesztői szerver és a helyi Cloudflare Pages futtató is 301-es átirányítást ad a régi címről.
- Mind a hét oldalt ellenőriztem Chromiumban 320, 390, 768 és 1440 px-en. Az új oldal desktop- és mobilfelvétele átnézve, az Axe A/AA vizsgálat nulla sértést jelzett.
- 35 belső útvonal és szakaszhivatkozás, a főoldali kártyák két célhivatkozása, valamint a mobilmenü ellenőrizve.
- A hat meglévő kalkulátoropció előtöltése és kapcsolt ajánlatkérője működik. Az extrém takarítási ajánlatkérés szolgáltatásneve és forrásútvonala a szerver tesztjében szerepel.
- A 12 automatizált teszt, a statikus build és a TypeScript-ellenőrzés átment. A teszt nem küld e-mailt.

## Élesítés-előkészítés

| Ellenőrzés | Eredmény |
|---|---|
| Zárolt telepítés, Node és Astro | Node 24.22.3 és npm 11.19.1. A statikus build hét kereskedelmi oldalból, külön 404-ből és sitemapból áll. |
| TypeScript és Astro diagnosztika | 33 fájl, 0 hiba, 0 figyelmeztetés |
| `npm test` | 12 sikeres, 0 sikertelen, 0 kihagyott. Ebben szerepel 20 160 árazási kombináció, az API és a kliens egyezése, a forrás, a spamvédelem és a hibatűrés. |
| Böngésző | Chromium, hét oldal 320, 360, 390, 430, 768, 1024, 1440 és 1920 px-en. Az 56 kombinációban nem volt vízszintes túlcsordulás, törött kép vagy konzolhiba. |
| Navigáció és kalkulátor | 24 egyedi útvonal vagy horgony, telefonos CTA, mobilmenü és Escape, GYIK, előválasztás, személyes adat nélküli becslés és extrém ajánlatkérő érdeklődés |
| Helyi Cloudflare Pages | A Wrangler lefordította a Functions kódot. A főoldal 200, a régi útvonal queryt megőrző 301, az ismeretlen útvonal 404. Ellenőrizve a statikus fejlécek, az árbecslés egyezése, az origin- és méretkorlát. |
| Metaadatok | Hét egyedi cím, leírás és canonical, Open Graph, érvényes JSON-LD szintaxis és hét URL a sitemapban. |
| Indexelés | Alapbuild és `work` zászlóval is védett. A helyi szimulált `main` buildben a zászló engedélyezi a hét oldal indexelését, a 404 továbbra is noindex. |
| Képernyőképek | 7 teljes desktop kép 1440 px-en és 7 teljes mobilkép 390 px-en, a jelenlegi illusztrációkkal. |
| Titkok és adatkezelés | Az `.env` és a `.dev.vars` kizárt. A követett változólista üres értékeket tartalmaz. Az elérhető Git-előzményben a keresett Resend-, GitHub- és privátkulcs-mintákra nem volt találat. |

A Resend és a Turnstile automatizált tesztjei injektált HTTP-válaszokat, a tárolási tesztek helyi SQLite-ot használnak. Éles kézbesítés, valódi Turnstile widget, csatlakoztatott felhős D1, Cloudflare HTTPS, apex/www domain és analitikai célfiók további ellenőrzést igényel. A küldőgomb a helyi konfigurációban inaktív maradt.

### Mobil Lighthouse

Helyi statikus build, Chromium, alapértelmezett mobil szimuláció. Az LCP és a CLS laborérték. Az INP-hez valós interakciós adatok vagy külön mérési forgatókönyv szükséges. A SEO-pontszámot a szándékos indexelési tiltás is befolyásolja. A végleges képek beillesztése után a mérést meg kell ismételni.

| Oldal | Performance | Accessibility | Best Practices | SEO | LCP | CLS |
|---|---:|---:|---:|---:|---:|---:|
| / | 96 | 100 | 100 | 69 | 2,79 s | 0,000 |
| /arak/ | 100 | 100 | 100 | 69 | 0,76 s | 0,000 |
| /specialis-takaritas/ | 95 | 100 | 100 | 69 | 3,00 s | 0,000 |
| /extrem-takaritas/ | 96 | 100 | 100 | 69 | 2,71 s | 0,000 |
| /hagyatekkiurites/ | 96 | 100 | 100 | 69 | 2,86 s | 0,000 |
| /rolunk/ | 99 | 100 | 100 | 69 | 2,26 s | 0,000 |
| /kapcsolat/ | 100 | 98 | 100 | 69 | 0,76 s | 0,000 |

## Ellenőrzés a képek beillesztése után

Az Astro build, a TypeScript-ellenőrzés és mind a 12 teszt sikeres. A Chromium 56 oldal- és képernyőméret-kombinációban nem jelzett törött képet, konzolhibát vagy vízszintes túlcsordulást. A főoldal kilenc képénél ellenőriztem, hogy 390 px és 1× képpontsűrűség mellett a kisebb, 1440 px és 2× képpontsűrűség mellett a nagyobb WebP töltődik be. Frissült a 14 képernyőképet tartalmazó ZIP.

Mobil Lighthouse laboreredmények a helyi statikus buildről. Az indexelési tiltás aktív. A 2,5 másodperces LCP-célt négy oldal érte el.

| Oldal | Performance | Accessibility | Best Practices | SEO | LCP | CLS |
|---|---:|---:|---:|---:|---:|---:|
| / | 94 | 100 | 100 | 69 | 3,09 s | 0,000 |
| /arak/ | 100 | 100 | 100 | 69 | 0,76 s | 0,000 |
| /specialis-takaritas/ | 98 | 100 | 100 | 69 | 2,34 s | 0,000 |
| /extrem-takaritas/ | 96 | 100 | 100 | 69 | 2,71 s | 0,000 |
| /hagyatekkiurites/ | 96 | 100 | 100 | 69 | 2,86 s | 0,000 |
| /rolunk/ | 99 | 100 | 100 | 69 | 2,19 s | 0,000 |
| /kapcsolat/ | 100 | 98 | 100 | 69 | 0,76 s | 0,000 |

## Tételes egységáras kalkulátor

- A teljes Node tesztcsomag 21 tesztje átment. Tartalmazza a Budapest, Pest és regionális kiszállást, a liftfeltételt, a testnedves felületet, a textilzsákot, az ózon és ULV határértékeit, valamint a 229 870 és 344 170 Ft-os kombinációt. Ellenőrzi a kliens és az API számszaki egyezését, az árverzió-váltást, a szerveroldali árszámítást és a visszaélésszűrést is.
- Az Astro build és a TypeScript/Astro diagnosztika sikeres. A hét kereskedelmi oldal megmaradt.
- A helyi Chromium mind a hat kalkulátorútvonalat bejárta. Ellenőrizve az előválasztás, az üres lépések átugrása, a tizedesvessző, a kiegészítők ki- és bekapcsolása, a szennyezett tárgyak miatti átvezetés, az emelet, az eredmény és a visszahívó ablak bezárása. A szimulált régi ár után a felület ismét jóváhagyást kért és megőrizte az űrlap adatait.
- Mind a hét oldalt 320, 390, 768 és 1440 px-en ellenőriztem. A nyilvános árlista mindhárom táblázata elfért vízszintes görgetés nélkül. A hét oldal meta robots beállítása és az elavult árkommunikáció eltávolítása ellenőrizve.
- A helyi Wrangler Pages Functions árbecslése a böngészővel egyezett, a `/arak/` válasz fejléce `noindex, nofollow`. Az érdeklődési folyamatok böngészős tesztjében a szolgáltatói válaszok szimuláltak. A külön Node-tesztek Resend és Turnstile próbaválaszokat, valamint helyi SQLite-ot használnak. Éles Resend-kézbesítés és Google Ads/GA4 konverzió külön hozzáférést igényel.
