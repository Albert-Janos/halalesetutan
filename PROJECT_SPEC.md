# Projektterjedelem

A webhely a jóváhagyott A+C alapra épül. A főoldal és az alábbi hat aloldal alkotja a véglegesített terjedelmet.

| Oldal | Útvonal |
|---|---|
| Főoldal | `/` |
| Árak és online árkalkulátor | `/arak/` |
| Haláleset utáni speciális takarítás | `/specialis-takaritas/` |
| Extrém takarítás | `/extrem-takaritas/` |
| Hagyatékkiürítés | `/hagyatekkiurites/` |
| Rólunk | `/rolunk/` |
| Kapcsolat és ajánlatkérés | `/kapcsolat/` |

Az extrém takarításhoz tételes becslés készíthető a megadható mennyiségekből. A fertőtlenítés és a szagtalanítás az extrém takarítás oldalon saját egységárakkal szerepel, a kalkulátorban közös kezelési útvonalon választható. A korábbi `/fertotlenites/` cím 301-es átirányítással vezet az új oldalra. A teljes körű kiürítés és takarítás a hagyatékkiürítési oldalon kap helyet. A gyakori kérdések a főoldalon és a releváns szolgáltatási oldalon találhatók.

A korábbi 26 oldalas oldaltérképet ez a lista váltja fel. A tudástár fejlesztése kikerült a projekttervből. Az előnézet online ajánlatküldését a jóváhagyott tájékoztató és a külső szolgáltatások konfigurációja után lehet külön ellenőrizni.

## Élesítésre előkészített beállítások

A végleges domain `https://halaleset-utan.hu`; a Cloudflare Pages projekt neve `halalesetutan`. A fejlesztési ág `work`, a tervezett production ág `main`. A hét kereskedelmi útvonal a `src/routes.ts` listájában szerepel, a régi fertőtlenítési URL az extrém takarítás oldalára irányít. Az adatkezelési, mérési és integrációs beállításokat a [hiányzó adatok listája](MISSING_INFORMATION.md) és az [élesítési ellenőrzőlista](LAUNCH_CHECKLIST.md) követi.
