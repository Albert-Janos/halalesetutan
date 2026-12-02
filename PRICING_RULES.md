# Árak és kalkulátor

A verziózott árak, százalékos területi szorzók, kiszállási díjak, csomagtartalmak és felárak a `src/pricing.config.ts` fájlban vannak. Változtatáskor növelni kell az árverziót. A szolgáltatáskártyák induló árai ugyanebből a forrásból érkeznek.

Az egyszerű haláleset utáni és fertőtlenítő takarításnál a munkadíj az induló ár és a területi szorzó szorzata, egész forintra felfelé kerekítve. Az alsó becslés a munkadíj, az ismert kiszállás és az alkalmazható kiegészítők összege. A felső becslés az alsó 125%-a, a következő egész ezer forintra felfelé kerekítve. Éjszakára, hétvégére és ünnepnapra a felár 0 Ft.

Egyedi ajánlat jelenik meg összetett munkánál, kiürítésnél, bútorelszállításnál, önálló szagtalanításnál, 100 m² felett, továbbá ismeretlen szolgáltatásnál, területnél, kiszállási zónánál vagy szennyezettségnél. Ha az alapszolgáltatás ismert, látható a hozzá tartozó induló ár. Az önálló szagtalanításnál nincs területi szorzó.

Az ismételt kiegészítő egyszer szerepel. Az önálló szagtalanításhoz kiválasztott szagtalanítás, valamint a kiürítési és teljes körű csomaghoz választott kiürítés és bútorelszállítás az adott csomag részeként szerepel. A teljes körű csomag szagtalanítási tartalmát felméréskor kell pontosítani.

A böngésző és a szerver közös számítási modult használ. A szerver az ajánlatkéréshez kizárólag a kiválasztott opciókat fogadja el, és az eredményt újraszámolja. A becslés személyes adatok nélkül elérhető és tájékoztató jellegű.
