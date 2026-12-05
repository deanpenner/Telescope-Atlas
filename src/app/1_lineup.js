/* ---------- lineup: mirrors and dishes to one scale ---------- */
const DOORS = [
  { v: 'lineup', anchor: 'lu-fig', b: 'Size', s: 'How much light does it catch?', icon: '<circle cx="18" cy="38" r="6"/><circle cx="44" cy="34" r="10"/><circle cx="82" cy="29" r="15"/>' },
  { v: 'sharpness', b: 'Sharpness', s: 'How fine a detail can it see?', icon: '<circle cx="26" cy="30" r="12" opacity=".35" fill="#fff" stroke="none"/><circle cx="36" cy="30" r="12" opacity=".35" fill="#fff" stroke="none"/><circle cx="70" cy="30" r="3.2" fill="#fff" stroke="none"/><circle cx="88" cy="30" r="3.2" fill="#fff" stroke="none"/>' },
  { v: 'field', b: 'Field', s: 'How much sky in one shot?', icon: '<rect x="8" y="6" width="94" height="48" rx="2"/><circle cx="34" cy="30" r="11"/><rect x="62" y="20" width="22" height="16"/>' },
  { v: 'depth', b: 'Depth', s: 'How faint can it go?', icon: '<circle cx="18" cy="30" r="5" fill="#fff" stroke="none"/><circle cx="42" cy="30" r="4" fill="#fff" opacity=".7" stroke="none"/><circle cx="62" cy="30" r="3" fill="#fff" opacity=".45" stroke="none"/><circle cx="78" cy="30" r="2.2" fill="#fff" opacity=".28" stroke="none"/><circle cx="92" cy="30" r="1.6" fill="#fff" opacity=".16" stroke="none"/>' },
  { v: 'light', b: 'Light', s: 'Which kind of light?', icon: '<path d="M6 30c6-16 12-16 18 0s12 16 18 0 9-12 13 0 7 9 10 0 5-7 7 0 4 5 6 0 3-4 5 0 3 3 4 0 2-2 3 0"/>' },
  { v: 'light', anchor: 'lt-fig', b: 'Place', s: 'Why the ground, or space?', icon: '<path d="M4 54 30 22 44 38 56 26 82 54Z"/><path d="M18 14c22-14 62-14 86 4" stroke-dasharray="3 3"/><circle cx="96" cy="12" r="3" fill="#fff" stroke="none"/>' }
];
$('#doors').innerHTML = DOORS.map(d => `<a class="door" href="#${d.v}" data-anchor="${d.anchor || ''}"><svg viewBox="0 0 110 60" fill="none" stroke="var(--acc)" stroke-width="1.6" aria-hidden="true">${d.icon.replace(/#fff/g, 'var(--acc)')}</svg><b>${d.b}</b><span>${d.s}</span></a>`).join('');
$('#doors').addEventListener('click', e => {
  const a = e.target.closest('a.door'); if (!a || !a.dataset.anchor) return;
  if (a.getAttribute('href') === '#lineup') { e.preventDefault(); $('#' + a.dataset.anchor).scrollIntoView({ behavior: 'smooth' }); }
  else setTimeout(() => { const el = $('#' + a.dataset.anchor); el && el.scrollIntoView({ behavior: 'smooth' }); }, 60);
});

