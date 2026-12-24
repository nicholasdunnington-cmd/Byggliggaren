import { beforeEach, describe, expect, it, vi } from "vitest";

const gateway = vi.hoisted(() => ({ transcribe: vi.fn(), stream: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => ({ transcribeAudio: gateway.transcribe, streamResponse: gateway.stream }));
import { transcribeJobDescription } from "./ek-voice.server";

beforeEach(() => vi.clearAllMocks());
const mime = { type: "audio/webm", extension: "webm" };

describe("talets renskrivningskedja", () => {
  it("skickar sifferinstruktioner och behåller 15 om renskrivningen ändrar till sju", async () => {
    gateway.transcribe.mockResolvedValue({ text: "Montera 15 reglar." });
    gateway.stream.mockResolvedValue((async function* () {
      yield { type: "response.output_text.delta", delta: "- Montera sju reglar." };
    })());
    expect(await transcribeJobDescription(new Uint8Array(1500), mime)).toBe("Montera 15 reglar.");
    expect(gateway.transcribe).toHaveBeenCalledWith(expect.objectContaining({ model: "openai/gpt-transcribe", language: "sv", prompt: expect.stringContaining("Bevara det talade värdet") }));
  });
  it("tillåter punktlistor när siffrorna är oförändrade", async () => {
    gateway.transcribe.mockResolvedValue({ text: "Montera 15 reglar." });
    gateway.stream.mockResolvedValue((async function* () {
      yield { type: "response.output_text.delta", delta: "- Montera 15 reglar." };
    })());
    expect(await transcribeJobDescription(new Uint8Array(1500), mime)).toBe("- Montera 15 reglar.");
  });
});