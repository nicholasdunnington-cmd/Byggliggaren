import { describe, expect, it } from "vitest";
import { safeVoiceRewrite } from "./ek-voice-numbers";

describe("siffror i intalade jobb", () => {
  it("behåller 15 om omskrivningen säger sju", () => {
    expect(safeVoiceRewrite("Montera 15 reglar.", "Montera sju reglar.")).toBe("Montera 15 reglar.");
    expect(safeVoiceRewrite("Montera femton reglar.", "Montera sju reglar.")).toBe("Montera femton reglar.");
  });
  it("behåller ursprungstexten om ett belopp ändras", () => {
    const spoken = "Arbetet kostar 40000 kronor och material 10000 kronor.";
    expect(safeVoiceRewrite(spoken, "Arbete 4000 kr, material 10000 kr.")).toBe(spoken);
  });
  it("tillåter tusentalsmellanrum utan att ändra belopp", () => {
    expect(safeVoiceRewrite("Arbete 40000 kr.", "- Arbete: 40 000 kr.")).toBe("- Arbete: 40 000 kr.");
  });
  it("behåller decimalmått och tillåter decimalpunkt", () => {
    expect(safeVoiceRewrite("Golv 6,5 kvm.", "- Golv: 6.5 kvm.")).toBe("- Golv: 6.5 kvm.");
    expect(safeVoiceRewrite("Golv 6,5 kvm.", "Golv 65 kvm.")).toBe("Golv 6,5 kvm.");
  });
  it("avvisar tillagda eller borttagna mängder", () => {
    expect(safeVoiceRewrite("Två dörrar och 3 fönster.", "Tre dörrar och 3 fönster.")).toBe("Två dörrar och 3 fönster.");
    expect(safeVoiceRewrite("Måla väggarna.", "Måla 2 väggar.")).toBe("Måla väggarna.");
    expect(safeVoiceRewrite("Måla 2 väggar.", "Måla väggarna.")).toBe("Måla 2 väggar.");
  });
  it("behåller talade sammansatta belopp och tomt omskrivningssvar", () => {
    expect(safeVoiceRewrite("Fyrtiotusen kronor.", "Fyratusen kronor.")).toBe("Fyrtiotusen kronor.");
    expect(safeVoiceRewrite("Sex kvadratmeter.", "")).toBe("Sex kvadratmeter.");
  });
});