"""Every challenge must be solved by exactly the telescopes we expect."""
import os
import asyncio, pathlib, json
from playwright.async_api import async_playwright
URL = (pathlib.Path(__file__).resolve().parent.parent / 'index.html').as_uri()
EXPECT = {'bh': ['eht'], 'first': ['jwst'], 'survey': ['rubin'], 'transit': ['tess'], 'atmos': ['jwst'], 'disc': ['alma'],
          'dark': ['euclid', 'roman'], 'xray': ['chandra'], 'gaia': ['gaia'], 'cmb': ['planck'], 'grb': ['fermi'], 'pulsar': ['fast'], 'apollo': []}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME_PATH'), args=['--no-sandbox'])
        pg = await b.new_page(); await pg.goto(URL + '#challenges'); await pg.wait_for_timeout(500)
        res = await pg.evaluate("Object.fromEntries(__TA.CH.map(c => [c.id, __TA.CH_TELS.filter(t => __TA.judge(c, t).every(x => x.ok)).map(t => t.id)]))")
        bad = 0
        for k, v in res.items():
            ok = sorted(v) == sorted(EXPECT[k]); bad += not ok
            print('ok  ' if ok else 'FAIL', k, v)
        print('all challenges as expected' if not bad else f'{bad} challenges off')
        await b.close()
asyncio.run(main())
