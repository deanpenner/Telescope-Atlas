import os, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
CHROME = os.environ.get('CHROME_PATH')  # optional; default is Playwright's own Chromium
import asyncio, sys, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 390, 'height': 844})
        for v in ['lineup', 'compare', 'sharpness', 'field', 'depth', 'light', 'challenges']:
            await pg.goto((ROOT / 'index.html').as_uri() + '#' + v)
            await pg.wait_for_timeout(1200)
            r = await pg.evaluate("""() => { const out = []; for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 && r.width > 0 && !e.closest('.scroller') && !e.closest('.views') && !e.closest('svg')) out.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + (e.className && e.className.baseVal === undefined ? e.className : '')) + ' r=' + Math.round(r.right) + ' w=' + Math.round(r.width)); } return { sw: document.documentElement.scrollWidth, out: out.slice(0, 8) }; }""")
            print(v, json.dumps(r))
        await b.close()
asyncio.run(main())
