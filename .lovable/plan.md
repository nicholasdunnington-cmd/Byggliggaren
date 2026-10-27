# Projektrapport för avvikande pass och spårbara rättelser

## Resultat
Under varje projekts **Arbetade timmar** visas en egen vy **Avvikande pass** för vald period. Den använder projektets befintliga stämplingar och rättelselogg.

## Rapport och granskning
- Visa saknad in-/utcheckning, upprepade stämplingar och pass över 16 timmar som granskningsfall, inte som bevis på fel. Ett pågående normalt pass skiljs från ett misstänkt oavslutat pass; midnatt i sig gör inte ett nattpass felaktigt.
- Visa person, datum, registrerade tider, avvikelse och rättelsehistorik. Behåll svensk tidszon och en kompakt överblick med öppningsbara detaljer.
- Ta bort den automatiska midnattskapningen: glömd hemgång får inte skapa påhittade arbetstimmar. Visa olösta avvikelser tydligt i rapporten och varna/blockera export av slutligt löneunderlag tills de granskats. Vanliga pass och verkningslösa dubbelstämplingar fortsätter räknas korrekt.

## Spårbara rättelser
- Behörig projektansvarig kan justera en felaktig stämpling eller komplettera en saknad stämpling. Anledning är obligatorisk; läsbehöriga kan inte ändra.
- Varje rättelse sparas tillsammans med ursprungliga värden, nya värden, vem som gjorde ändringen och när den gjordes. Tidigare rättelser kan inte skrivas över eller raderas från användargränssnittet.
- Ändringar syns först som sparade efter bekräftelse. Samtidiga ändringar kontrolleras så att en ansvarig inte omedvetet skriver över en annans rättelse.
- Inga historiska stämplingar ändras automatiskt. Ångring görs som ytterligare en spårbar rättelse.

## Skatteverkets krav
Utforma lösningen efter Skatteverkets krav på synliga ändringar, uppgift om vem som ändrat och när, bevarande och tillgång vid kontroll. Säkerställ att kontrollvyn och byggbranschens export visar original, ändringar och tillägg utan att långa historiker kapas. Detta är inte ett myndighetsgodkännande eller en juridisk garanti; hela kontrollflödet måste verifieras före en sådan efterlevnadsbedömning.

Källor:
- [Skatteverket: elektronisk personalliggare och ändringslogg](https://skatteverket.se/foretag/etjansterochblanketter/svarpavanligafragor/personalliggare/foretagpersonalliggarefaq/vadinnebarenelektroniskpersonalliggareochvilkakravskadenuppfylla.5.7da1d2e118be03f8e4f5c74.html)
- [Skatteverket: entreprenörens skyldigheter och kontroll](https://www.skatteverket.se/foretag/arbetsgivare/personalliggare/personalliggarebyggbranschen/entreprenorensskyldigheter.4.5a85666214dbad743ff8692.html)

## Tekniskt genomförande
- Återanvänd `check_ins`, `check_in_audits`, `add_check_in` och `edit_check_in`; granska och förstärk transaktionell loggning och serverstyrd projektbehörighet där det behövs.
- En gemensam passanalys används i tidsrapporter, schemats timjämförelse och Fortnox-underlag så att samma stämplingar ger samma bedömning.
- Paginerade läsningar med stabil ordning för rapport, historik och kontroll/export. Behåll projekt- och sajtisolering.
- Testa normala pass, nattpass, dubbla tryck, saknade stämplingar, långa pass, tidsomställning, rättelsehistorik och nekad ändring för läsbehöriga.
- Verifiera rättelse → återläsning → timrapport → kontroll/export inloggat med separat testdata, utan att ändra Oskars eller andra personers verkliga tider. Kontrollera även mobil och dator.

## Avgränsning
Detta arbete gäller projektrapporter och rättelser. Mobilens hantering av gårdagens öppna pass är en separat kvarvarande uppgift. Publicering sker endast på uttrycklig begäran.