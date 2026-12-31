/* ---------- lineup: mirrors and dishes to one scale ---------- */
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
  const sh = t.shape, c = gcss(t), fill = `fill="${c}" fill-opacity="1"`;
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
      return `<circle cx="${cx}" cy="${cy}" r="${(ro2 + ri) / 2}" fill="none" stroke="${c}"  stroke-width="${ro2 - ri}"/><circle cx="${cx}" cy="${cy}" r="${r3}" fill="${c}" fill-opacity=".4"/><circle cx="${cx}" cy="${cy}" r="${0.6 * s}" fill="var(--bg)"/>`;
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

// Three pictures, each at its own scale, with every mirror standing on one ground line
const KINDS = {
  large: { step: 10, list: () => T.filter(t => !['array', 'dish'].includes(t.kind) && (extent(t) >= 5 || t.id === 'hubble')) },
  small: { step: 0.5, list: () => T.filter(t => !['array', 'dish'].includes(t.kind) && extent(t) < 5) },
  radio: { step: 100, list: () => T.filter(t => ['array', 'dish'].includes(t.kind) || t.id === 'elt') }
};
const kindOf = t => ['array', 'dish'].includes(t.kind) ? 'radio' : extent(t) >= 5 ? 'large' : 'small';
const tallness = t => t.shape.t === 'gaia' ? 1.18 : t.shape.t === 'ellipse' ? t.shape.h : extent(t);
function sortRow(list) {
  if (S.lu.sort === 'year') return list.sort((a, b) => (a.year || 0) - (b.year || 0));
  return list.sort((a, b) => (a.shape.t === 'globe') - (b.shape.t === 'globe') || extent(b) - extent(a));
}
function drawLineup() {
  const box = $('#lu-scroll'), bw = box.clientWidth; if (!bw) return;
  const kind = KINDS[S.lu.kind], list = sortRow(kind.list()), narrow = bw < 720;
  // The row always tries to fit the column. If even the smallest slots will not fit, it scrolls, with a faded edge.
  const fitSlot = narrow ? 30 : 70, gapFit = narrow ? 2 : 16;
  const need = list.length * (fitSlot + gapFit) + (narrow ? 36 : 90);
  const gap = need <= bw ? gapFit : narrow ? 4 : 16, minSlot = need <= bw ? fitSlot : narrow ? 40 : 70;
  const top = 16, bottom = narrow ? 92 : 56;
  const slots = s => list.map(t => Math.max(minSlot, t.shape.t === 'globe' ? (narrow ? 34 : 60) : extent(t) * s) + gap);
  const total = s => slots(s).reduce((a, b) => a + b, 0) + (narrow ? 36 : 90);
  const maxTall = Math.max(...list.map(tallness));
  const boxTop = box.getBoundingClientRect().top + scrollY;
  let plotH = narrow ? 200 : clamp(innerHeight - boxTop - 300, innerHeight < 800 ? 150 : 190, innerWidth >= 1600 ? 600 : 480) - top - bottom;
  let s = narrow ? (bw * 0.9) / maxTall : plotH / maxTall;
  const floorS = (narrow ? (need <= bw ? 60 : 110) : 100) / maxTall; // the tallest one is never drawn shorter than this
  if (total(s) > bw) { let lo = floorS, hi = s; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (total(m) <= bw) lo = m; else hi = m; } s = Math.max(lo, floorS); }
  const scrolls = total(s) > bw + 1;
  plotH = Math.max(40, maxTall * s) + 6;
  const H = top + plotH + bottom; box.style.height = H + 'px';
  const u = S.units === 'us' ? 3.28084 : 1;
  const y0 = top + plotH, W = Math.max(bw, total(s) + (scrolls ? 32 : 0)), sl = slots(s), maxM = plotH / s;
  const step = (() => { const raw = maxM * u / clamp(Math.floor(plotH / 36), 2, 6), p = Math.pow(10, Math.floor(Math.log10(raw))); return [1, 2, 2.5, 5, 10].map(m => m * p).find(v => v >= raw) / u; })();
  let x = (W - total(s)) / 2 + (scrolls ? (narrow ? 36 : 90) : 0), g = '';
  for (let m = 0; m <= maxM + 1e-6; m += step) g += `<line x1="0" x2="${W}" y1="${y0 - m * s}" y2="${y0 - m * s}" stroke="var(--line)" ${m ? 'stroke-dasharray="2 5"' : ''}/>`;
  let items = '';
  list.forEach((t, i) => {
    const cx = x + sl[i] / 2, sel = S.lu.sel === t.id, globe = t.shape.t === 'globe';
    const h = globe ? (narrow ? 30 : 52) : Math.max(tallness(t) * s, 4);
    const ly = y0 + 24 + (narrow && i % 2 ? 36 : 0);
    items += `<g class="lu-item${sel ? ' on' : ''}" data-id="${t.id}" tabindex="0" role="button" aria-pressed="${sel}" aria-label="${esc(t.short)}, ${esc(sizeLabel(t))}">` +
      `<rect class="hit" x="${x + 2}" y="${top - 10}" width="${sl[i] - 4}" height="${plotH + bottom}" fill="transparent"/>` +
      `<rect class="band" x="${x + 2}" y="${Math.max(top - 10, y0 - h - 14)}" width="${sl[i] - 4}" height="${y0 + 6 - Math.max(top - 10, y0 - h - 14)}" rx="8"/>` +
      `<g class="shape">${shapeSVG(t, cx, y0 - h / 2, s, true)}</g>` +
      (narrow && i % 2 ? `<line x1="${cx}" x2="${cx}" y1="${y0 + 4}" y2="${ly - 14}" stroke="var(--line)"/>` : '') +
      txt(cx, ly, t.short, { a: 'middle', fs: 13, w: sel ? 600 : 400, fill: sel ? 'var(--ink)' : 'var(--muted)' }) +
      txt(cx, ly + 16, S.lu.kind === 'radio' && kindOf(t) !== 'radio' ? 'for scale' : sizeLabel(t), { a: 'middle', fs: 12, fill: 'var(--muted)' }) +
      (sel ? `<rect x="${cx - 16}" y="${ly + 24}" width="32" height="2" fill="var(--ink)"/>` : '') + '</g>';
    x += sl[i];
  });
  const px = scrolls ? (narrow ? 18 : 45) : x + (narrow ? 18 : 45);
  const pEnd = narrow && !scrolls, pStart = narrow && scrolls; items += person(px, y0, s) + txt(pEnd ? W - 2 : pStart ? 2 : px, y0 + 24 + (narrow && list.length % 2 ? 36 : 0), narrow ? 'Person' : 'A person', { a: pEnd ? 'end' : pStart ? 'start' : 'middle', fs: 13, fill: 'var(--muted)' });
  box.innerHTML = `<svg width="${W}" height="${H}" class="lu-dim" role="img" aria-label="Mirrors and dishes drawn to one scale, with a person for size">${g}<line x1="0" x2="${W}" y1="${y0}" y2="${y0}" stroke="var(--faint)" stroke-width="1.5"/>${items}</svg>`;
  let ax = '';
  for (let m = 0; m <= maxM + 1e-6; m += step) ax += txt(narrow ? 26 : 38, y0 - m * s + 4, String(Math.round(m * u * 10) / 10), { a: 'end', fs: 12, fill: 'var(--muted)' });
  $('#lu-axis').innerHTML = `<svg width="${narrow ? 32 : 44}" height="${H}" aria-hidden="true">${ax}${txt(narrow ? 26 : 38, y0 + 24, u === 1 ? 'm' : 'ft', { a: 'end', fs: 12, fill: 'var(--muted)' })}</svg>`;
  $('.lineup .scrollhint')?.remove();
  box.parentElement.classList.toggle('fade-r', scrolls);
  // a scrolling row keeps the chosen telescope in sight
  if (scrolls) { const on = $('.lu-item.on', box); if (S.lesson === 0 && S.view === 'lineup') box.scrollLeft = W - bw; else if (on) { const r = on.getBBox(); box.scrollLeft = clamp(r.x + r.width / 2 - bw / 2, 0, W - bw); } }
  $('#lu-scroll').setAttribute('aria-label', narrow ? 'Telescope lineup' : 'Telescope lineup, scrolls sideways when it is wider than the page');
}
function legend(list) {
  const has = new Set((list || T).map(t => t.group));
  return GROUPS.filter(g => has.has(g.id)).map(g => `<span><i style="background:${g.css}"></i>${g.name}</span>`).join('');
}
for (const b of $$('#lu-kind button')) $('.ct', b).textContent = KINDS[b.dataset.v].list().filter(t => kindOf(t) === b.dataset.v).length;
function pickTel(id) { S.lu.sel = id; drawLineup(); drawDetail(); }
$('#lu-scroll').addEventListener('click', e => { const g = e.target.closest('.lu-item'); if (g) pickTel(g.dataset.id); });
$('#lu-scroll').addEventListener('keydown', e => { const g = e.target.closest('.lu-item'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const id = g.dataset.id; pickTel(id); const el = $(`.lu-item[data-id="${id}"]`); el && el.focus(); } });
const paintKind = opts('lu-kind', () => S.lu.kind, v => { S.lu.kind = v; if (!KINDS[v].list().some(t => t.id === S.lu.sel)) S.lu.sel = { large: 'jwst', small: 'hubble', radio: 'alma' }[v]; RENDER.lineup(); });
$('#lu-sort').addEventListener('change', e => { S.lu.sort = e.target.value; drawLineup(); });

