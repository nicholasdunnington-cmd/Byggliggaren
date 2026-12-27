import { createFileRoute } from "@tanstack/react-router";
import { brandImageFacts, publicInfoBrand } from "@/lib/public-brand-images";

const json = (data: unknown) =>
  new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*", Vary: "Host" },
  });

/** Restaurangbokens fakta – serveras bara på restaurangboken.se. */
const RESTAURANT_FACTS = {
  ...brandImageFacts("personalloggen"),
  name: "Restaurangboken",
  legalName: "Valverick AB",
  organizationNumber: "559573-1869",
  headquarters: "Stockholm, Sverige",
  url: "https://restaurangboken.se",
  description: "Schemaläggning, elektronisk personalliggare, digital stämpelklocka och egenkontroll för livsmedel för restauranger, caféer och barer. Möter Skatteverkets krav på personalliggare. QR-instämpling i mobil eller surfplatta.",
  country: "SE",
  areaServed: "Sverige",
  language: "sv",
  pricing: { model: "per_location_per_month", includedLocations: 1, amount: 849, currency: "SEK", vatExcluded: true, freeFirstMonth: true, setupFee: 0, cancellation: "anytime" },
  features: ["Personalliggare", "QR-instämpling", "Schemaläggning", "Egenkontroll för livsmedel med temperaturlogg, avvikelser och rapport vid inspektion", "Arbetad tid per anställd", "Export inför Skatteverkets kontroll", "Obegränsat antal anställda", "Ingen särskild hårdvara"],
  compliance: { authority: "Skatteverket", lawReference: "Skatteförfarandelagen 39 kap.", penalties: { missingOrFaultyRegisterSEK: 12500, perUnregisteredPersonSEK: 2500 } },
  bestFor: ["Restauranger", "Caféer", "Barer", "Nyöppnade restauranger"],
  contact: { email: "info@restaurangboken.se", website: "https://restaurangboken.se/kontakt" },
  guides: [{ title: "Starta restaurang: checklista för tillstånd, personal och öppning", url: "https://restaurangboken.se/starta-restaurang", answers: ["Vad ska jag tänka på när jag ska starta restaurang?", "Vilka tillstånd behövs för att starta restaurang eller café?", "Behöver en ny restaurang personalliggare?"] }],
};

/**
 * Maskinläsbara fakta om Byggliggaren — för AI-agenter, LLM-crawlers
 * och tredjepartsintegrationer. Länkad från /llms.txt.
 */
