# Élesítés előtt szükséges adatok

- Végleges fotók a [képmanifest](IMAGE_MANIFEST.md) szerint. Az átadáshoz töltsd fel a `kepek-halaleset` mappát ZIP-ben vagy a képeket egyenként. A jelenlegi logó használható.
- Szolgáltató és adatkezelő teljes hivatalos neve, jogi formája, székhelye vagy címe, adószáma, nyilvántartási száma, nyilvántartó hatósága és hivatalos elérhetőségei.
- A felhasznált adatok célja, jogalapja, megőrzési ideje, az adatfeldolgozók adatai, az érintetti jogok és az ügyintézés elérhetősége. Jóváhagyott impresszum, adatkezelési és cookie-tájékoztató, valamint döntés a szolgáltatási feltételek szükségességéről.
- Domainregisztrátori és Cloudflare kezelői hozzáférés, meglévő DNS-rekordok, a Cloudflare tényleges névszerverei, a preview host és jóváhagyás a `main` ág létrehozásához.
- Külön preview és production Turnstile widget, D1-kötés és migráció, HMAC-kulcs, közzétett adatkezelési tájékoztató URL-je és verziója.
- Resend tényleges DNS-rekordjai, hitelesített feladói domain és szerveroldali API-kulcs, jóváhagyott tesztcímzett és DMARC jelentéscím.
- GA4 mérési azonosító, Google Ads azonosító és konverziós címke, jóváhagyott hozzájárulási szöveg és kategóriák.
- Külön jóváhagyás a DNS-módosításhoz, production deployhoz, indexeléshez és éles e-mail-küldéshez.