// Extent of the drawn shape in metres (the widest dimension).
function extent(t) {
  const sh = t.shape;
  if (sh.t === 'gaia') return sh.w;
  if (sh.t === 'square') return sh.w;
  if (sh.t === 'ellipse') return sh.w;
  if (sh.t === 'tess') return sh.d * 2.3;
  if (sh.t === 'fast') return t.Dfull;
  if (sh.t === 'rubin') return sh.outer;
  if (sh.t === 'globe') return 0;
  return t.D;
}
function hexPath(cx, cy, R) {
  let d = '';
  for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; d += (i ? 'L' : 'M') + (cx + R * Math.cos(a)).toFixed(2) + ' ' + (cy + R * Math.sin(a)).toFixed(2); }
  return d + 'Z';
}
function hexGrid(cx, cy, s, flat, keep) {
  const R = flat / Math.sqrt(3); let d = '';
  for (let q = -30; q <= 30; q++) for (let r = -30; r <= 30; r++) {
    const x = 1.5 * R * q, y = flat * (r + q / 2);
    if (keep(x, y, q, r)) d += hexPath(cx + x * s, cy + y * s, R * s * 0.93);
  }
  return d;
}
// One face-on drawing, centred on (cx, cy), at s pixels per metre.
function shapeSVG(t, cx, cy, s, small) {
  const sh = t.shape, c = gcss(t), fill = `fill="${c}" fill-opacity=".85"`;
  const r = (t.D || 0) / 2 * s;
  const tiny = extent(t) * s < 3;
  if (tiny && sh.t !== 'globe') return `<circle cx="${cx}" cy="${cy}" r="2" fill="${c}"/>${small ? '' : `<circle cx="${cx}" cy="${cy}" r="9" fill="none" stroke="${c}" stroke-dasharray="2 2.5"/>`}`;
  switch (sh.t) {
    case 'circle': case 'eye': {
      let g = `<circle cx="${cx}" cy="${cy}" r="${r}" ${fill}/>`;
      if (sh.obs) g += `<circle cx="${cx}" cy="${cy}" r="${r * sh.obs}" fill="var(--bg)"/>`;
      if (sh.spider && r > 8) for (let i = 0; i < sh.spider; i++) { const a = Math.PI * 2 * i / sh.spider + Math.PI / 4; g += `<line x1="${cx + Math.cos(a) * r * sh.obs}" y1="${cy + Math.sin(a) * r * sh.obs}" x2="${cx + Math.cos(a) * r}" y2="${cy + Math.sin(a) * r}" stroke="var(--bg)" stroke-width="1"/>`; }
      return g;
    }
    case 'hex': {
      const d = hexGrid(cx, cy, s, sh.flat, (x, y, q, rr) => { const ring = Math.max(Math.abs(q), Math.abs(rr), Math.abs(q + rr)); return ring <= sh.rings && !(sh.hole && ring === 0); });
      return `<path d="${d}" ${fill}/>`;
    }
    case 'elt': {
      // 798 segments 1.45 m corner to corner (1.256 m flat to flat) in a ring around an 11 m hole
      const flat = 1.256, Rout = 19.4, Rin = 5.3;
      const dd = hexGrid(cx, cy, s, flat, (x, y) => { const q = Math.hypot(x, y); return q <= Rout && q >= Rin; });
      return `<path d="${dd}" ${fill}/>`;
    }
    case 'gmt': {
      const rr = sh.seg / 2 * s, sp = 8.7 * s;
      let g = `<circle cx="${cx}" cy="${cy}" r="${rr}" ${fill}/>`;
      for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; g += `<circle cx="${cx + Math.cos(a) * sp}" cy="${cy + Math.sin(a) * sp}" r="${rr}" ${fill}/>`; }
      return g;
    }
    case 'rubin': {
      const ro2 = sh.outer / 2 * s, ri = sh.inner / 2 * s, r3 = sh.m3 / 2 * s * 0.96;
      return `<circle cx="${cx}" cy="${cy}" r="${(ro2 + ri) / 2}" fill="none" stroke="${c}" stroke-opacity=".85" stroke-width="${ro2 - ri}"/><circle cx="${cx}" cy="${cy}" r="${r3}" fill="${c}" fill-opacity=".4"/><circle cx="${cx}" cy="${cy}" r="${0.6 * s}" fill="var(--bg)"/>`;
    }
    case 'nested':
      return sh.shells.map(d => `<circle cx="${cx}" cy="${cy}" r="${d / 2 * s}" fill="none" stroke="${c}" stroke-width="${Math.max(1.2, 0.035 * s)}"/>`).join('');
    case 'square': {
      const w = sh.w * s; let g = `<rect x="${cx - w / 2}" y="${cy - w / 2}" width="${w}" height="${w}" ${fill}/>`;
      for (let i = 1; i < 4; i++) g += `<line x1="${cx - w / 2 + w * i / 4}" y1="${cy - w / 2}" x2="${cx - w / 2 + w * i / 4}" y2="${cy + w / 2}" stroke="var(--bg)"/><line x1="${cx - w / 2}" y1="${cy - w / 2 + w * i / 4}" x2="${cx + w / 2}" y2="${cy - w / 2 + w * i / 4}" stroke="var(--bg)"/>`;
      return g;
    }
    case 'gaia': {
      const w = sh.w * s, h = sh.h * s, gap = 0.18 * s;
      return `<rect x="${cx - w / 2}" y="${cy - h - gap / 2}" width="${w}" height="${h}" ${fill}/><rect x="${cx - w / 2}" y="${cy + gap / 2}" width="${w}" height="${h}" ${fill}/>`;
    }
    case 'tess': {
      const rr = sh.d / 2 * s, o = sh.d * 0.6 * s;
      return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<circle cx="${cx + a * o}" cy="${cy + b * o}" r="${rr}" ${fill}/>`).join('');
    }
    case 'ellipse': return `<ellipse cx="${cx}" cy="${cy}" rx="${sh.w / 2 * s}" ry="${sh.h / 2 * s}" ${fill}/>`;
    case 'dish': {
      let g = `<circle cx="${cx}" cy="${cy}" r="${r}" ${fill}/>`;
      if (r > 10) for (let i = 0; i < 12; i++) { const a = Math.PI / 6 * i; g += `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * r}" y2="${cy + Math.sin(a) * r}" stroke="var(--bg)" stroke-opacity=".6" stroke-width=".8"/>`; }
      return g;
    }
    case 'fast': {
      const R = t.Dfull / 2 * s;
      return `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${c}" fill-opacity=".22" stroke="${c}" stroke-opacity=".6"/><circle cx="${cx - R * 0.12}" cy="${cy + R * 0.06}" r="${r}" ${fill}/>`;
    }
    case 'globe': {
      const R = small ? 14 : 26;
      return `<g fill="none" stroke="${c}" stroke-width="1.3"><circle cx="${cx}" cy="${cy}" r="${R}" stroke-dasharray="3 3"/><ellipse cx="${cx}" cy="${cy}" rx="${R * 0.45}" ry="${R}"/><line x1="${cx - R}" y1="${cy}" x2="${cx + R}" y2="${cy}"/></g>` +
        [[-0.6, -0.4], [0.2, -0.7], [0.7, 0.1], [-0.2, 0.5], [0.5, 0.6]].map(([a, b]) => `<circle cx="${cx + a * R}" cy="${cy + b * R}" r="2.6" fill="${c}"/>`).join('');
    }
  }
  return '';
}
function person(x, base, s) { // 1.8 m tall
  const h = 1.8 * s;
  if (h < 4) return `<rect x="${x - 0.5}" y="${base - h}" width="1" height="${h}" fill="var(--ink)"/>`;
  return `<g fill="var(--ink)"><circle cx="${x}" cy="${base - h * 0.9}" r="${h * 0.09}"/><rect x="${x - h * 0.1}" y="${base - h * 0.78}" width="${h * 0.2}" height="${h * 0.42}" rx="${h * 0.06}"/><rect x="${x - h * 0.09}" y="${base - h * 0.4}" width="${h * 0.07}" height="${h * 0.4}"/><rect x="${x + h * 0.02}" y="${base - h * 0.4}" width="${h * 0.07}" height="${h * 0.4}"/></g>`;
}
function sizeLabel(t) {
  if (t.shape.t === 'globe') return 'Earth-wide';
  if (t.kind === 'array') return `${fmtLen(t.D, 2)} × ${t.dishes}`;
  if (t.shape.t === 'fast') return `${fmtLen(t.Dfull, 2)} bowl`;
  if (t.shape.t === 'gaia') return `2 × ${fmtLen(t.shape.w, 3)}`;
  if (t.shape.t === 'tess') return `4 × ${fmtLen(t.shape.d, 2)}`;
  if (t.kind === 'tracker') return 'no mirror';
  return (t.twin ? t.twin + ' × ' : '') + fmtLen(t.D, 3);
}