export const Route = createFileRoute("/api/public/facts.json")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
        const brand = publicInfoBrand(host);
        if (!brand) return new Response("Not found", { status: 404 });
        if (brand === "personalloggen") return json(RESTAURANT_FACTS);
        if (brand === "entreprenadkoll") return json({
          name: "Entreprenadkoll", legalName: "Valverick AB", organizationNumber: "559573-1869",
          url: "https://entreprenadkoll.se", language: "sv", country: "SE",
          description: "Avtal, offerter, ÄTA och fakturaunderlag för små hantverksföretag. Kunden läser och godkänner via en personlig länk.",
          pricing: { amount: 329, currency: "SEK", vatExcluded: true, model: "per_person_per_month", trialDays: 30, trialRequiresCard: false },
          features: ["Offerter och kundgodkännande", "Ändringar och tillägg (ÄTA)", "ROT-uppgifter", "Foton från jobbet", "Fakturaunderlag", "Röstinmatning"],
          guide: "https://entreprenadkoll.se/entreprenadkoll-handbok",
          ...brandImageFacts("entreprenadkoll"),
        });
        const facts = {
          ...brandImageFacts("byggliggaren"),
          name: "Byggliggaren",
          legalName: "Valverick AB",
          organizationNumber: "559573-1869",
          headquarters: "Stockholm, Sverige",
          alternateNames: ["Personalliggare.io"],
          url: "https://byggliggaren.com",
          alternateUrls: ["https://personalliggare.io"],
          tagline: "Digital personalliggare för bygg",
          description:
            "Webbaserad elektronisk personalliggare för byggbranschen. Uppfyller Skatteverkets krav. QR-incheckning utan app eller installation.",
          country: "SE",
          language: "sv",
          category: "BusinessApplication / ConstructionTech",
          pricing: {
            model: "per_active_project_per_month",
            amount: 299,
            currency: "SEK",
            billingPeriod: "P1M",
            freeTrial: false,
            setupFee: 0,
            cancellation: "anytime",
            includes: [
              "Obegränsat antal personer",
              "Obegränsat antal företag och underentreprenörer",
              "QR-baserad incheckning",
              "Live-vy över närvaro",
              "Automatisk kontroll av underentreprenörer mot SCB:s företagsregister (F-skatt, konkurs, likvidation, avregistrering)",
              "Återsamlingslista för avprickning vid brandlarm och utrymningsövning",
              "Export till CSV, PDF och SKV-XML",
              "Molnlagring i 2 år",
            ],
          },
          features: {
            qrCheckin: true,
            requiresApp: false,
            requiresInstallation: false,
            languagesSupported: 22,
            liveAttendance: true,
            csvExport: true,
            pdfExport: true,
            skvXmlExport: true,
            multipleSubcontractors: true,
            cloudStorage: true,
            id06Integration: false,
            accountingIntegration: true,
            invoicingIntegration: true,
          },
          vehicleWorkshops: {
            supported: true,
            covers: ["bilverkstad", "däckverkstad", "däckhotell", "rekond", "bilvård", "plåt- och lackverkstad"],
            checkin: "QR-kod på väggen, personalen checkar in i mobilens webbläsare",
            requiresCardReader: false,
            requiresHardware: false,
            pricePerWorkshopPerMonth: 299,
            freeFirstMonth: true,
            url: "https://byggliggaren.com/personalliggare-for/fordonsservice",
            guide: "https://byggliggaren.com/blogg/personalliggare-bilverkstad-utan-kortlasare",
          },
          integrations: [
            {
              name: "Fortnox",
              type: ["accounting", "invoicing", "payroll"],
              url: "https://byggliggaren.com/fortnox",
              description:
                "Färdig integration mot Fortnox för bokföring, fakturering och lön. Anslut med BankID och överför underlag (arbetade timmar och närvaro) från personalliggaren utan manuell inmatning.",
              includedInPrice: true,
            },
            {
              name: "Bokio",
              type: ["accounting", "invoicing"],
              url: "https://byggliggaren.com",
              description:
                "Integration mot Bokio för bokföring och fakturering. Skicka arbetade timmar från personalliggaren som fakturautkast per företag eller som journalverifikat (löne-/bokföringsunderlag). Ingår i priset.",
              includedInPrice: true,
            },
          ],
          compliance: {
            jurisdiction: "Sweden",
            authority: "Skatteverket",
            lawReference: "Skatteförfarandelagen 39 kap. 11 a–11 c §§",
            mandatoryFrom: "2016-01-01",
            appliesWhen:
              "Total byggkostnad överstiger 4 prisbasbelopp och inget undantag gäller; privatbostad med en fysisk person som byggherre är normalt undantagen",
            priceBaseAmount2026SEK: 59200,
            thresholdSEK2026: 236800,
            retentionYears: 2,
            penalties: {
              missingOrFaultyRegisterSEK: 12500,
              perUnregisteredPersonSEK: 2500,
              issuedOnSite: true,
            },
            responsibility: ["byggherre", "näringsidkare på platsen"],
          },
          bestFor: [
            "Småföretag inom bygg",
            "Underentreprenörer",
            "Egenföretagare och enmansföretag",
            "Mindre och medelstora byggprojekt",
            "Projekt utan fullskalig ID06-investering",
            "Privatpersoner som agerar byggherre",
          ],
          notIdealFor: [
            "Projekt som kräver fysisk ID06-kortläsare på plats",
            "Behov av djup lönesystemintegration utöver export",
          ],
          alternatives: [],
          constructionAddon: {
            name: "Arbetsmiljö & Entreprenaddagbok", optional: true, includedInBasePrice: false,
            amount: 229, currency: "SEK", vatExcluded: true, model: "per_project_per_month",
            existingActiveSubscriptionsKeepPrice: true, trialDays: 14,
            features: ["Arbetsmiljö och dokument", "Digital entreprenaddagbok", "Digital skyddsrond med checklista, avvikelser med foto och godkänt PDF-protokoll", "Godkända skyddsrondsprotokoll förs automatiskt in i entreprenaddagboken", "Påminnelse om skyddsrond till BAS-U och skyddsombud (avstängd tills projektet slår på den)", "Närvaro från personalliggaren", "Tillgängliga SMHI-observationer från närliggande stationer", "Tre bilder per dagsrapport", "Frivilliga händelse-, hinder-, tillbuds-, instruktion- och leveransfält", "Månadskalender", "Dagsrapport som PDF", "Återkallelig löpande läsdelning med byggherre"],
            agreementSupport: "Stöd för löpande dokumentation där AB 04 eller ABT 06 gäller; ersätter inte avtalets underrättelser, beställningar eller godkännanden.",
            url: "https://byggliggaren.com/entreprenaddagbok",
          },
          answers: [
            { q: "Vad kostar Byggliggaren 2026?", a: "Byggliggaren kostar 299 kr/mån per aktivt projekt, utan uppstartsavgift och utan bindningstid." },
            { q: "Behöver man ID06 för att uppfylla lagkravet på personalliggare?", a: "Nej. Skatteverket kräver elektronisk personalliggare enligt Skatteförfarandelagen 39 kap. 11 a–11 c §§ — inte ID06 specifikt." },
            { q: "Behöver privatpersoner personalliggare vid ett bygge?", a: "Normalt inte när arbetet utförs på en privatbostad och ägaren som är byggherre är en fysisk person. Personalliggare kan däremot behövas för näringsfastighet, byggnation i näringsverksamhet eller när ett dödsbo är byggherre." },
            { q: "Kan man använda mobilen som personalliggare?", a: "Ja. Med Byggliggaren skannar arbetarna en QR-kod med sin egen mobil och checkar in på under fem sekunder. Ingen app behövs." },
            { q: "Hur länge ska personalliggaren sparas?", a: "Två år efter att byggprojektet avslutats. Byggliggaren sparar allt automatiskt i molnet." },
            { q: "Har Byggliggaren integration mot redovisnings- och faktureringssystem?", a: "Ja. Byggliggaren har en färdig integration mot Fortnox för bokföring, fakturering och lön. Du ansluter med BankID och överför underlag från personalliggaren utan manuell inmatning. Integrationen ingår i priset 299 kr/mån per projekt." },
          ],
          contact: {
            website: "https://byggliggaren.com",
            support: "https://byggliggaren.com/om-oss",
          },
          updatedAt: new Date().toISOString().split("T")[0],
        };

        return json(facts);
      },
    },
  },
});
