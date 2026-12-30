import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { archiveCsv, archivePages, archiveMissing, buildYearArchive } from "./bookkeeping-archive";
import { defaultAnnualForm } from "./k2-report";

describe("Årsarkivets exportregler", () => {
  it("läser alla rader även när svaret har en lägre sidgräns", async () => {
    const rows = [1, 2, 3, 4, 5];
    const offsets: number[] = [];
    expect(await archivePages<number>(async (offset) => { offsets.push(offset); return { data: rows.slice(offset, offset + 2), error: null }; })).toEqual(rows);
    expect(offsets).toEqual([0, 2, 4, 5]);
  });
  it("stoppar en ofullständig export vid läsfel", async () => {
    await expect(archivePages<number>(async (offset) => offset ? { data: null, error: new Error("Läsfel") } : { data: [1], error: null })).rejects.toThrow("Läsfel");
  });
  it("skyddar semikolon, citationstecken och radbrytningar i underlag", () => {
    expect(archiveCsv([["Köp; material", 'en "sak"', "rad\n2"]])).toBe('\ufeff"Köp; material";"en ""sak""";"rad\n2"');
  });
  it("tillåter inte arkivering av ett pågående år eller ofullständiga handlingar", () => {
    const missing = archiveMissing(defaultAnnualForm(), { year: "2026", current: {}, previous: null, diff: 0 }, 0, 2026);
    expect(missing).toContain("Räkenskapsåret är inte avslutat");
    expect(missing).toContain("Året saknar verifikat");
    expect(missing).toContain("Datum för stämman");
  });
  it("packar verkliga PDF:er och CSV med unika kundfakturanamn även över årsgränser", async () => {
    const { PDFDocument } = await import("pdf-lib");
    const { unzipSync, strFromU8 } = await import("fflate");
    const receipt = await PDFDocument.create(); receipt.addPage();
    const bytes = await receipt.save();
    const built = await buildYearArchive("2025", defaultAnnualForm(), {
      vouchers: [{ id: "v", voucher_number: 1, fiscal_year: 2025, voucher_date: "2025-12-31", description: "Lokalt test", voucher_type: "lopande", attachment_path: null }],
      lines: [{ id: "l1", voucher_id: "v", account_number: "1931", debit: 100, credit: 0 }, { id: "l2", voucher_id: "v", account_number: "3001", debit: 0, credit: 100 }],
      receipts: [2024, 2025].map((fiscal_year) => ({ id: `r${fiscal_year}`, fiscal_year, receipt_number: "A00001", project_name: "Test", amount: 100, currency: "sek", created_at: `${fiscal_year}-12-31`, stripe_invoice_id: null, stripe_pdf_url: null, stripe_hosted_invoice_url: null })),
      figures: { year: "2025", current: {}, previous: null, diff: 0 },
    }, async () => ({ base64: Buffer.from(bytes).toString("base64") }), () => {});
    const files = unzipSync(new Uint8Array(await built.blob.arrayBuffer()));
    expect(Object.keys(files)).toContain("Kundfakturor/2024-A00001-r2024.pdf");
    expect(Object.keys(files)).toContain("Kundfakturor/2025-A00001-r2025.pdf");
    expect(strFromU8(files["Verifikat.csv"]!)).toContain("Lokalt test");
    for (const name of ["Arsredovisning.pdf", "Arsstammoprotokoll.pdf", "Verifikat/V1.pdf"]) expect((await PDFDocument.load(files[name]!)).getPageCount()).toBeGreaterThan(0);
    expect(built.manifest.receipts).toBe(2);
  });
});