const MAG = 8; // how much the small-mirror row is magnified
function rowSVG(list, s, bigPx) {
  const minSlot = 62, gap = 10, top = 12, H = bigPx + top + 54, cy = top + bigPx / 2;
  let x = 34, items = '';
  for (const t of list) {
    const ext = t.shape.t === 'globe' ? 56 : extent(t) * s;
    const w = Math.max(minSlot, ext), cx = x + w / 2, id = t._ref ? t._ref : t.id;
    const sel = S.lu.sel === id;
    items += `<g class="lu-item" data-id="${id}" tabindex="0" role="button" aria-label="${esc(t.short)}, ${esc(sizeLabel(t))}">` +
      `<rect class="lu-hit" x="${x - 3}" y="2" width="${w + 6}" height="${H - 4}" rx="4" fill="${sel ? 'var(--wash)' : 'transparent'}" stroke="${sel ? 'var(--acc)' : 'none'}"/>` +
      shapeSVG(t, cx, cy, s) +
      txt(cx, H - 30, t._label || t.short, { a: 'middle', fs: 13.5, w: 500 }) +
      txt(cx, H - 13, sizeLabel(t), { a: 'middle', fs: 12, mono: true, fill: 'var(--muted)' }) + '</g>';
    x += w + gap;
  }
  const W = x + 4;
  return { W, H, svg: svgEl(W, H, person(16, cy + 0.9 * s, s) + items) };
}
function sortRow(list) {
  if (S.lu.sort === 'year') return list.sort((a, b) => (a.year || 0) - (b.year || 0));
  return list.sort((a, b) => extent(a) - extent(b));
}
function drawLineup() {
  const mirror = S.lu.kind === 'mirror';
  let html = '', hint = '';
  if (mirror) {
    const all = T.filter(t => !['array', 'dish'].includes(t.kind));
    const big = sortRow(all.filter(t => extent(t) >= 5).concat([Object.assign({}, byId.hubble, { _ref: 'hubble', _label: 'Hubble' })]));
    const small = sortRow(all.filter(t => extent(t) < 5));
    const sB = 200 / 39.3, A = rowSVG(big, sB, 200), B = rowSVG(small, sB * MAG, 2.4 * sB * MAG);
    html = A.svg + `<p class="label" style="margin:14px 0 4px">The smaller mirrors, drawn ${MAG} times bigger (Hubble appears in both rows)</p>` + B.svg;
    $('#lu-fig').style.width = Math.max(A.W, B.W) + 'px';
    hint = `Top row: ${sig(sB, 2)} pixels per metre. The black figure at the left of each row is a person, 1.8 m tall. Dashed rings mark openings too small to see even when magnified: your eye’s 7 mm pupil, a backyard telescope at the top scale.`;
  } else {
    const list = sortRow(T.filter(t => ['array', 'dish'].includes(t.kind)).concat([Object.assign({}, byId.elt, { _ref: 'elt', _label: 'ELT, for scale' })]));
    const g = list.findIndex(t => t.shape.t === 'globe'); if (g >= 0 && S.lu.sort === 'size') list.push(list.splice(g, 1)[0]);
    const s = 250 / 500, A = rowSVG(list, s, 250);
    html = A.svg; $('#lu-fig').style.width = A.W + 'px';
    hint = `Drawn at ${sig(s, 2)} pixels per metre, with a person at the left. Arrays show one dish; the number after × is how many. The Event Horizon Telescope is not to scale: its dishes are spread across the planet.`;
  }
  $('#lu-fig').innerHTML = html;
  $('#lu-hint').textContent = hint;
  $('#lu-lead').textContent = mirror
    ? `From your eye’s 7 mm pupil to the ELT’s 39 m mirror. Collecting area grows with the square of the width, so the ELT will gather about ${sig(byId.elt.area / byId.eye.area / 1e6, 2)} million times more light than your eye. Tap any mirror.`
    : `Radio waves are millions of times longer than visible light, so radio dishes must be huge to see any detail. Arrays get around that by spreading many dishes across kilometres. Tap any dish.`;
}
function legend() {
  return GROUPS.map(g => `<span><i class="chip-dot" style="background:${g.css}"></i>${g.name}</span>`).join('');
}
$('#lu-legend').innerHTML = legend();
$('#lu-fig').addEventListener('click', e => { const g = e.target.closest('.lu-item'); if (g) { S.lu.sel = g.dataset.id; drawLineup(); drawDetail(); } });
$('#lu-fig').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.lu-item')) { e.preventDefault(); S.lu.sel = e.target.closest('.lu-item').dataset.id; drawLineup(); drawDetail(); const el = $(`.lu-item[data-id="${S.lu.sel}"]`); el && el.focus(); } });
opts('lu-kind', () => S.lu.kind, v => { S.lu.kind = v; if (v === 'radio' && !['array', 'dish'].includes(byId[S.lu.sel].kind)) S.lu.sel = 'alma'; if (v === 'mirror' && ['array', 'dish'].includes(byId[S.lu.sel].kind)) S.lu.sel = 'jwst'; drawLineup(); drawDetail(); });
opts('lu-sort', () => S.lu.sort, v => { S.lu.sort = v; drawLineup(); });

