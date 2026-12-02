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
