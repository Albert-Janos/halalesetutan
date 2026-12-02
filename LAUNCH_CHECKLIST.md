# Élesítési ellenőrzőlista

## 1. Képanyag és jogi adatok

- A tulajdonos feltölti a `kepek-halaleset` mappát ZIP-ben vagy képenként. A fejlesztő a képmanifest szerint párosítja, optimalizálja és ellenőrzi a képeket.
- A tulajdonos megadja a [hiányzó adatokat](MISSING_INFORMATION.md), és jóváhagyja az impresszumot, az adatkezelési és cookie-tájékoztatót, illetve a szükséges szolgáltatási feltételeket. A fejlesztő közzéteszi a jóváhagyott szövegeket és ellenőrzi az URL-eket.

## 2. Cloudflare és DNS

1. A domain tulajdonosa a Cloudflare vezérlőpulton a **Websites → Add a domain** alatt hozzáadja a `halaleset-utan.hu` domaint, és a **Free** csomagot választja. Szükséges a Cloudflare-zóna és a domainregisztrátori fiók kezelési joga.
2. A **DNS → Records** alatt összeveti az importált rekordokat a meglévő DNS-zónával. Mentse a meglévő A, AAAA, CNAME, MX, TXT és egyéb használt rekordokat. E-mailes szolgáltatásnál a meglévő MX és hitelesítési rekordok maradjanak működőképesek.
3. A domainregisztrátornál csak külön jóváhagyás után cserélje le a névszervereket a Cloudflare **Overview** felületén ténylegesen megjelenő értékekre. Ha a régi zónában DNSSEC aktív, egyeztesse a DS-rekord cseréjét a regisztrátorral. Ellenőrizze az **Active** állapotot és a korábbi szolgáltatásokat.

## 3. GitHub és Pages előnézet

1. A GitHub-repository és a Cloudflare-fiók megfelelő jogosultságával nyissa meg a **Workers & Pages → Create → Pages → Import an existing Git repository** felületet, és válassza az `Albert-Janos/halalesetutan` repositoryt. A build beállításait a [DEPLOYMENT.md](DEPLOYMENT.md) tartalmazza.
2. A távoli repositoryban az ellenőrzéskor csak a `work` ág létezett a két tervezett ág közül. A `main` létrehozását és a `work` későbbi átvételét külön hagyja jóvá. Ha a Pages varázsló létező production ágat kér, az első előnézetet jóváhagyott tesztprojekten vagy Pages direct upload preview-val ellenőrizze. A `work` ágat ne jelölje ki production ágnak a végleges projekthez.
3. A kijelölt projektben **Settings → Builds & deployments → Branch control** alatt a production ág `main`, az engedélyezett preview ág `work`. Az első preview build és a **Deployments** napló alapján ellenőrizze a hét oldalt, az asseteket, a 301-et, az API-válaszokat, a 404-et és a `noindex` védelmet. A fejlesztő innen folytathatja a staging teszteket.

## 4. Szolgáltatói integrációk

- A tulajdonos létrehozza a külön preview és production Turnstile-konfigurációt, D1-adatbázist és Resend-küldési jogosultságot a [DEPLOYMENT.md](DEPLOYMENT.md) alapján. Cloudflare-ben a **Settings → Variables and Secrets** és a **Settings → Bindings** alatt külön konfigurálja a környezeteket.
- Az adatkezelési tájékoztató legyen jóváhagyott és HTTPS-en elérhető, mielőtt a beküldést engedélyezi. A fejlesztő jóváhagyott tesztcímzett, preview adatbázis és tesztwidget mellett ellenőrzi a tényleges integrációkat.
- GA4 és Google Ads azonosítók megadása után a fejlesztő teszteli a hozzájárulás elutasítását, visszavonását és a szerver által elfogadott ajánlatkérés egyszeri konverzióját. A kampányok indítása külön lépés.

## 5. Production, átirányítás, indexelés

1. Külön jóváhagyás után kerülhet a felülvizsgált `work` a `main` ágra, és indulhat az első production build. Először hagyja kikapcsolva az indexelési kapcsolót.
2. A Pages projekt **Custom domains → Set up a custom domain** részén rendelje hozzá a `halaleset-utan.hu` domaint. Ellenőrizze az **Active** állapotot, a HTTPS-tanúsítványt és az éles végpontok válaszát. A preview a Pages preview hoston marad.
3. A zóna **Rules → Redirect Rules** részén hozzon létre pontos `www.halaleset-utan.hu` hostfeltételt. Dinamikus cél `concat("https://halaleset-utan.hu", http.request.uri.path)`, státusz 301, **Preserve query string** bejelölve. A www hosthoz szükséges proxizott DNS-bejegyzést a tényleges Cloudflare-konfiguráció alapján állítsa be. Ellenőrizze, hogy egyetlen 301 elég például a `https://www.halaleset-utan.hu/arak/?teszt=1` címhez.
4. Indexelés külön jóváhagyása után csak a production buildkörnyezetben állítsa be az `ALLOW_PRODUCTION_INDEXING=1` változót és indítson új buildet. Ellenőrizze a HTML meta robots, a HTTP X-Robots-Tag és a robots.txt eredményét, valamint a hét URL-es sitemapot. A preview-n továbbra is maradjon a védelem.

## 6. Visszaállítás

A **Workers & Pages → halalesetutan → Deployments** listában válassza ki az előző, ellenőrzött production deploymentet, és használja a **Rollback** műveletet. Smoke teszttel ellenőrizze a főoldalt, az ároldalt, a 301-et, az ajánlatküldés állapotát és az indexelési kapcsolót. A DNS, a futásidejű titkok és a D1 módosításai külön állíthatók vissza. Vitás adatbázis-állapotnál előbb exportálja a jelenlegi adatokat.
