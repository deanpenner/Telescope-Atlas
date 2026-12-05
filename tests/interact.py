"""Click through every view, control and lesson; report console errors."""
import os
import asyncio, pathlib
from playwright.async_api import async_playwright
URL = (pathlib.Path(__file__).resolve().parent.parent / 'index.html').as_uri()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME_PATH'), args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 860}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(URL); await pg.wait_for_timeout(700)
        # lineup: every item, both kinds, both orders
        for kind in ['mirror', 'radio']:
            await pg.click(f'#lu-kind button[data-v="{kind}"]')
            for sort in ['year', 'size']:
                await pg.click(f'#lu-sort button[data-v="{sort}"]')
            ids = await pg.eval_on_selector_all('.lu-item', 'els => [...new Set(els.map(e => e.dataset.id))]')
            for i in ids:
                await pg.click(f'.lu-item[data-id="{i}"] >> nth=0'); 
            print(kind, 'items clicked:', len(ids), '| detail:', (await pg.inner_text('#lu-detail h3')))
        await pg.click('#units-menu summary'); await pg.click('#units-menu button[data-u="us"]'); await pg.wait_for_timeout(200)
        print('US units sample:', (await pg.inner_text('#lu-detail .big')))
        await pg.click('#units-menu summary'); await pg.click('#units-menu button[data-u="metric"]')
        # sharpness: every target, presets, toggles
        await pg.goto(URL + '#sharpness'); await pg.wait_for_timeout(400)
        for tg in ['moon', 'galaxy', 'bh', 'double']:
            await pg.click(f'#sh-target button[data-v="{tg}"]'); await pg.wait_for_timeout(150)
        for k in range(5):
            await pg.click(f'#sh-lamp button >> nth={k}'); await pg.wait_for_timeout(80)
        for t in ['jwst', 'elt', 'fermi', 'eye', 'alma']:
            await pg.select_option('#sh-b', t); await pg.wait_for_timeout(80)
        await pg.click('#sh-air button[data-v="off"]'); await pg.click('#sh-ao button[data-v="off"]')
        await pg.fill('#sh-lam', '700'); await pg.dispatch_event('#sh-lam', 'input')
        print('sharp readout:', (await pg.inner_text('#sh-read tbody tr'))[:80].replace('\n', ' '))
        # field
        await pg.goto(URL + '#field'); await pg.wait_for_timeout(300)
        for t in ['tess', 'fermi', 'alma', 'keck']:
            await pg.click(f'#fd-picks button[data-id="{t}"]'); await pg.wait_for_timeout(80)
        for c in ['hubble', 'jwst', 'euclid', 'tess', 'rubin']:
            await pg.click(f'#px-cam button[data-v="{c}"]'); await pg.wait_for_timeout(60)
        await pg.fill('#px-scale', '100'); await pg.dispatch_event('#px-scale', 'input')
        print('pixel note:', await pg.inner_text('#px-note'))
        # depth
        await pg.goto(URL + '#depth'); await pg.wait_for_timeout(300)
        for t in ['jwst', 'keck', 'rubin', 'eye', 'backyard', 'elt', 'euclid', 'roman', 'vlt', 'gmt', 'hubble']:
            await pg.select_option('#dp-tel', t); await pg.wait_for_timeout(120)
            for bnd in ['vis', 'nir', 'mir']:
                if await pg.is_visible(f'#dp-band button[data-v="{bnd}"]'):
                    await pg.click(f'#dp-band button[data-v="{bnd}"]'); await pg.wait_for_timeout(60)
        await pg.fill('#dp-t', '950'); await pg.dispatch_event('#dp-t', 'input'); await pg.wait_for_timeout(200)
        print('depth readout:', (await pg.inner_text('#dp-read')).replace('\n', ' | ')[:160])
        await pg.click('#dp-trust summary'); await pg.wait_for_timeout(100)
        # light
        await pg.goto(URL + '#light'); await pg.wait_for_timeout(300)
        for k in range(6): await pg.click(f'#lt-temp-p button >> nth={k}'); await pg.wait_for_timeout(50)
        for k in range(4): await pg.click(f'#lt-z-p button >> nth={k}'); await pg.wait_for_timeout(50)
        print('redshift text:', (await pg.inner_text('#lt-z-out'))[:200])
        # compare
        await pg.goto(URL + '#compare'); await pg.wait_for_timeout(300)
        for t in ['eht', 'fermi', 'eye']: await pg.click(f'#cp-picks button[data-id="{t}"]'); await pg.wait_for_timeout(80)
        print('compare picks:', await pg.eval_on_selector_all('#cp-table thead th', 'els => els.map(e => e.textContent.trim()).filter(Boolean)'))
        # challenges: solve all
        await pg.goto(URL + '#challenges'); await pg.wait_for_timeout(300)
        ans = ['eht', 'jwst', 'rubin', 'tess', 'jwst', 'alma', 'euclid', 'chandra', 'gaia', 'planck', 'fermi', 'fast', 'none']
        for i, a in enumerate(ans):
            await pg.click(f'#ch-list button[data-i="{i}"]'); await pg.click('#ch-main button[data-id="hubble"]'); await pg.click(f'#ch-main button[data-id="{a}"]'); await pg.wait_for_timeout(60)
        print('score:', await pg.inner_text('#ch-score'))
        # lessons
        await pg.click('#start-lessons'); await pg.wait_for_timeout(300)
        for i in range(12):
            print('lesson', i + 1, await pg.evaluate('location.hash'), '|', await pg.inner_text('#brief-title'))
            await pg.click('#brief-onward'); await pg.wait_for_timeout(350)
        print('brief hidden after finish:', await pg.is_hidden('#brief'))
        print('ERRORS:', errs)
        await b.close()
asyncio.run(main())
