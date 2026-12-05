"""Screenshot every view. Usage: python3 tests/shoot.py [views] [d|m|both] [light|dark]"""
import os
import asyncio, os, pathlib, sys
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'index.html').as_uri()
views = sys.argv[1].split(',') if len(sys.argv) > 1 and sys.argv[1] != 'all' else ['lineup', 'sharpness', 'field', 'depth', 'light', 'compare', 'challenges']
mode = sys.argv[2] if len(sys.argv) > 2 else 'd'
sizes = {'d': [(1360, 900, 'd')], 'm': [(390, 844, 'm')], 'both': [(1360, 900, 'd'), (390, 844, 'm')]}[mode]
theme = sys.argv[3] if len(sys.argv) > 3 else 'light'
OUT = ROOT / 'shots'; OUT.mkdir(exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME_PATH'), args=['--no-sandbox'])
        for (w, h, tag) in sizes:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, color_scheme=theme)
            pg = await ctx.new_page(); errs = []
            pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
            pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
            for v in views:
                await pg.goto(URL + '#' + v); await pg.wait_for_timeout(1200)
                await pg.screenshot(path=str(OUT / f'{v}_{tag}_{theme}.png'), full_page=True)
                sw = await pg.evaluate('document.documentElement.scrollWidth')
                if sw > w + 1: errs.append(f'{v}: page wider than screen ({sw}px)')
            print(tag, theme, 'errors:', errs[:10])
            await ctx.close()
        await b.close()
asyncio.run(main())
