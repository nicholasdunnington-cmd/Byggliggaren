"""Tar skärmbilder till Restaurangbokens användarhandbok.

Kör mot den lokala förhandsvisningen (http://localhost:8080) med en inloggad
session i ~/.cache/lovable-auth/session.json. Riktiga namn byts ut mot
påhittade exempel innan bilden tas, så att inga verkliga kunder eller
personuppgifter syns i handboken. Inget sparas eller ändras i verksamheten.
"""
import asyncio, base64, io, json, os, sys
from pathlib import Path
from playwright.async_api import async_playwright
import qrcode

BASE = "http://localhost:8080"
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/rbmanual/img"); OUT.mkdir(parents=True, exist_ok=True)
PROJECT = os.environ.get("RB_PROJECT", "5aa073f9-21e9-45d1-96a1-0bd35e7287d8")
TOKEN = os.environ.get("RB_TOKEN", "3ee9656234b3da0dcedf3d5e")
SESSION = json.load(open(os.path.expanduser("~/.cache/lovable-auth/session.json")))

RENAME = [
    ["Restaurangen Test", "Bistro Exempel"],
    ["Arbetare 1", "Sara Lind"],
    ["Cafe", "Bistro Exempel AB"],
    [f"http://localhost:8080/checkin/{TOKEN}", "restaurangboken.se/checkin/exempel"],
]

def sample_qr() -> str:
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, border=0, box_size=12)
    q.add_data("https://restaurangboken.se"); q.make(fit=True)
    buf = io.BytesIO(); q.make_image(fill_color="black", back_color="white").save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()

CLEAN_JS = """
(rename) => {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) { let t = n.nodeValue; for (const [a, b] of rename) t = t.split(a).join(b); if (t !== n.nodeValue) n.nodeValue = t; }
  for (const el of document.querySelectorAll('input')) { for (const [a, b] of rename) if (el.value === a) el.value = b; }
  // Förhandsvisningens testlägesrad och cookie-rutan hör inte hemma i handboken.
  for (const el of [...document.querySelectorAll('div,p,section')]) {
    const s = el.textContent || '';
    if (s.startsWith('Alla betalningar i förhandsvisningen') && s.length < 120) el.remove();
  }
}
"""

async def prepare(pg, path, wait=2200):
    sep = "&" if "?" in path else "?"
    await pg.goto(f"{BASE}{path}{sep}site=personalloggen", wait_until="networkidle")
    await pg.wait_for_timeout(wait)
    for label in ["Neka", "Uppfattat"]:
        btn = pg.get_by_role("button", name=label, exact=True)
        if await btn.count():
            try: await btn.first.click(timeout=1500)
            except Exception: pass
    await pg.wait_for_timeout(300)
    await pg.evaluate(CLEAN_JS, RENAME)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True)
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=3)
        pg = await ctx.new_page()
        await pg.goto(f"{BASE}/?site=personalloggen")
        await pg.evaluate("([k, v]) => localStorage.setItem(k, v)", [SESSION["storage_key"], json.dumps(SESSION["session"])])
        await pg.evaluate("() => localStorage.setItem('cookie-consent', JSON.stringify({analytics:false, ads:false, decided:true}))")

        # 1. Incheckning (offentlig vy) med vald person
        await prepare(pg, f"/checkin/{TOKEN}")
        await pg.get_by_role("combobox").last.click(); await pg.get_by_role("option").first.click()
        await pg.wait_for_timeout(1500); await pg.evaluate(CLEAN_JS, RENAME)
        await pg.mouse.click(5, 5); await pg.wait_for_timeout(300)
        await pg.screenshot(path=str(OUT / "checkin.png"))

        # 2. Kom igång-guiden
        await prepare(pg, f"/projects/{PROJECT}")
        guide = pg.locator("div.rounded-xl, div.rounded-lg, section").filter(has_text="Kom igång med").filter(has_text="Välj vilka funktioner").last
        await guide.screenshot(path=str(OUT / "guide.png"))

        # 3. Funktioner
        await prepare(pg, f"/projects/{PROJECT}/funktioner")
        await pg.screenshot(path=str(OUT / "funktioner.png"))

        # 4. Personal + dialogen Lägg till personal
        await prepare(pg, f"/projects/{PROJECT}/team")
        await pg.evaluate("""() => {
          const row = [...document.querySelectorAll('tbody tr')].find(r => r.textContent.includes('Sara Lind'));
          if (!row) return;
          for (const [n, r] of [['Ali Hassan', 'Kock'], ['Emma Berg', 'Servering']]) {
            const c = row.cloneNode(true); const tds = c.querySelectorAll('td');
            tds[0].textContent = n; if (tds[1]) tds[1].textContent = r; row.parentNode.appendChild(c);
          }
          const first = row.querySelectorAll('td'); if (first[1]) first[1].textContent = 'Bar';
        }""")
        await pg.screenshot(path=str(OUT / "personal.png"))
        add = pg.get_by_role("button", name="Lägg till personal")
        if await add.count():
            await add.first.click(); await pg.wait_for_timeout(800)
            await pg.evaluate(CLEAN_JS, RENAME)
            await pg.screenshot(path=str(OUT / "personal_add.png"))

        # 5. Schema
        await prepare(pg, f"/projects/{PROJECT}/schema")
        await pg.screenshot(path=str(OUT / "schema.png"))

        # 6. Inspektion
        await prepare(pg, f"/projects/{PROJECT}/inspection")
        await pg.evaluate("""() => {
          for (const img of document.querySelectorAll('img[alt*="Skatteverket" i]')) img.remove();
          const fill = { 'ADRESS': 'Storgatan 12, Borås', 'FÖRETAGSNAMN': 'Bistro Exempel AB', 'ORG.NUMMER': '559000-0000' };
          for (const el of document.querySelectorAll('div,dt,span,p')) {
            const key = (el.textContent || '').trim().toUpperCase();
            if (fill[key] && el.children.length === 0) {
              const v = el.nextElementSibling; if (v && v.textContent.trim() === '—') v.textContent = fill[key];
            }
          }
        }""")
        await pg.screenshot(path=str(OUT / "inspection.png"))

        # 7. QR-skylten med exempelkod som leder till restaurangboken.se
        await pg.set_viewport_size({"width": 900, "height": 1300})
        await prepare(pg, f"/projects/{PROJECT}/print")
        await pg.evaluate("""(src) => {
          const qr = document.querySelector('.print-qr'); if (!qr) return;
          const wrap = document.createElement('div'); wrap.style.cssText = 'position:relative;width:100mm;height:100mm';
          wrap.className = qr.getAttribute('class') || '';
          const img = document.createElement('img'); img.src = src; img.style.cssText = 'width:100%;height:100%;image-rendering:pixelated';
          wrap.appendChild(img);
          const logo = qr.querySelector('img'); if (logo) { const l = logo.cloneNode(true); l.style.cssText = 'position:absolute;left:39%;top:39%;width:22%;height:22%;background:#fff;padding:2%'; wrap.appendChild(l); }
          qr.replaceWith(wrap);
        }""", sample_qr())
        await pg.wait_for_timeout(500)
        sign = pg.locator("div").filter(has_text="Skanna för in-/utcheckning").filter(has_text="Bistro Exempel").filter(has_text="tillgänglig i verksamheten").last
        await sign.screenshot(path=str(OUT / "qr_sign.png"))

        await b.close()
    print("Bilder sparade i", OUT)

asyncio.run(main())
