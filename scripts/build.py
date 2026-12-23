"""Join the small source files into one self-contained page: index.html."""
import html, json, pathlib, subprocess
root = pathlib.Path(__file__).resolve().parent.parent
src = root / 'src'
page = (src / 'page.html').read_text()
app = '{\n' + '\n'.join((p).read_text() for p in sorted((src / 'app').glob('*.js'))) + '\n}'
# Sources: every page cited in the data, plus the general ones.
dump = subprocess.run(['node', '-e', "const fs=require('fs');eval(fs.readFileSync('src/data.js','utf8')+';global.T=T;global.CALIB=CALIB');"
                       "console.log(JSON.stringify({t:T.map(t=>[t.short,t.src||[]]),c:CALIB.map(c=>[c.label,c.src])}))"], cwd=root, capture_output=True, text=True, check=True)
d = json.loads(dump.stdout)
items = []
for name, urls in d['t']:
    for u in urls: items.append((name, u))
for label, u in d['c']: items.append(('Depth check: ' + label, u))
items += [('Atmosphere: half-absorption altitude by wavelength (University of Rochester)', 'https://www.pas.rochester.edu/~blackman/ast104/windows.html'),
          ('Record galaxy MoM-z14, redshift 14.44 (STScI, 28 January 2026)', 'https://www.stsci.edu/contents/news-releases/2026/news-2026-107'),
          ('Seeing at Las Campanas and Armazones (GMT and TMT site testing)', 'https://en.wikipedia.org/wiki/Astronomical_seeing'),
          ('Sky brightness at Paranal (Patat 2003)', 'https://arxiv.org/abs/astro-ph/0303470'),
          ('Hubble sky backgrounds (WFC3 Instrument Handbook)', 'https://hst-docs.stsci.edu/wfc3ihb'),
          ('Apparent magnitudes of familiar objects', 'https://en.wikipedia.org/wiki/Apparent_magnitude')]
seen, lis = set(), []
for name, u in items:
    if u in seen: continue
    seen.add(u)
    host = u.split('/')[2].replace('www.', '')
    lis.append(f'<li>{html.escape(name)}: <a href="{html.escape(u)}" target="_blank" rel="noopener">{html.escape(host)}</a></li>')
out = (page.replace('{{STYLE}}', (src / 'atlas.css').read_text() + '\n' + (src / 'style.css').read_text())
           .replace('{{DATA}}', (src / 'data.js').read_text())
           .replace('{{OPTICS}}', (src / 'optics.js').read_text())
           .replace('{{APP}}', app)
           .replace('{{SOURCES}}', '<ul style="columns:2 300px;padding-left:18px;margin:8px 0 0">' + ''.join(lis) + '</ul>'))
(root / 'index.html').write_text(out)
print('built', len(out), 'bytes,', len(lis), 'sources')
