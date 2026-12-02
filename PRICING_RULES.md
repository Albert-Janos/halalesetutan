# Egységárak és kalkulátor

A nettó árak, a kiszállási zónák, az emeleti felár, az ÁFA és az automatikus segédanyag-díj a [verziózott konfigurációból](src/pricing.config.ts) származnak. Árváltozáskor a verziót is növelni kell. Az ÁFA tervezési értéke 27%. Az üzemeltető adózási státuszával való egyezést ellenőrizni kell.

## Mennyiségek és díjak

- A köbméter és a ténylegesen kezelendő felület tizedes mennyiség is lehet. A magyar tizedesvessző elfogadott. Zsák és emelet csak egész szám. A jelenlegi beviteli korlát tételenként 10 000 egység, legfeljebb két tizedesjegy, és legfeljebb 100 emelet.
- A különböző szennyezettségű tárgyak és felületek külön munkatételek. Minden mennyiség csak a hozzá tartozó kategóriában szerepelhet. A zsákban megadott textíliát a térfogatba nem szabad beleszámítani. A zsák literben megadott mérete még nincs véglegesítve.
- Ózonnál megkezdett 30 m² és ULV-nél megkezdett 50 m² adja a számlázott egységek számát. Mindkét kezelésnél a kezelendő helyiségek összesített alapterületét kell megadni. A kezelések alkalmazhatósága helyszínfüggő.
- A kiszállás egyszer kerül a becslésbe. Budapesten ingyenes. Pest vármegye és a vármegyén kívüli, Budapesttől legfeljebb 100 km-re eső helyszín külön kategória. Távolabbi címnél visszahívás vagy telefonos egyeztetés érhető el.
- Emeleti felár csak elszállítással járó munkánál, használható lift hiányában és az emelet számával arányosan kerül a becslésbe. Munkánként egyszer számít.
- A testnedves felület kezelésénél a szokásos segédanyagkezelés az egységár része. A konfiguráció `materialHandlingNet` mezőjével később külön, egyszeri automatikus díj állítható be. Ez független az ügyfél elszállítandó textíliáitól. Az anyagkezelést a tényleges besorolás és a vonatkozó követelmények szerint kell egyeztetni.
- A nettó tételeket egész forintra kerekítjük és összeadjuk. Az ÁFA a teljes nettó összegből, egész forintra kerekítve készül. A bruttó becslés a nettó összeg és az ÁFA összege. Nincs minimum munkadíj vagy éjszakai felár.

## Kérdéssorok

| Szolgáltatás | Elsődleges mennyiségek | Kiegészítők |
|---|---|---|
| Haláleset utáni takarítás | Általánosan szennyezett és testnedves felületek | Választható szennyezett tárgyak és textíliák, ózon, ULV |
| Haláleset utáni kiürítés | Normál, szennyezett és testnedves tárgyak, szennyezett textíliák | Felületkezelések, ózon, ULV |
| Normál lakás- és hagyatékkiürítés | Nem szennyezett tárgyak térfogata | Szennyezett tárgyaknál átvezetés a haláleset utáni kiürítésbe a normál térfogat megőrzésével |
| Extrém takarítás | Normál és szennyezett lomok, általánosan szennyezett és testnedves felületek | Ózon, ULV |
| Fertőtlenítés és szagtalanítás | Választott felületkezelés, ózon vagy ULV | Több kezelés kombinálható |

Egyszerre több szolgáltatás választható. A közös tételek egy mennyiségi mezőt kapnak, és egyszer kerülnek az összegbe. Az elsődleges munkatétel minden kiválasztott szolgáltatásnál elsőbbséget élvez a kiegészítővel szemben. A korábbi teljes körű hivatkozás előválasztja a haláleset utáni takarítást és kiürítést. Az egyesített tételek után kiszállási területet kérünk. Emeletet és liftet csak elszállítandó mennyiségnél. A főoldali kártyák és a szolgáltatási oldalak a releváns útvonalat előválasztják. A teljes egységárlista az Árak oldalon jelenik meg három táblázatban. A Rólunk és Kapcsolat általános tájékoztatást ad, külön egységárlista nélkül.

## Beküldés

A kalkuláció személyes adat nélkül működik. A szolgáltatási igény teljes becslést, nevet, telefont, e-mailt, települést és adatkezelési nyilatkozatot igényel. A visszahívás névvel, telefonnal és nyilatkozattal bármely lépésből kérhető. Az addig megadott érvényes tételek az értesítőbe kerülnek. A szerver a mennyiségekből számol, eltérő árverzió vagy bruttó összeg esetén új jóváhagyást kér. A kalkuláció nem foglal időpontot.
