# Fejlesztői futtatás és integráció

A `npm run dev` helyben az oldalt és az API-t is kiszolgálja. A build utáni Astro `npm run preview` a statikus kimenet átnézésére szolgál. A helyi adatbázis memóriában fut. A Node-verziót a `.node-version` rögzíti. A `npm test` helyi SQLite-on és injektált HTTP-tesztválaszokkal fut.

## Cloudflare Pages előkészítés

A buildparancs `npm run build`, a statikus kimenet `dist/`. A projekt gyökerében lévő `functions/api/` könyvtár adja a Pages Functions végpontjait. A preview környezetben `QUOTE_DB` néven kell kötni egy D1-adatbázist, majd külön az adott adatbázisra alkalmazni a `migrations/0001_quote_gate.sql` migrációt. A függvények a platform `CF-Connecting-IP` fejlécét használják.

| Változó | Hol | Érték |
|---|---|---|
| `PUBLIC_TURNSTILE_SITE_KEY` | Build | A preview hostra engedélyezett Turnstile widget nyilvános kulcsa |
| `PUBLIC_PRIVACY_URL` | Build | A jóváhagyott adatkezelési tájékoztató teljes HTTPS-címe |
| `TURNSTILE_SECRET_KEY` | Szerver, titkos | A widget ellenőrző kulcsa |
| `TURNSTILE_HOSTNAME` | Szerver | A preview pontos hostneve, séma és útvonal nélkül |
| `RESEND_API_KEY` | Szerver, titkos | Küldésre jogosult Resend-kulcs |
| `QUOTE_FROM_EMAIL` | Szerver | A Resendben hitelesített saját domainhez tartozó feladói cím |
| `QUOTE_HMAC_SECRET` | Szerver, titkos | Legalább 32 karakteres véletlen kulcs a visszaélésszűrő azonosítókhoz |
| `QUOTE_PRIVACY_VERSION` | Szerver | A közzétett tájékoztató verziója |
| `QUOTE_DB` | Szerver, kötés | D1-adatbázis az ajánlatkérések védelméhez |

Helyben az értékek a `.env.example` alapján gitből kizárt `.env` fájlban adhatók meg. A szerver a `challenges.cloudflare.com` és `api.resend.com` HTTPS-végpontjait használja. A kliens a Turnstile szkriptet csak explicit beküldésnél tölti be. A küldő és a címzett eltérő szerepet töltenek be, az üzleti címzettet a `src/site.ts` rögzíti.

## Beküldés és adatkezelés

Az API csak azonos forrású JSON POST-kérést fogad, méretkorláttal, validációval, honeypottal és Turnstile-ellenőrzéssel. A D1 táblában csak HMAC-azonosító, lejárat és számláló van. A szerver IP-nként öt kísérletet enged tíz perc alatt. A már elfogadott azonos tartalmú beküldést 15 percig blokkolja. Bizonytalan szolgáltatói válasznál 24 órára foglalja a kulcsot az esetleges duplikáció elkerülésére. A lejárt sorokat következő forgalomnál eltávolítja.

A webes visszajelzés a Resend által elfogadott üzleti küldést igazolja. A kézbesítés és az opcionális visszaigazoló e-mail elküldése külön esemény. Visszaigazolási hibánál a weboldal jelzi a részleges eredményt és elérhetővé teszi a telefonszámot.

Ellátandó integrációs ellenőrzés a jóváhagyott preview widgettel, adatkezelési tájékoztatóval, D1-kötéssel és szabályosan hitelesített tesztfeladóval. A tesztcsomag nem lép kapcsolatba a külső szolgáltatókkal. A főoldal indexelésre tiltott.

## Pages környezetek és szolgáltatói beállítások

Projekt: `halalesetutan`. Repository: `Albert-Janos/halalesetutan`. Gyökér: a repository gyökere. Build: `npm run build`. Kimenet: `dist`. Node: a `.node-version` értéke, a Pages buildbeállításaiban szükség esetén egyező `NODE_VERSION` értékkel. Production ág: `main`. Preview ág: `work`. A `functions/` mappa a repository gyökerében marad. Ellenőrizze a buildnaplóban, hogy a Pages Functions is elkészült.

