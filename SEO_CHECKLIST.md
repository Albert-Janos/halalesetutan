# Technikai SEO

- A hét kereskedelmi oldal egyedi címet és leírást használ, magyar nyelvű és egy H1-et tartalmaz. A canonical URL-ek és Open Graph URL-ek a www nélküli `https://halaleset-utan.hu` domainre mutatnak.
- A megosztási képek abszolút URL-t használnak. A végleges fotók átadásáig meglévő WebP illusztrációk jelennek meg.
- A strukturált adatok a megadott márkanevet, szolgáltatási területet, telefonszámot és e-mailt használják. A főoldal WebSite és látható FAQ adatokat, a kereskedelmi aloldalak oldalsorrendet, a szolgáltatási oldalak Service adatot adnak. A hiányzó cím, cégadat és értékelés kimarad.
- A `sitemap.xml` hét canonical URL-t tartalmaz. A régi `/fertotlenites/`, a 404 és az API útvonalak kimaradnak.
- A preview és a jóváhagyás előtti production alapállapota `noindex, nofollow`, illetve `Disallow: /`. Az indexeléshez a Pages production buildjében szükséges a dokumentált kapcsoló. A tényleges éles URL-ek indexelése külön ellenőrzés.
- A 301 helyben, a belső útvonalak és horgonyok Chromiumban ellenőrizve. A Cloudflare-es 301 és az apex/www áttérés a domain hozzárendelése után tesztelendő.
# Oldalankénti SEO-célok

| Útvonal | Elsődleges keresési szándék | Tartalmi fókusz |
|---|---|---|
| `/` | Haláleset utáni takarítás Budapesten és környékén | Áttekintés, elérhetőség, szolgáltatások és szolgáltatási terület |
| `/arak/` | Speciális takarítás árai, kalkuláció | Induló árak összevetése és személyes adatok nélküli becslés |
| `/specialis-takaritas/` | Helyszíni takarítás haláleset után, későn felfedezett eset | Érintett felületek, munkasorrend, speciális felmérés |
| `/extrem-takaritas/` | Extrém takarítás, elhanyagolt vagy felhalmozással érintett lakás rendbetétele | Helyszíni felmérés, összetett munkasorrend és tételes becslés. Külön szakasz a fertőtlenítésnek és a szagtalanításnak. |
| `/hagyatekkiurites/` | Hagyatéktárgyak válogatása és elszállítása | Megőrzés, hozzáférés, önálló és takarítással összevont kiürítés |
| `/rolunk/` | Szolgáltató ellenőrzése, bizalom | Csapat, diszkrét kiszállás és átadás |
| `/kapcsolat/` | Elérhetőség és ajánlatkérés | Telefon, e-mail, visszahívás és kiszállási körzet |
