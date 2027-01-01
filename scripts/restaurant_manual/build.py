"""Bygger Restaurangbokens användarhandbok (PDF) från manual.html.

1. python3 scripts/restaurant_manual/capture.py /tmp/rbmanual/img   (skärmbilder, kräver inloggad session)
2. python3 scripts/restaurant_manual/build.py                        (skriver public/restaurangboken-handbok.pdf)
"""
import asyncio, json, shutil, sys, urllib.request
from pathlib import Path
from playwright.async_api import async_playwright, expect

ROOT = Path(__file__).resolve().parents[2]
WORK = Path("/tmp/rbmanual")
OUT = ROOT / "public" / "restaurangboken-handbok.pdf"
PREVIEW = len(sys.argv) > 1 and sys.argv[1] == "--preview"

def fetch_assets():
    (WORK / "assets").mkdir(parents=True, exist_ok=True)
    for name in ["restaurangboken-wordmark.jpg"]:
        url = json.load(open(ROOT / "src" / "assets" / f"{name}.asset.json"))["url"]
        if url.startswith("/"): url = "http://localhost:8080" + url
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        (WORK / "assets" / name).write_bytes(urllib.request.urlopen(req).read())

async def main():
    fetch_assets()
    shutil.copy(Path(__file__).with_name("manual.html"), WORK / "manual.html")
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True)
        pg = await b.new_page(viewport={"width": 794, "height": 1123}, device_scale_factor=2)
        await pg.goto((WORK / "manual.html").as_uri(), wait_until="load")
        await expect(pg.get_by_role("heading", name="Arbetade timmar, OB och löneunderlag", exact=True)).to_be_attached()
        await pg.evaluate("document.fonts.ready")
        await pg.wait_for_function("[...document.images].every(i => i.complete && i.naturalWidth > 0)")
        if PREVIEW:
            (WORK / "preview").mkdir(exist_ok=True)
            pages = pg.locator("section.page")
            for i in range(await pages.count()):
                await pages.nth(i).screenshot(path=str(WORK / "preview" / f"p{i+1:02d}.png"))
            # Upptäck innehåll som flödar ut under sidfoten.
            print(await pg.evaluate("""() => [...document.querySelectorAll('section.page')].map((s, i) => {
              const foot = s.querySelector('.foot'); if (!foot) return null;
              const limit = foot.getBoundingClientRect().top;
              const over = [...s.querySelectorAll('*')].filter(e => !e.closest('.foot') && !e.closest('.run') && e.getBoundingClientRect().bottom > limit + 1 && e.getBoundingClientRect().height > 0 && !e.closest('.cover'));
              return over.length ? (i + 1) + ': ' + over.slice(0, 3).map(e => e.tagName + '.' + e.className).join(', ') : null;
            }).filter(Boolean)"""))
        await pg.pdf(path=str(OUT), format="A4", print_background=True, prefer_css_page_size=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
        await b.close()
    print("Skrev", OUT, OUT.stat().st_size // 1024, "kB")

asyncio.run(main())
