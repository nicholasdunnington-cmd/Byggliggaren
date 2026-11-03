import { describe, expect, it } from "bun:test";
import { parseIdText, parsePersonalNumber } from "./id-scan-parse";

describe("ID-skanning", () => {
  it("läser 12-siffrigt personnummer med giltig kontrollsiffra", () => {
    expect(parsePersonalNumber("Personnummer 19811218-9876")).toBe("19811218-9876");
  });
  it("gör om 10-siffrigt personnummer till 12 siffror", () => {
    expect(parsePersonalNumber("811218-9876")).toBe("19811218-9876");
  });
  it("hittar för- och efternamn från märkta fält", () => {
    const r = parseIdText("SVERIGE\nEfternamn\nANDERSSON\nFörnamn\nERIK JOHAN\n19811218-9876");
    expect(r.name).toBe("Erik Johan Andersson");
    expect(r.personalNumber).toBe("19811218-9876");
  });
  it("läser numrerade fält på körkort", () => {
    const r = parseIdText("KÖRKORT SVERIGE\n1. ANDERSSON\n2. ERIK JOHAN\n4d. 19811218-9876");
    expect(r.name).toBe("Erik Johan Andersson");
  });
  it("läser namn med numrerade etiketter på ID-kort", () => {
    const r = parseIdText("1. Efternamn/Surname\nANDERSSON\n2. Förnamn/Given names\nERIK\n19811218-9876");
    expect(r.name).toBe("Erik Andersson");
  });
  it("läser maskinläsbar rad på baksidan", () => {
    expect(parseIdText("IDSWE1234567890<<<<<\n8112189M3001014SWE<<<<<<<6\nANDERSSON<<ERIK<JOHAN<<<<<<<").name).toBe("Erik Johan Andersson");
  });
});