/* small pictures for the detail card */
function miniField(t) {
  const f = mainField(t);
  if (!f) return `<p class="cap">${t.id === 'eht' ? 'It maps one tiny object at a time, a few millionths of a degree across.' : 'Your eye takes in a huge sweep of sky, but sees sharply only in the middle few degrees.'}</p>`;
  const W = 260, H = 130, moonDeg = O.MOON_DIAM_DEG;
  const fw = f.w || f.d || Math.sqrt(f.deg2), fh = f.h || f.d || Math.sqrt(f.deg2);
  const span = Math.max(moonDeg * 1.25, fw * 1.15, fh * 1.15);
  const k = Math.min((W - 20) / span, (H - 20) / span);
  const cx = W / 2, cy = H / 2;
  let fp = footprint(f, cx, cy, k, 'var(--acc)', 1.6);
  const mr = moonDeg / 2 * k;
  const g = `<rect width="${W}" height="${H}" rx="3" fill="var(--sky)"/><circle cx="${cx}" cy="${cy}" r="${Math.max(mr, 0.8)}" fill="#c9ccd3" fill-opacity=".85"/>${fp}`;
  const n = O.fullMoons(f.deg2);
  const cap = n >= 1 ? `${f.inst}: ${fmtArea2(f.deg2)}, about ${sig(n, 2)} full Moons.` : `${f.inst}: ${fmtArea2(f.deg2)}, ${sig(1 / n, 2)} of them would fit in the full Moon.`;
  return svgEl(W, H, g) + `<p class="cap">${esc(cap)}</p>`;
}
// Draw a camera footprint centred at (cx, cy), k pixels per degree.
function footprint(f, cx, cy, k, col, sw) {
  const st = `fill="none" stroke="${col}" stroke-width="${sw || 1.4}"`;
  const rect = (x, y, w, h) => `<rect x="${(cx + x * k).toFixed(2)}" y="${(cy + y * k).toFixed(2)}" width="${Math.max(w * k, 0.6).toFixed(2)}" height="${Math.max(h * k, 0.6).toFixed(2)}" ${st}/>`;
  switch (f.shape) {
    case 'rect': return rect(-f.w / 2, -f.h / 2, f.w, f.h);
    case 'pair': return rect(-f.w - f.gap / 2, -f.h / 2, f.w, f.h) + rect(f.gap / 2, -f.h / 2, f.w, f.h);
    case 'circle': return `<circle cx="${cx}" cy="${cy}" r="${Math.max(f.d / 2 * k, 0.6)}" ${st}/>`;
    case 'tess': return [0, 1, 2, 3].map(i => rect(-12, -48 + 24 * i, 24, 24)).join('');
    case 'roman': { // 18 detectors in a 6 x 3 arc, each 0.125°
      let g = ''; const d = 0.125, gx = 0.012, gy = 0.01;
      for (let col = 0; col < 6; col++) for (let row = 0; row < 3; row++) {
        const x = (col - 3) * (d + gx) + gx / 2, arc = Math.abs(col - 2.5) * 0.018;
        g += rect(x, (row - 1.5) * (d + gy) + arc, d, d);
      }
      return g;
    }
    case 'rubin': { // 21 rafts of 3 x 3 CCDs in a 5 x 5 grid without corners
      let g = ''; const r = 0.7;
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        if ((i === 0 || i === 4) && (j === 0 || j === 4)) continue;
        g += rect((i - 2.5) * r + 0.01, (j - 2.5) * r + 0.01, r - 0.02, r - 0.02);
      }
      return g;
    }
    case 'fast': {
      let g = ''; const b = f.beam, sp = b * 2.05;
      const pts = [[0, 0]];
      for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; pts.push([Math.cos(a) * sp, Math.sin(a) * sp]); }
      for (let i = 0; i < 12; i++) { const a = Math.PI / 6 * i, rr = i % 2 ? sp * Math.sqrt(3) : sp * 2; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      for (const [x, y] of pts) g += `<circle cx="${cx + x * k}" cy="${cy + y * k}" r="${Math.max(b / 2 * k, 0.5)}" ${st}/>`;
      return g;
    }
  }
  return '';
}
function miniSpectrum(t, W) {
  W = W || 300; const H = 46, lo = -18, hi = 1.3;
  const X = l => (Math.log10(l) - lo) / (hi - lo) * W;
  let g = '';
  for (const b of BANDS) {
    const col = b.id === 'uv' ? 'var(--b-xray)' : b.id === 'ir' ? 'var(--b-ir)' : b.id === 'vis' ? 'var(--b-vis)' : b.id === 'gamma' ? 'var(--b-gamma)' : b.id === 'xray' ? 'var(--b-xray)' : 'var(--b-radio)';
    g += `<rect x="${X(b.from)}" y="18" width="${X(b.to) - X(b.from)}" height="6" fill="${col}" opacity="${b.id === 'uv' ? 0.35 : 0.55}"/>`;
  }
  const x0 = X(t.lam[0]), x1 = Math.max(X(t.lam[1]), x0 + 3);
  g += `<rect x="${x0}" y="12" width="${x1 - x0}" height="18" rx="2" fill="none" stroke="var(--ink)" stroke-width="1.6"/>`;
  g += txt(0, 44, 'gamma rays', { fs: 11, fill: 'var(--muted)' }) + txt(X(5.5e-7), 44, 'visible', { fs: 11, fill: 'var(--muted)', a: 'middle' }) + txt(W, 44, 'radio', { fs: 11, fill: 'var(--muted)', a: 'end' });
  return svgEl(W, H, g);
}

