import { describe, expect, it } from "vitest";
import { appBackTarget } from "./app-back";
import { blobBase64, shareFileType, sharesThroughPhone } from "./app-share";
import { createQrSignPdf, pdfSafeText } from "./qr-sign-pdf";

describe("tillbakapilen i appen", () => {
  it("saknas på projektlistan", () => {
    expect(appBackTarget("/projekt")).toBeNull();
    expect(appBackTarget("/projekt/")).toBeNull();
  });
  it("leder till projektlistan från projektets sidor, kontot och kvitton", () => {
    for (const p of ["/projects/abc", "/projects/abc/team", "/projects/abc/history", "/app-projects/abc", "/konto", "/kvitton", "/mina-pass"]) {
      expect(appBackTarget(p)).toEqual({ label: "Alla projekt", to: "/projekt" });
    }
  });
  it("leder till projektet från QR-skylten", () => {
    expect(appBackTarget("/projects/abc/print")).toEqual({ label: "Tillbaka till projektet", to: "/projects/$id", id: "abc" });
  });
});

describe("delningsrutan", () => {
  it("används bara i appen och bara när telefonen kan dela filen", () => {
    expect(sharesThroughPhone({ native: true, canShareFile: true })).toBe(true);
    expect(sharesThroughPhone({ native: false, canShareFile: true })).toBe(false);
    expect(sharesThroughPhone({ native: true, canShareFile: false })).toBe(false);
  });
  it("delar CSV som ren filtyp och med hela innehållet", async () => {
    expect(shareFileType("text/csv;charset=utf-8")).toBe("text/csv");
    expect(shareFileType("application/pdf")).toBe("application/pdf");
    const csv = "\uFEFFNamn;Tid\nÅsa Öberg;07:51";
    const decoded = new TextDecoder().decode(Uint8Array.from(atob(await blobBase64(new Blob([csv], { type: "text/csv;charset=utf-8" }))), (c) => c.charCodeAt(0)));
    expect(decoded).toBe("Namn;Tid\nÅsa Öberg;07:51");
  });
});

describe("QR-skylten som PDF", () => {
  it("tar bort tecken som inte går att skriva ut men behåller å, ä och ö", () => {
    expect(pdfSafeText("Kålroten 🏗 Öst")).toBe("Kålroten  Öst");
  });
  it("blir en PDF även utan logga och med långt projektnamn", async () => {
    // 1x1 px PNG
    const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
    const bytes = await createQrSignPdf({
      name: "Ombyggnad av kvarteret Kålroten etapp 2 med tillhörande garage och gårdshus",
      address: "Storgatan 1", skvId: "A123", url: "https://byggliggaren.com/checkin/abc", qrPng: png,
      footer: "byggliggaren.com",
    });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  });
});
