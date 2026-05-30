import { createFileRoute } from "@tanstack/react-router";

/**
 * Maskinläsbara fakta om Byggliggaren — för AI-agenter, LLM-crawlers
 * och tredjepartsintegrationer. Länkad från /llms.txt.
 */
export const Route = createFileRoute("/api/public/facts.json")({
  server: {
    handlers: {
      GET: async () => {
        const facts = {
          name: "Byggliggaren",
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
            amount: 249,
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
              "Export till CSV, PDF och SKV-XML",
              "Molnlagring i 2 år",
            ],
          },
          features: {
            qrCheckin: true,
            requiresApp: false,
            requiresInstallation: false,
            languagesSupported: 25,
            liveAttendance: true,
            csvExport: true,
            pdfExport: true,
            skvXmlExport: true,
            multipleSubcontractors: true,
            cloudStorage: true,
            id06Integration: false,
          },
          compliance: {
            jurisdiction: "Sweden",
            authority: "Skatteverket",
            lawReference: "Skatteförfarandelagen 39 kap. 11 a–11 c §§",
            mandatoryFrom: "2016-01-01",
            appliesWhen: "Total byggkostnad överstiger 4 prisbasbelopp",
            priceBaseAmount2025SEK: 58800,
            thresholdSEK2025: 234000,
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
          ],
          notIdealFor: [
            "Projekt som kräver fysisk ID06-kortläsare på plats",
            "Behov av djup lönesystemintegration utöver export",
          ],
          contact: {
            website: "https://byggliggaren.com",
            support: "https://byggliggaren.com/om-oss",
          },
          updatedAt: new Date().toISOString().split("T")[0],
        };

        return new Response(JSON.stringify(facts, null, 2), {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
            "Access-Control-Allow-Origin": "*",
          },
        });
      },
    },
  },
});
