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