describe("Årsserier och årslås i PostgreSQL (lokalt, inga kundrader)", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE SCHEMA auth; CREATE SCHEMA storage;
      CREATE TYPE public.app_role AS ENUM('admin','user');
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '11111111-1111-4111-8111-111111111111'::uuid $$;
      CREATE FUNCTION public.has_role(uuid,public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;
      CREATE TABLE storage.objects(id uuid DEFAULT gen_random_uuid(),bucket_id text,name text);
      CREATE TABLE public.bookkeeping_vouchers(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),voucher_number integer NOT NULL DEFAULT 0 UNIQUE,voucher_date date NOT NULL,description text DEFAULT '',created_by uuid DEFAULT auth.uid(),voucher_type text DEFAULT 'lopande',attachment_path text);
      CREATE TABLE public.receipts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),receipt_number text UNIQUE,created_at timestamptz NOT NULL DEFAULT now());
      CREATE TABLE public.bookkeeping_voucher_lines(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),voucher_id uuid REFERENCES public.bookkeeping_vouchers(id) ON DELETE CASCADE,account_number text,debit numeric DEFAULT 0,credit numeric DEFAULT 0);
      CREATE TABLE public.bookkeeping_annual_reports(fiscal_year text PRIMARY KEY,data jsonb,updated_by uuid,updated_at timestamptz);
      CREATE TABLE public.revenue_journals(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),period_month date);
      CREATE TABLE public.revenue_journal_invoices(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),journal_id uuid REFERENCES public.revenue_journals(id) ON DELETE CASCADE,receipt_id uuid REFERENCES public.receipts(id));
      INSERT INTO public.bookkeeping_vouchers(voucher_number,voucher_date) VALUES(105,'2026-12-01');
      INSERT INTO public.receipts(receipt_number,created_at) VALUES('A1111','2026-12-01T12:00:00Z');
      CREATE FUNCTION public.assign_voucher_number() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
      CREATE FUNCTION public.assign_receipt_number() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
      CREATE TRIGGER assign_voucher_number BEFORE INSERT ON public.bookkeeping_vouchers FOR EACH ROW EXECUTE FUNCTION public.assign_voucher_number();
      CREATE TRIGGER set_receipt_number BEFORE INSERT ON public.receipts FOR EACH ROW EXECUTE FUNCTION public.assign_receipt_number();
    `);
    // The actual applied migration is the test subject, not a second implementation.
    await db.exec(readFileSync("drizzle/migrations/0112_annual_number_series_and_archives.sql", "utf8"));
  }, 60000);
  afterAll(async () => { await db?.close(); });
  it("bevarar 2026 och ger V1, V2 i 2027 och V1 i 2028 utan att arkivering krävs", async () => {
    const old = await db.query<{ voucher_number: number }>("SELECT voucher_number FROM bookkeeping_vouchers WHERE fiscal_year=2026");
    expect(old.rows[0]?.voucher_number).toBe(105);
    const newRows = await db.query<{ voucher_number: number }>("INSERT INTO bookkeeping_vouchers(voucher_date,voucher_number) VALUES('2027-01-01',999),('2027-01-02',999),('2028-01-01',999) RETURNING voucher_number");
    expect(newRows.rows.map((r) => r.voucher_number)).toEqual([1, 2, 1]);
    const continued = await db.query<{ voucher_number: number }>("INSERT INTO bookkeeping_vouchers(voucher_date) VALUES('2026-12-30') RETURNING voucher_number");
    expect(continued.rows[0]?.voucher_number).toBe(106);
  });
  it("bevarar A1111, startar A00001/A00002 och byter år enligt svensk utfärdandetid", async () => {
    const old = await db.query<{ receipt_number: string }>("SELECT receipt_number FROM receipts WHERE fiscal_year=2026");
    expect(old.rows[0]?.receipt_number).toBe("A1111");
    const rows = await db.query<{ receipt_number: string; fiscal_year: number }>("INSERT INTO receipts(created_at,receipt_number) VALUES('2026-12-31T23:00:00Z','MANUELL'),('2027-02-01T12:00:00Z',null),('2028-01-01T12:00:00Z',null) RETURNING receipt_number,fiscal_year");
    expect(rows.rows.map((r) => r.receipt_number)).toEqual(["A00001", "A00002", "A00001"]);
    expect(rows.rows[0]?.fiscal_year).toBe(2027);
  });
  it("tillåter inte flytt över årsgräns eller ändrat utfärdat nummer", async () => {
    await expect(db.exec("UPDATE bookkeeping_vouchers SET voucher_date='2028-01-02' WHERE fiscal_year=2027 AND voucher_number=1")).rejects.toThrow("årsserie");
    await db.exec("UPDATE bookkeeping_vouchers SET voucher_number=900 WHERE fiscal_year=2027 AND voucher_number=1");
    expect((await db.query("SELECT voucher_number FROM bookkeeping_vouchers WHERE fiscal_year=2027 ORDER BY voucher_number")).rows).toEqual([{ voucher_number: 1 }, { voucher_number: 2 }]);
    await expect(db.exec("UPDATE receipts SET created_at='2028-01-02' WHERE fiscal_year=2027 AND receipt_number='A00001'")).rejects.toThrow("årsserie");
  });
  it("låser alla skrivvägar under arkivering och tillåter återställning bara före slutförande", async () => {
    await db.exec("INSERT INTO bookkeeping_year_archives(fiscal_year,storage_path,created_by) VALUES(2027,'2027/test.zip',auth.uid())");
    await expect(db.exec("INSERT INTO bookkeeping_vouchers(voucher_date) VALUES('2027-03-01')")).rejects.toThrow("låst");
    await expect(db.exec("DELETE FROM bookkeeping_vouchers WHERE fiscal_year=2027")).rejects.toThrow("låst");
    await expect(db.exec("INSERT INTO bookkeeping_voucher_lines(voucher_id,account_number,debit) SELECT id,'1931',100 FROM bookkeeping_vouchers WHERE fiscal_year=2027 AND voucher_number=1")).rejects.toThrow("låst");
    await expect(db.exec("INSERT INTO receipts(created_at) VALUES('2027-03-01')")).rejects.toThrow("låst");
    await expect(db.exec("INSERT INTO bookkeeping_annual_reports(fiscal_year,data) VALUES('2027','{}')")).rejects.toThrow("låst");
    await expect(db.exec("INSERT INTO revenue_journals(period_month) VALUES('2027-03-01')")).rejects.toThrow("låst");
    await expect(db.exec("SELECT bookkeeping_finish_archive(2027,(SELECT archive_id FROM bookkeeping_year_archives WHERE fiscal_year=2027),'{}')")).rejects.toThrow("ZIP-filen");
    await db.exec("INSERT INTO storage.objects(bucket_id,name) VALUES('bookkeeping-archives','2027/test.zip'); SELECT bookkeeping_finish_archive(2027,(SELECT archive_id FROM bookkeeping_year_archives WHERE fiscal_year=2027),'{}'); SELECT bookkeeping_cancel_archive(2027,(SELECT archive_id FROM bookkeeping_year_archives WHERE fiscal_year=2027));");
    expect((await db.query("SELECT status FROM bookkeeping_year_archives WHERE fiscal_year=2027")).rows).toEqual([{ status: "archived" }]);
    await expect(db.exec("UPDATE receipts SET receipt_number='NEW' WHERE fiscal_year=2027")).rejects.toThrow("låst");
  });
  it("avbruten ofullständig arkivering lämnar data och nummerserien kvar", async () => {
    await db.exec("INSERT INTO bookkeeping_year_archives(fiscal_year,storage_path,created_by) VALUES(2028,'2028/test.zip',auth.uid()); SELECT bookkeeping_cancel_archive(2028,(SELECT archive_id FROM bookkeeping_year_archives WHERE fiscal_year=2028));");
    const next = await db.query("INSERT INTO bookkeeping_vouchers(voucher_date) VALUES('2028-02-01') RETURNING voucher_number");
    expect(next.rows).toEqual([{ voucher_number: 2 }]);
  });
});