- **Turnstile:** a Cloudflare **Turnstile → Add widget** alatt vegyen fel külön widgetet preview-ra és productionre. A preview widgethez a tényleges teszthostot, a production widgethez `halaleset-utan.hu`-t engedélyezze. A `TURNSTILE_HOSTNAME` pontosan a tesztelt host legyen. Az API a hostot és a `quote` actiont is ellenőrzi.
- **D1:** a **Storage & databases → D1 → Create database** alatt hozzon létre külön adatbázist környezetenként. Az adott adatbázis **Console** felületén futtassa a `migrations/0001_quote_gate.sql` tartalmát, majd a Pages **Settings → Bindings** alatt kapcsolja `QUOTE_DB` néven. Ellenőrizze az eredményt az adatbázis Console felületén. A technikai rekordok lejárati idejét a szerver érvényesíti, a lejárt rekordok forgalom hatására törlődnek.
- **Resend:** a **Domains → Add Domain** alatt vegye fel a tényleges feladói domaint. A Cloudflare DNS-be a Resend által megadott DKIM és SPF rekordokat másolja. Azonos néven csak egy SPF-rekord legyen. Ellenőrizze az érintett domain vagy aldomain meglévő szabályait. A DMARC a tényleges e-mail-szolgáltatók összeírása után indulhat megfigyelő módban, a jóváhagyott jelentéscím és szigorítás később állítható be. DNS-változás után várja meg a Resend **Verified** állapotát. A javasolt production feladó `ajanlat@halaleset-utan.hu`, az üzleti címzett `halalesetutansegitunk@gmail.com`. A feladóhoz tartozó küldési kulcs Pages runtime titok.
- **Adatkezelés:** csak a közzétett szabályzat ellenőrzése után adja meg a `PUBLIC_PRIVACY_URL` buildváltozót és a `QUOTE_PRIVACY_VERSION` runtime értéket. A preview teszteléshez használjon külön, előre jóváhagyott címzettet és konfigurációt. A repó üzleti címzettje rögzített, ezért a preview valódi ajánlatküldését csak erre az esetre jóváhagyott címzettel vagy külön tesztadapterrel próbálja ki.
- **Mérés:** a `PUBLIC_GA4_ID`, `PUBLIC_GOOGLE_ADS_ID` és `PUBLIC_GOOGLE_ADS_QUOTE_LABEL` opcionális nyilvános buildérték. A mérés alapértelmezésben kikapcsolt. A Google-tag csak hozzájárulás után töltődik be. A sikeres ajánlatkérés eseménye kizárólag érvényes szerveroldali HTTP 201 után fut. A Google Ads-ben egyetlen elsődleges ajánlatkérés-konverziót használjon. Ugyanazt a GA4 eseményt ne importálja második elsődleges konverzióként. A GA4 automatikus űrlapmérését és egyéb felesleges enhanced measurement funkcióit kapcsolja ki.
- **Indexelés:** az `ALLOW_PRODUCTION_INDEXING` opcionális buildváltozó. A `1` érték kizárólag a Cloudflare Pages `main` buildjében érvényesül. Csak külön jóváhagyás után adja meg. A hét canonical URL már szerepel a sitemapban. Az indexelésig a HTML, a statikus HTTP-fejlécek és a robots.txt is védi a preview-t.
- **Origin:** a két API a kérés teljes saját originjét hasonlítja össze az Origin fejléccel. Az apex domain és a külön preview host ezért egymástól függetlenül, azonos originen használja a saját API-ját.

A bekötési sorrendet, a www-átirányítást és a visszaállítást lásd az [élesítési ellenőrzőlistában](LAUNCH_CHECKLIST.md).

Az impresszum, a cookie-tájékoztató és a szolgáltatási feltételek linkjei a `PUBLIC_IMPRINT_URL`, `PUBLIC_COOKIE_URL` és `PUBLIC_TERMS_URL` buildváltozókkal adhatók hozzá. Csak közzétett HTTPS-címet állítson be.

## Tételes árkalkulátor és érdeklődéstípusok

A `/api/estimate` számpéldájához használható a `{"service":"hagyatek","amounts":{"normal":5},"zone":"budapest","floor":0,"lift":null}` JSON a tesztelt hosttal egyező Origin fejléccel. Az elvárt nettó 50 000 Ft, ÁFA 13 500 Ft, bruttó 63 500 Ft. A szolgáltatási igény és a visszahívás egyaránt a `/api/quote` végpontot és a meglévő Resend, Turnstile és D1 kötéseket használja. Az igénynél a szerver az árverziót és a jóváhagyott bruttó összeget is ellenőrzi. Az ügyfél-visszaigazolás a szolgáltatási igényhez jár.

Az Ads szolgáltatási konverzió meglévő változója `PUBLIC_GOOGLE_ADS_QUOTE_LABEL`. Külön visszahívási konverzióhoz a `PUBLIC_GOOGLE_ADS_CALLBACK_LABEL` állítható be. A két esemény kizárólag elfogadott szerverválasz után fut. Ugyanezeket ne importálja második elsődleges konverzióként a GA4-ből. Éles hozzáférés nélkül az automatizált tesztek a szolgáltatói válaszokat szimulálják.
