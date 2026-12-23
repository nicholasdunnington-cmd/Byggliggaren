import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { senderConfig } from "./outreach.server";

const KEYS = ["OUTREACH_SMTP_USER", "OUTREACH_SMTP_PASSWORD", "OUTREACH_RB_SMTP_USER", "OUTREACH_RB_SMTP_PASSWORD", "OUTREACH_EK_SMTP_USER", "OUTREACH_EK_SMTP_PASSWORD", "OUTREACH_EK_SMTP_HOST", "OUTREACH_EK_IMAP_HOST"];
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
const set = (env: Record<string, string>) => { for (const k of KEYS) { if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; } };
afterEach(() => { for (const k of KEYS) { const v = saved[k]; if (v === undefined) delete process.env[k]; else process.env[k] = v; } });

describe("avsändarkonto för schemalagda utskick", () => {
  it("restauranglistorna går via Byggliggarens konto när Restaurangboken saknar eget, signerade Restaurangboken", () => {
    set({ OUTREACH_SMTP_USER: "nicholas@example.com", OUTREACH_SMTP_PASSWORD: "x" });
    const s = senderConfig("restaurangboken");
    assert.equal(s?.user, "nicholas@example.com");
    assert.equal(s?.account, "byggliggaren");
    assert.equal(s?.fromName, "Nicholas, Restaurangboken");
  });
  it("ett eget Restaurangboken-konto går före", () => {
    set({ OUTREACH_SMTP_USER: "nicholas@example.com", OUTREACH_SMTP_PASSWORD: "x", OUTREACH_RB_SMTP_USER: "info@example.org", OUTREACH_RB_SMTP_PASSWORD: "y" });
    const s = senderConfig("restaurangboken");
    assert.equal(s?.user, "info@example.org");
    assert.equal(s?.account, "restaurangboken");
  });
  it("Byggliggaren lånar aldrig Restaurangbokens konto, och utan konto skickas inget", () => {
    set({ OUTREACH_RB_SMTP_USER: "info@example.org", OUTREACH_RB_SMTP_PASSWORD: "y" });
    assert.equal(senderConfig("byggliggaren"), null);
    set({});
    assert.equal(senderConfig("restaurangboken"), null);
  });
  it("Entreprenadkoll lånar aldrig ett annat varumärkes konto och kan ligga hos en egen e-postleverantör", () => {
    set({ OUTREACH_SMTP_USER: "nicholas@example.com", OUTREACH_SMTP_PASSWORD: "x" });
    assert.equal(senderConfig("entreprenadkoll"), null);
    set({ OUTREACH_SMTP_USER: "nicholas@example.com", OUTREACH_SMTP_PASSWORD: "x", OUTREACH_EK_SMTP_USER: "hej@example.eu", OUTREACH_EK_SMTP_PASSWORD: "y", OUTREACH_EK_SMTP_HOST: "smtp.example.net", OUTREACH_EK_IMAP_HOST: "imap.example.net" });
    const s = senderConfig("entreprenadkoll");
    assert.equal(s?.user, "hej@example.eu");
    assert.equal(s?.fromName, "Nicholas, Entreprenadkoll");
    assert.equal(s?.host, "smtp.example.net");
    assert.equal(s?.imapHost, "imap.example.net");
    assert.equal(senderConfig("byggliggaren")?.host, "send.one.com");
    assert.equal(senderConfig("byggliggaren")?.imapHost, "imap.one.com");
  });
});