function drawDetail() {
  const t = byId[S.lu.sel]; if (!t) return;
  const h = headline(t), moonM = O.sizeAtMoon(h.fwhm), f = mainField(t);
  const areaTxt = t.area == null ? 'Not one number: the dishes differ in size' :
    `${fmtM2(t.area)}${t.twin ? ' each' : ''}${est(t, 'area')}${t.areaNote ? ` <span class="why">(${esc(t.areaNote)})</span>` : ''}` +
    (t.id !== 'eye' ? `<br><span class="why">${sig(t.area / byId.eye.area, 2)} times your eye${t.twin ? ', per telescope' : ''}</span>` : '');
  const rows = [
    ['Mirror or dish', `${esc(sizeLabel(t))}. ${esc(t.mirror)}.`],
    ['Collecting area', areaTxt],
    ['Light it catches', `${fmtLam(t.lam[0])} to ${fmtLam(t.lam[1])} <span class="why">(${esc(grp(t).name.toLowerCase())})</span>`],
    ['Sharpest detail', `${fmtAngle(h.fwhm)} at ${fmtLam(t.lamRef)} <span class="why">(${esc(LIMIT_WORDS[h.limit] || h.limit)})</span>${est(t, 'res')}`],
    ['Field of view', f ? `${fmtArea2(f.deg2)} <span class="why">(${esc(f.inst)})</span>${f.est ? ` <span class="est" title="${esc(f.est)}">≈</span>` : ''}` : '<span class="why">No camera field: see the note on the right</span>'],
    ['Where', esc(placeLine(t))],
    ['Status', `${esc(statusWord(t))}${t.year ? ', ' + esc(t.yearText || yearLine(t)) : ''}. <span class="why">${esc(t.statusNote)}</span>`]
  ];
  if (t.cost) rows.push(['Cost', esc(t.cost)]);
  if (t.published && t.published.length) rows.push(['Depth, published', t.published.map(esc).join('<br>')]);
  if (t.famous && t.famous.length) rows.push(['Known for', t.famous.map(esc).join('<br>')]);
  const src = (t.src || []).map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">${i + 1}</a>`).join(', ');
  const moonTxt = t.kind === 'eye' ? 'about 110 km on the Moon' : fmtLen(moonM, 2) + ' on the Moon';
  $('#lu-detail').innerHTML = `
    <div>
      <h3>${esc(t.name)}</h3>
      <p class="meta">${esc(t.op)}</p>
      <p class="diff">${esc(t.diff)}</p>
      <table class="sheet stack"><tbody>${rows.map(([k, v]) => `<tr><td style="width:150px">${k}</td><td>${v}</td></tr>`).join('')}</tbody></table>
      <p class="note">Sources: ${src || 'see the list at the foot of the page'}.</p>
      <div class="jump"><a href="#sharpness" data-tel="${t.id}" data-go="sh">See its sharpness</a><a href="#field" data-tel="${t.id}" data-go="fd">See its field</a><a href="#compare" data-tel="${t.id}" data-go="cp">Compare it</a></div>
    </div>
    <div class="minis">
      <div class="mini"><h4>Its field of view, against the full Moon</h4>${miniField(t)}</div>
      <div class="mini"><h4>Its sharpest detail, if it looked at the Moon</h4><div class="big">${moonTxt}</div>
        <p class="cap">${moonM <= 9.4 ? 'Fine enough to pick out an Apollo landing stage, 9.4 m across with its legs. In practice, no telescope looks at the Moon in this light and with this setup, so treat it as a ruler.' : 'An Apollo landing stage is 9.4 m across with its legs, far too small for this.'} ${t.group !== 'vis' && t.group !== 'ir' ? 'Its own kind of light, not visible light, sets this number.' : ''}</p></div>
      <div class="mini"><h4>The light it catches</h4>${miniSpectrum(t)}</div>
    </div>`;
}
$('#lu-detail').addEventListener('click', e => {
  const a = e.target.closest('a[data-go]'); if (!a) return;
  const id = a.dataset.tel, g = a.dataset.go;
  if (g === 'sh') { S.sh.b = id; if (S.sh.a === id) S.sh.a = id === 'hubble' ? 'jwst' : 'hubble'; S.sh.lam = clamp(byId[id].lamRef, 1e-18, 10); S.sh.target = pickTarget(id); }
  if (g === 'fd') { if (!S.fd.picks.includes(id)) S.fd.picks.push(id); S.fd.zoomTo = id; }
  if (g === 'cp') { if (!S.cp.picks.includes(id)) { S.cp.picks.push(id); if (S.cp.picks.length > 4) S.cp.picks.shift(); } }
});
RENDER.lineup = () => { drawLineup(); drawDetail(); };
