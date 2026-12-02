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
