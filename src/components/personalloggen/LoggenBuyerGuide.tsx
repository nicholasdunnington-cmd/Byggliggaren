import { MarketingCheck } from "@/components/MarketingCheck";
import qrAsset from "@/assets/restaurangboken-qr-personalingang-liggande.jpg.asset.json";
import barAsset from "@/assets/restaurangboken-stampling-bar-liggande.jpg.asset.json";

const INCLUDED_FEATURES = [
  ["Personalliggare", "varje in- och utstämpling registreras med datum och klockslag."],
  ["QR-incheckning", "personalen skannar verksamhetens QR-kod med mobilen eller stämplar på en iPad i lokalen."],
  ["Schemaläggning", "planera veckans pass; personalen ser sitt schema i mobilen."],
  ["Egenkontroll för livsmedel", "temperaturlogg och rutiner signeras i mobilen; avvikelser sparas med åtgärd och rapporten är klar vid inspektion."],
  ["Tiduppföljning", "arbetad tid per anställd jämförs direkt med schemat."],
  ["Automatisk OB-beräkning", "kvällar, nätter och helger räknas enligt Gröna riksavtalet som standard – eller efter era egna OB-tider."],
  ["Avvikelser mot schemat", "se direkt vem som stämplat tidigare, senare eller utan schema – innan timmarna godkänns."],
  ["Löneunderlag", "exportera ordinarie timmar, OB-timmar och personalmåltider per anställd – ni behåller er egen lönehantering."],
  ["Kontrolläge", "visa liggaren direkt på skärmen och exportera den vid en oanmäld kontroll."],
  ["Upp till tre verksamhetsställen", "varje ställe får egen personalliggare och QR-kod."],
  ["Obegränsat antal anställda", "samma pris oavsett hur många som jobbar."],
  ["22 språk", "incheckningen fungerar på personalens eget språk."],
  ["App och webb", "båda ingår i priset, ingen särskild hårdvara behövs."],
];

const FIT = ["Restauranger", "Caféer och konditorier", "Barer", "Pizzerior", "Nyöppnade verksamheter", "Ägare med flera ställen (upp till tre)"];

/** Köpguide, vad som ingår och anonymt kundexempel på Restaurangbokens startsida. */
export function LoggenBuyerGuide() {
  return (
    <>
      <section id="ingar" className="space-y-4">
        <h2 className="text-xl md:text-2xl font-semibold">Det här ingår för 849 kr/mån</h2>
        <p className="text-muted-foreground">Ett pris per abonnemang, exkl. moms. Första månaden gratis, ingen bindningstid och ingen uppstartsavgift.</p>
        <ul className="grid gap-x-6 gap-y-3 md:grid-cols-2">
          {INCLUDED_FEATURES.map(([title, text]) => (
            <li key={title} className="flex items-start gap-3 text-base">
              <MarketingCheck size="md" className="bg-primary text-primary-foreground" />
              <span><strong className="font-semibold">{title}</strong> – {text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <figure>
          <img src={qrAsset.url} alt="QR-skylt för personalens incheckning vid personalingången" loading="lazy" width={1200} height={675} className="w-full aspect-[16/9] object-cover rounded-xl border border-border" />
          <figcaption className="mt-2 text-sm text-muted-foreground">QR-skylten sitter vid personalingången – personalen stämplar in med mobilen.</figcaption>
        </figure>
        <figure>
          <img src={barAsset.url} alt="Personal stämplar in vid baren innan passet" loading="lazy" width={1200} height={675} className="w-full aspect-[16/9] object-cover rounded-xl border border-border" />
          <figcaption className="mt-2 text-sm text-muted-foreground">Incheckningen tar några sekunder och hamnar direkt i personalliggaren.</figcaption>
        </figure>
      </section>

      <section className="space-y-4 text-base leading-relaxed">
        <h2 className="text-xl md:text-2xl font-semibold">Köpguide: passar Restaurangboken er?</h2>
        <div>
          <h3 className="font-semibold">Vem tjänsten passar</h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {FIT.map((f) => (
              <li key={f} className="flex items-start gap-2.5"><MarketingCheck className="bg-primary text-primary-foreground" /> {f}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-semibold">Vad priset gäller</h3>
          <p className="text-muted-foreground">849 kr/mån exkl. moms per abonnemang, med upp till tre verksamhetsställen och obegränsat antal anställda. Schema, stämpelklocka, personalliggare och löneunderlag ingår – inga tillägg krävs.</p>
        </div>
        <div>
          <h3 className="font-semibold">Löneunderlag – inte lönehantering</h3>
          <p className="text-muted-foreground">Restaurangboken räknar fram arbetade timmar, OB-timmar och avvikelser mot schemat och ger en exportfil per månad. Själva lönen, skatten och utbetalningen sköter ni som tidigare, själva eller via er redovisningsbyrå. Inga lönebelopp lagras.</p>
        </div>
        <div>
          <h3 className="font-semibold">Vid en oanmäld kontroll</h3>
          <p className="text-muted-foreground">Öppna kontrolläget i mobilen eller på iPaden och visa vilka som är på plats och liggarens registreringar. Liggaren kan även exporteras. Verksamhetsutövaren ansvarar för att uppgifterna förs korrekt.</p>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Kundexempel</p>
        <h2 className="text-xl md:text-2xl font-semibold">Ett café i Stockholm med tolv anställda</h2>
        <p className="leading-relaxed text-muted-foreground">
          Caféet hade schemat i ett kalkylark och personalliggaren på papper vid kassan. Ägaren lade upp verksamheten
          och personalen en förmiddag, satte upp QR-skylten vid personalingången och lät alla prova att stämpla in och ut
          innan första passet.
        </p>
        <p className="leading-relaxed text-muted-foreground">
          Nu läggs veckans schema i samma vy som närvaron, och ägaren ser direkt vem som stämplat tidigare, senare eller utan
          schema. Vid månadens slut skickas timmar och OB-timmar per person till redovisningsbyrån – utan att räkna ihop
          papperslappar.
        </p>
      </section>
    </>
  );
}
