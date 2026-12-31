/* ---------- compare: side by side, and every telescope on one chart ---------- */
function totalArea(t) { return t.area == null ? null : t.area * (t.twin || 1); }
function surveySpeed(t) { const f = mainField(t), a = t.area; return f && a ? O.etendue(a, f.deg2) : null; }
const survey = t => surveySpeed(t);
function drawCompare() {
  const ts = S.cp.picks.map(id => byId[id]), n = ts.length, pk = $('#cmp-picks'), add = $('#cmp-add'), all = TELS.concat([byId.eye]);
  const opt = (t, on) => `<option value="${t.id}" ${on ? 'selected' : ''}>${esc(t.short)}</option>`;
  add.hidden = n > 3;
  add.innerHTML = '<option value="">Add a telescope</option>' + all.filter(t => !ts.includes(t)).map(t => opt(t)).join('');
  for (const id of ['#cmp-picks', '#cmp-fig']) $(id).closest('.crow').style.setProperty('--n', n);
  $('#cmp-table').style.setProperty('--n', n);
  pk.innerHTML = '<span></span>' + ts.map((t, i) => `<div class="pick"><select data-i="${i}" aria-label="Telescope ${i + 1}">${all.filter(x => x === t || !ts.includes(x)).map(x => opt(x, x === t)).join('')}</select><button class="icon" data-rm="${i}" title="Remove" aria-label="Remove ${esc(t.short)}" ${n <= 2 ? 'disabled' : ''}>✕</button></div>`).join('');
  onSize($('#cmp-fig'), drawCmpFig);
  const withDepth = ts.filter(t => t.depth);
  const common = ['vis', 'nir', 'mir'].find(b => withDepth.length && withDepth.every(t => t.depth[b]));
  const bandFor = t => common || Object.keys(t.depth)[0]; // each in its own light when they share none, and then no winner
  const rows = [
    { k: 'Collecting area', v: totalArea, best: 'max', say: 'collects',  f: t => est(t, 'area') + fmtM2(totalArea(t)), na: 'Varies' },
    { k: 'Sharpest detail', v: t => headline(t).fwhm, best: 'min', say: 'is sharper',  f: t => fmtAngle(headline(t).fwhm) },
    { k: 'Field of view, in full Moons', v: t => mainField(t) ? mainField(t).deg2 : null, best: 'max', say: 'sees more sky',  f: t => fmtMoons(mainField(t).deg2), sub: t => fmtArea2(mainField(t).deg2), na: 'None' },
    { k: 'Survey speed', v: survey, best: 'max', say: 'is faster',  f: t => sig(survey(t), 2) + ' m² deg²', na: 'None' },
    { k: 'Faintest star, 1 hour', v: t => t.depth ? limitFor(t, bandFor(t), 3600) : t.visualLimit || null, best: 'max', bar: false, rank: !!common, f: t => 'mag ' + sig(t.depth ? limitFor(t, bandFor(t), 3600) : t.visualLimit, 3), sub: t => t.depth ? DEPTH_BANDS[bandFor(t)].name.toLowerCase() : 'by eye', na: 'Not in magnitudes' }
  ];
  const row = (label, cells) => `<div class="crow" style="--n:${n}"><span>${label}</span>${cells}</div>`;
  const open = $('#cmp-rows details')?.open || S.lesson >= 0 && LESSONS[S.lesson].more;   // three rows in sight, the rest behind More; a lesson about one of those opens it
  const line = r => {
    const vals = ts.map(r.v), ok = vals.filter(x => x != null), top = ok.length ? Math[r.best](...ok) : null;
    const lead = ts[vals.indexOf(top)];
    return row(r.k, ts.map((t, i) => { const v = vals[i], share = v == null ? 0 : r.best === 'max' ? v / top : top / v;
      // Bars step by tens: each quarter of the track is ten times more
      const bar = v == null ? 0 : Math.max(3, 100 * (1 + Math.log10(share) / 4));
      const ratio = v == null ? 0 : 1 / share, behind = v != null && v !== top && r.say && r.rank !== false && r.bar !== false ? `<small>${ratio < 1.1 ? `About the same as ${esc(lead.short)}` : `${esc(lead.short)} ${r.say === 'collects' ? `collects ${sig(ratio, 2)}× more` : `${r.say.replace('is ', 'is ' + sig(ratio, 2) + '× ').replace('sees', 'sees ' + sig(ratio, 2) + '×')}`}`}</small>` : '';
      return `<div class="cell ${v != null && v === top && r.rank !== false ? 'top' : ''}">${v == null ? `<b class="na">– ${r.na}</b>` : `<b>${r.f(t)}</b>${r.sub ? `<small>${r.sub(t)}</small>` : ''}`}${r.bar === false ? '' : `<div class="meter"><i style="width:${bar}%"></i></div>`}${behind}</div>`; }).join(''));
  };
  if (S.lesson >= 0 && LESSONS[S.lesson].more && S.view === 'compare') { const i = rows.findIndex(r => r.k === 'Survey speed'); rows.unshift(...rows.splice(i, 1)); }
  $('#cmp-rows').innerHTML = rows.slice(0, 3).map(line).join('') + '<p class="scale-note">Bars step by tens: each quarter of a bar is ten times more. <button class="quiet" data-units>What these units mean</button></p>' + `<details class="more"${open ? ' open' : ''}><summary>More</summary>` + rows.slice(3).map(line).join('') +
    row('Catches', ts.map(t => `<div class="cell legend" style="flex-direction:column;align-items:flex-start;gap:2px"><span>${dot(t)}${esc(grp(t).name)}</span><small>${fmtLam(t.lam[0])} to ${fmtLam(t.lam[1])}</small></div>`).join('')) +
    row('Place', ts.map(t => `<div class="cell"><b>${t.plat === 'space' ? 'Space' : 'Ground'}</b>${t.alt ? `<small>${fmtLen(t.alt, 3)} up</small>` : ''}</div>`).join('')) +
    row('Status', ts.map(t => `<div class="cell">${pill(t)}</div>`).join('')) + '</details>';
  drawScatter();
}
// The mirrors themselves, one scale, each above its own column of figures
function drawCmpFig() {
  const box = $('#cmp-fig'), W = box.clientWidth, ts = S.cp.picks.map(id => byId[id]); if (!W) return;
  const gap = 16, colW = (W + gap) / ts.length, plotH = S.lesson >= 0 && LESSONS[S.lesson].more && innerWidth > 760 ? clamp(innerHeight - 580, 110, 300) : 300; // a lesson about a row below keeps that row in sight
  const s = Math.min(plotH / Math.max(0.01, ...ts.map(tallness)), (colW - gap) * 0.96 / Math.max(0.01, ...ts.map(extent)));
  const H = Math.round(Math.max(60, ...ts.map(t => tallness(t) * s))) + 64, y0 = H - 48;
  box.style.height = H + 'px';
  box.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="The mirrors and dishes side by side, to scale"><line x1="0" x2="${W}" y1="${y0}" y2="${y0}" stroke="var(--faint)" stroke-width="1.5"/>` + ts.map((t, i) => {
    const x = colW * i + (colW - gap) / 2, h = t.shape.t === 'globe' ? 52 : Math.max(4, tallness(t) * s);
    return shapeSVG(t, x, y0 - h / 2 - 2, s, true) + txt(x, y0 + 24, t.kind === 'array' ? `one of ${t.dishes} dishes` : sizeLabel(t), { a: 'middle', fs: 13, fill: 'var(--muted)' });
  }).join('') + '</svg>';
}
$('#cmp-picks').addEventListener('change', e => { const s = e.target.closest('select'); if (s) { S.cp.picks[+s.dataset.i] = s.value; drawCompare(); } });
$('#cmp-picks').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b && S.cp.picks.length > 2) { S.cp.picks.splice(+b.dataset.rm, 1); drawCompare(); } });
$('#cmp-add').addEventListener('change', e => { if (e.target.value) { S.cp.picks.push(e.target.value); drawCompare(); } });
function drawScatter() {
  const el = $('#cp-scatter');
  onSize(el, () => {
    const W = Math.max(320, el.clientWidth), narrow = W < 600, H = narrow ? 420 : 480, L = 30, R = 14, top = 16, B = 40;
    const pts = TELS.filter(t => mainField(t)).map(t => ({ t, x: headline(t).fwhm, y: mainField(t).deg2 }));
    const xl = [-5, 4], yl = [-7, 4.5];
    const X = v => L + (Math.log10(v) - xl[0]) / (xl[1] - xl[0]) * (W - L - R);
    const Y = v => top + (yl[1] - Math.log10(v)) / (yl[1] - yl[0]) * (H - top - B);
    let g = '';
    ANGLE_TICKS.forEach(([v, lab], i) => { g += `<line x1="${X(v)}" x2="${X(v)}" y1="${top}" y2="${H - B}" stroke="var(--line)"/>` + (narrow && i % 2 ? '' : txt(X(v), H - B + 16, lab, { a: 'middle', fs: 11, fill: 'var(--muted)' })); });
    for (const [v, lab] of [[1e4, '10,000 deg²'], [100, '100 deg²'], [1, '1 deg²'], [1 / 3600 * 10, '10 arcmin²'], [1 / 3600 / 10, '360 arcsec²'], [1 / 3600 / 3600 * 3.6, '3.6 arcsec²']])
      g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/>` + txt(L + 4, Y(v) - 4, lab, { fs: 11, fill: 'var(--muted)' });
    g += txt(L, H - 6, '← sharper', { fs: 12, fill: 'var(--muted)' }) + txt(W - R, H - 6, 'blurrier →', { fs: 12, fill: 'var(--muted)', a: 'end' });
    g += txt(W - R, top + 12, '↑ wider', { fs: 12, fill: 'var(--muted)', a: 'end' });
    // full Moon reference
    g += `<line x1="${L}" x2="${W - R}" y1="${Y(O.MOON_AREA_DEG2)}" y2="${Y(O.MOON_AREA_DEG2)}" stroke="var(--faint)" stroke-dasharray="4 4"/>` + txt(W - R - 2, Y(O.MOON_AREA_DEG2) - 5, 'one full Moon', { a: 'end', fs: 11.5, fill: 'var(--muted)' });
    // labels with simple collision avoidance
    const placed = [];
    const fits = (x, y, w) => x > L && x + w < W - R && y > top + 8 && y < H - B - 2 && !placed.some(p => x < p.x + p.w && x + w > p.x && Math.abs(y - p.y) < 13) && !pts.some(p => { const px = X(p.x), py = Y(p.y); return px > x - 4 && px < x + w + 4 && Math.abs(py - (y - 4)) < 7; });
    const marks = pts.map(p => { const on = S.cp.picks.includes(p.t.id); return `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${on ? 7 : 5.5}" fill="${gcss(p.t)}" stroke="${on ? 'var(--ink)' : 'var(--bg)'}" stroke-width="${on ? 2 : 1.5}"><title>${esc(p.t.short)}: ${fmtAngle(p.x)}, ${fmtArea2(p.y)}</title></circle>`; }).join('');
    let labs = '';
    for (const p of pts.sort((a, b) => S.cp.picks.includes(b.t.id) - S.cp.picks.includes(a.t.id))) {
      const on = S.cp.picks.includes(p.t.id), w = p.t.short.length * 7 + 6, x = X(p.x), y = Y(p.y);
      for (const [dx, dy, a] of [[9, 4, 'start'], [-9, 4, 'end'], [0, -10, 'middle'], [0, 18, 'middle'], [9, -8, 'start'], [-9, 14, 'end']]) {
        const bx = a === 'start' ? x + dx : a === 'end' ? x + dx - w : x - w / 2;
        if (fits(bx, y + dy, w)) { placed.push({ x: bx, y: y + dy, w }); labs += txt(x + dx, y + dy, p.t.short, { a, fs: 12.5, w: on ? 600 : 400, fill: on ? 'var(--ink)' : 'var(--muted)' }); break; }
      }
    }
    el.innerHTML = svgEl(W, H, g + marks + labs);
  });
}
let cpSeen = false;
RENDER.compare = () => { if (!cpSeen && innerWidth < 600 && S.lesson < 0) S.cp.picks = S.cp.picks.slice(0, 2); cpSeen = true; drawCompare(); };
