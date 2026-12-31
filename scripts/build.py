"""Join the small source files into one self-contained page: index.html."""
import html, json, pathlib, re, subprocess, sys, urllib.parse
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
    # Name the page each link opens, not only its site
    parts = [x for x in urllib.parse.urlparse(u).path.split('/') if x]
    page_name = urllib.parse.unquote(parts[-1]) if parts else ''
    page_name = re.sub(r'\.(html?|php|pdf|aspx?)$', '', page_name)
    page_name = (page_name.replace('_', ' ') if '_' in page_name else page_name.replace('-', ' ')).strip()
    page_name = page_name[:1].upper() + page_name[1:]
    page_name = re.sub(r'(\w)039s\b', r"\1's", page_name)
    page_name = re.sub(r'\b[Nn]asas\b', "NASA's", page_name)
    page_name = re.sub(r'\b[Nn]asa\b', 'NASA', page_name)
    page_name = re.sub(r'\bromans\b', "Roman's", page_name)
    page_name = re.sub(r'\bnancy grace roman\b', 'Nancy Grace Roman', page_name)
    page_name = re.sub(r'\b[Cc]hina\b', 'China', page_name)
    page_name = re.sub(r"China's fast", "China's FAST", page_name)
    if re.fullmatch(r'[Tt]able\d+ \d+', page_name): page_name = 'Fermi technical specifications'
    if not page_name or page_name.isdigit() or len(page_name) < 3 or re.fullmatch(r'[0-9a-f]{8,}', page_name): page_name = ''
    link = f'{host}, {page_name}' if page_name else host
    lis.append(f'<li>{html.escape(name)}: <a href="{html.escape(u)}" target="_blank" rel="noopener">{html.escape(link)}</a></li>')
out = (page.replace('{{STYLE}}', (src / 'atlas.css').read_text() + '\n' + (src / 'style.css').read_text())
           .replace('{{DATA}}', (src / 'data.js').read_text())
           .replace('{{OPTICS}}', (src / 'optics.js').read_text())
           .replace('{{APP}}', app)
           .replace('{{SOURCES}}', '<ul style="columns:2 300px;padding-left:18px;margin:8px 0 0">' + ''.join(lis) + '</ul>'))
# --clean: the published copy carries no code comments
if '--clean' in sys.argv:
    def strip_js(code):
        r = subprocess.run(['terser', '--comments', 'false', '-b', '--ecma', '2020'], input=code, capture_output=True, text=True, check=True)
        return r.stdout
    out = re.sub(r'(<style>)(.*?)(</style>)', lambda m: m.group(1) + re.sub(r'/\*.*?\*/', '', m.group(2), flags=re.S) + m.group(3), out, flags=re.S)
    out = re.sub(r'(<script>)(.*?)(</script>)', lambda m: m.group(1) + strip_js(m.group(2)) + m.group(3), out, flags=re.S)
(root / 'index.html').write_text(out)
print('built', len(out), 'bytes,', len(lis), 'sources')
