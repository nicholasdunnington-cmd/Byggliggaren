# Byggliggaren

LOVABLE PROMPT (FINAL – DESIGN + MVP)

🎯 Produktmål

Bygg en mobil-first webapp för byggarbetsplats-närvaro (personalliggare). Produkten ska vara extremt enkel, snabb och seriös nog för byggbranschen.



🧭 DESIGNDIREKTIV (VIKTIGT)

Känsla och stil:

Enkel (ingen överdesign)

Seriös (enterprise men inte “startup flashy”)

Bygg/industri (robust, tydlig, funktionell)

Ingen lekfull UI, inga animationer som stör

Fokus på tydlighet, kontrast och snabbhet



Visuell stil:

Färger:

vit / ljusgrå bakgrund

mörk text

en enda accentfärg (t.ex. blå eller mörkgrön)

Typsnitt:

standard sans-serif (Inter / system font)

UI:

raka kort

tydliga linjer

inga onödiga gradients

Ikoner:

enkla, funktionella (outline)



UX-principer:

“Färre klick än papper”

Max 2 steg till check-in

Inga onödiga menyer

Ingen onboarding-friktion

Allt ska kännas direkt begripligt för en byggarbetare



🏗️ 1. Projekt (kärnan)

Skapa projekt med:

Projektnamn

Adress

Byggherre

Huvudentreprenör

Organisationsnummer

Startdatum

Slutdatum

Skatteverket ID (SKV ID)

Auto-genererad QR-kod



Projektvy (ska vara “ren dashboard”)

Visa:

Projektnamn (stort)

Adress

Datum

SKV ID

QR-kod (stor och centrerad)

Knapp:

“Skriv ut QR-skylt”



🖨️ QR-utskrift (A4, seriös layout)

Utskrift ska vara:

svart/vit eller mycket enkel färg

stor QR-kod i mitten

text:

PROJEKTNAMN

ADRESS

“Skanna för in-/utcheckning”

Ingen branding, inget fluff.



🏢 2. Företag (UE struktur)

Två typer:

Huvudentreprenör

äger projektet

Underentreprenör

Fält:

Företagsnamn

Organisationsnummer

Kontaktperson

Telefonnummer

Listvy ska vara enkel:

bara namn + org nr



👷 3. Anställda

Fält:

Namn

Personnummer

Telefonnummer

Roll

Företag

UI ska vara:

enkel tabell

“Lägg till”-knapp



📱 4. Check-in (HUVUDFUNKTION)

Flöde:

skanna QR

direkt skärm med:

🟢 CHECKA IN (stor knapp)

🔴 CHECKA UT (stor knapp)

Ingen annan distraktion.

Efter handling:

“Registrerat ✓”

klart



👁️ 5. Live vy (på plats)

Titel: “På plats”

Lista:

Namn

Företag

Roll

IN-tid

Design:

enkel lista

tydlig spacing

ingen grafik



📜 6. Historik

enkel tabell

datum, namn, företag, in/ut

Filter:

datum



📤 7. Export

CSV

PDF

Måste vara “clean report style”:

svart text

tabellformat

ingen design



🔍 8. Inspection mode (READ ONLY)

Knapp i projekt:

👉 “Inspection mode”

Visar:

projektinfo

live närvaro

historik

Regler:

inga edit-knappar

inga actions

endast visning + export



⚙️ 9. Offline-first

check-ins sparas lokalt

sync när nät finns

ingen dataförlust



🧠 10. Datamodell

(samma som tidigare – men håll ren och stabil)

Project, Company, Employee, CheckIn



📱 11. Navigation (minimal)

Projekt

Företag

Anställda

Live



🚫 12. Exkludera

inga animationer

inga dashboards

inga AI features

inga komplexa inställningar

inga “startup UI patterns”



🧭 13. Designprincip

“Det ska kännas som ett verktyg, inte en app.”



🔥 Slutmål

En byggarbetare ska:

förstå appen direkt utan instruktion

checka in på under 5 sekunder

aldrig behöva tänka “hur gör jag?”

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://byggliggaren.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ca279a98-57d0-4a6f-8a70-6bae21c10c38).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