/* small pictures for the detail card */
function miniField(t, Wd) {
  const f = mainField(t);
  if (!f) return '';
  const W = Math.round(Wd || 420), H = Math.round(clamp(W * 0.56, 190, 300)), moonDeg = O.MOON_DIAM_DEG;
  const fw = f.w || f.d || Math.sqrt(f.deg2), fh = f.h || f.d || Math.sqrt(f.deg2);
  const span = Math.max(moonDeg * 1.4, fw * 1.2, fh * 1.2);
  const k = Math.min((W - 24) / span, (H - 48) / span);
  const cx = W / 2, cy = H / 2 - 8;
  const fp = footprint(f, cx, cy, k, 'var(--mark)', 2);
  const mr = moonDeg / 2 * k, small = Math.max(fw, fh) * k < 14;
  let g = `<rect width="${W}" height="${H}" rx="8" fill="var(--sky)"/><circle cx="${cx}" cy="${cy}" r="${Math.max(mr, 0.8)}" fill="#c9ccd3" fill-opacity=".85"/>${fp}`;
  if (small) g += `<circle cx="${cx}" cy="${cy}" r="11" fill="none" stroke="var(--mark)" stroke-width="1.6" stroke-dasharray="3 3"/>`;
  const tw = s => s.length * 7.6, fits = tw(f.inst) + tw('Full Moon for size') + 52 < W;
  g += `<text x="14" y="${H - 14}" font-size="14" fill="#c9d3e2" style="stroke:none">${esc(f.inst)}</text><text x="${W - 14}" y="${fits ? H - 14 : 26}" font-size="14" fill="#9aa6b8" text-anchor="end" style="stroke:none">Full Moon for size</text>`;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t.short)}’s field of view beside the full Moon">${g}</svg>`;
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
function miniSpectrum(t, Wd) {
  const W = Math.round(Wd || 420), H = 150, lo = -18, hi = 1.3, L = 6, R = 6;
  const X = l => L + (Math.log10(l) - lo) / (hi - lo) * (W - L - R);
  const col = id => id === 'uv' ? 'var(--b-xray)' : id === 'radio' ? 'var(--b-radio)' : `var(--b-${id})`;
  const short = { gamma: 'Gamma', xray: 'X-ray', uv: 'UV', vis: 'Visible', ir: 'Infrared', radio: 'Radio' };
  let g = '';
  const y = 52, h = 28;
  const cid = 'msp' + t.id;
  g += `<clipPath id="${cid}"><rect x="${L}" y="${y}" width="${W - L - R}" height="${h}" rx="4"/></clipPath>`;
  BANDS.forEach((b, i) => {
    const x0 = X(b.from), x1 = X(b.to), inside = t.lam[1] > b.from && t.lam[0] < b.to;
    g += `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="${col(b.id)}" opacity="${inside ? 0.9 : 0.22}" clip-path="url(#${cid})"/>`;
    const mid = (Math.max(x0, L) + Math.min(x1, W - R)) / 2, low = b.id === 'uv' || b.id === 'vis';
    g += txt(mid, low ? y + h + (b.id === 'uv' ? 18 : 35) : y + h + 18, short[b.id], { a: 'middle', fs: 14, fill: inside ? 'var(--ink)' : 'var(--muted)', w: inside ? 500 : 400 });
    if (low) g += `<line x1="${mid}" x2="${mid}" y1="${y + h + 2}" y2="${y + h + (b.id === 'uv' ? 6 : 23)}" stroke="var(--line)"/>`;
  });
  const x0 = X(t.lam[0]), x1 = Math.max(X(t.lam[1]), x0 + 3);
  g += `<path d="M${x0} ${y - 8}V${y - 14}H${x1}V${y - 8}" fill="none" stroke="var(--ink)" stroke-width="1.5"/>`;
  const lab = `${fmtLam(t.lam[0])} to ${fmtLam(t.lam[1])}`, hw = lab.length * 4.4 + 4;
  const mx = clamp((x0 + x1) / 2, L + hw, W - R - hw);
  g += txt(mx, y - 22, lab, { a: 'middle', fs: 15, fill: 'var(--ink)' });
  g += txt(L, H - 6, 'Shorter waves', { fs: 14, fill: 'var(--muted)' }) + txt(W - R, H - 6, 'Longer waves', { fs: 14, fill: 'var(--muted)', a: 'end' });
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="The light ${esc(t.short)} catches">${g}</svg>`;
}

// One row of the data sheet: where this telescope sits among all of them, on a log scale, better to the right
function factRow(label, t, val, text, better, ends) {
  const v = val(t); if (v == null) return `<div class="fact"><span>${label}</span><b class="na">${text}</b></div>`;
  const all = TELS.concat(TELS.includes(t) ? [] : [t]).map(val).filter(x => x != null), sgn = better === 'min' ? -1 : 1;
  const l = all.map(x => sgn * Math.log10(x)), lo = Math.min(...l), hi = Math.max(...l), at = x => ((sgn * Math.log10(x) - lo) / (hi - lo) * 100).toFixed(1) + '%';
  const rank = all.filter(x => sgn * x > sgn * v).length + 1, ord = rank + (rank > 3 && rank < 21 ? 'th' : ['th', 'st', 'nd', 'rd'][rank % 10] || 'th');
  return `<div class="fact"><span>${label}</span><b>${text}</b>${ends ? `<div class="strip-ends" aria-hidden="true"><span>${ends ? ends[0] : ''}</span><span>${ends ? ends[1] : ''}</span></div>` : ''}<div class="strip" title="Every telescope on a stepped scale, each tick one telescope">${all.map(x => `<i style="left:${at(x)}"></i>`).join('')}<b style="left:${at(v)}"></b></div><small>${ord} of ${all.length}</small></div>`;
}
const firstLine = s => { const m = s.match(/^.*?[.:;](?= )/); return m && m[0].length > 28 ? m[0].replace(/[:;]$/, '.') : s; };
function drawDetail() {
  const t = byId[S.lu.sel]; if (!t) return;
  const h = headline(t), f = mainField(t), field = f ? '<div class="mini-fig" data-mini="field"></div>' : '';
  const src = (t.src || []).map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">${i + 1}</a>`).join(', ');
  const more = [['Light', `${fmtLam(t.lam[0])} to ${fmtLam(t.lam[1])}`], ['Mirror or dish', esc(t.mirror)], ['Where', esc(placeLine(t))], ['Status', `${t.year ? esc(t.yearText || yearLine(t)).replace(/^./, c => c.toUpperCase()) + '. ' : ''}${esc(t.statusNote)}`]];
  if (t.cost) more.push(['Cost', esc(t.cost)]);
  if (t.published && t.published.length) more.push(['Published depth', t.published.map(esc).join('<br>')]);
  if (t.famous && t.famous.length) more.push(['Known for', t.famous.map(esc).join('<br>')]);
  if (src) more.push(['Sources', src]);
  $('#lu-detail').innerHTML = `
    <div class="lu-sum">
    <div class="panel detail">
      <h2>${esc(t.name)}</h2>
      <div class="meta">${pill(t)}<span class="mk">${esc(t.op)}</span></div>
      <p class="blurb">${esc(firstLine(t.diff))}</p>
    </div>
      <div class="figures">
        ${factRow('Collecting area', t, x => x.area == null ? null : totalArea(x), t.area == null ? '– Dishes differ in size' : est(t, 'area') + fmtM2(totalArea(t)), 'max')}
        ${factRow('Sharpest detail', t, x => headline(x).fwhm, est(t, 'res') + fmtAngle(h.fwhm), 'min')}
        ${factRow(f ? `Field of view, ${fmtArea2(f.deg2)}` : 'Field of view', t, x => mainField(x) ? mainField(x).deg2 : null, f ? (f.est ? `<span class="est" title="${esc(f.est)}">≈</span> ` : '') + fmtMoons(f.deg2) : '– One small target at a time', 'max')}
      </div>
      <p class="units-hint lu-units"><button class="quiet" data-units>What these units mean</button></p>
      <div class="row-acts"><button class="btn" data-go="cp" aria-label="Compare ${esc(t.short)}">Compare<span class="lw"> ${esc(t.short)}</span></button><button class="btn" data-go="sh" aria-label="Test its sharpness"><span class="lw">Test its sharpness</span><span class="sw">Sharpness</span></button>${f ? '<button class="btn" data-go="fd" aria-label="Show its field"><span class="lw">Show its field</span><span class="sw">Field</span></button>' : ''}</div>
    </div>
    <div class="panel">
      <div class="minis">${field ? `<div><p class="mini-title">What it sees at once</p>${field}</div>` : ''}<div><p class="mini-title">The light it catches</p><div class="mini-fig" data-mini="spec"></div></div></div>
      <details class="more"><summary>More</summary><p class="${firstLine(t.diff) !== t.diff ? '' : 'short-only'}">${esc(t.diff)}</p><div class="facts text" style="margin-top:12px">${more.map(([k, v]) => wide(k, v)).join('')}</div></details>
    </div>`;
  drawMinis(t);
}
function drawMinis(t) {
  for (const el of document.querySelectorAll('#lu-detail .mini-fig')) {
    let last = 0;
    onSize(el, () => { const w = el.clientWidth; if (!w || w === last) return; last = w; el.innerHTML = el.dataset.mini === 'field' ? miniField(t, w) : miniSpectrum(t, w); });
  }
}
$('#lu-detail').addEventListener('click', e => {
  const a = e.target.closest('button[data-go]'); if (!a) return;
  const id = S.lu.sel, g = a.dataset.go;
  if (g === 'sh') { S.sh.b = id; if (S.sh.a === id) S.sh.a = id === 'hubble' ? 'jwst' : 'hubble'; S.sh.lam = clamp(byId[id].lamRef, 1e-18, 10); S.sh.target = pickTarget(id); go('sharpness'); }
  if (g === 'fd') { if (!S.fd.picks.includes(id)) S.fd.picks.push(id); S.fd.zoomTo = id; go('field'); }
  if (g === 'cp') { if (!S.cp.picks.includes(id)) { S.cp.picks.push(id); if (S.cp.picks.length > 4) S.cp.picks.shift(); } go('compare'); }
});
RENDER.lineup = () => {
  if (!KINDS[S.lu.kind].list().some(t => t.id === S.lu.sel)) S.lu.kind = kindOf(byId[S.lu.sel]);
  paintKind(); $('#lu-sort').value = S.lu.sort; $('#lu-legend').innerHTML = legend(KINDS[S.lu.kind].list());
  $('#lu-note').textContent = S.lu.kind === 'radio' ? 'At this scale a person is too small to see. The Event Horizon Telescope links dishes across the Earth, so it is drawn as a symbol.' : '';
  $('#lu-start').hidden = S.lesson >= 0;
  const n = store.get('lesson', 0); $('#lu-start').textContent = n > 0 ? `Resume lesson ${n + 1}` : 'Start the lessons';
  onSize($('#lu-scroll'), drawLineup); drawDetail();
};
