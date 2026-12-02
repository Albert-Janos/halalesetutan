# Haláleset Után

Magyar nyelvű főoldal Astro és TypeScript alapokon. A második fázis előnézete tartalmazza a működő árbecslést és az ajánlatkérési felületeket.

## Indítás

A tesztelt Node-verziót a `.node-version` rögzíti.

```bash
npm ci
ASTRO_TELEMETRY_DISABLED=1 npm run dev -- --host 127.0.0.1 --port 3000 --strictPort
```

Helyben nyissa meg a `http://127.0.0.1:3000/` címet. A statikus buildhez futtassa az `ASTRO_TELEMETRY_DISABLED=1 npm run build` parancsot. A kimenet a `dist/` mappába kerül.

A főoldal üzleti adatai a `src/site.ts` fájlban, a design tokenek a `src/styles/site.css` fájlban találhatók. Lásd még [Designrendszer](DESIGN_SYSTEM.md), [Tartalmi térkép](CONTENT_MAP.md), [Képigény](IMAGE_MANIFEST.md), [Ellenőrzések](TEST_REPORT.md) és [Hiányzó adatok](MISSING_INFORMATION.md).

Az árkalkuláció kulcsok nélkül kipróbálható. A beküldéshez szükséges változók és a helyi API indítása a [futtatási útmutatóban](DEPLOYMENT.md) találhatók. A funkcionális tesztek a `npm test` paranccsal futnak.

## Ellenőrzés és élesítés

A hét kereskedelmi oldal ellenőrzéseit a [tesztjelentés](TEST_REPORT.md) tartalmazza. A Cloudflare Pages, Resend, Turnstile és D1 beállításait a [futtatási útmutató](DEPLOYMENT.md), a jóváhagyásköteles lépések sorrendjét az [élesítési ellenőrzőlista](LAUNCH_CHECKLIST.md) írja le. Az alapértelmezett build indexelése tiltott.
