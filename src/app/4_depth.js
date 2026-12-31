/* ---------- depth: how faint, and how long ---------- */
const DEPTH_TELS = T.filter(t => t.depth || t.visualLimit);
const T_LO = 1, T_HI = 30 * 86400, FIELD_AS = 24; // exposure range (s), picture width (arcsec)
const bandsOf = t => t.visualLimit ? ['vis'] : Object.keys(t.depth);
function dParams(t, band) { const b = DEPTH_BANDS[band]; return O.depthParams(t, b.lam, b.R, { kit: t.depth[band] }); }
function limitFor(t, band, secs) { return t.visualLimit ? t.visualLimit : O.limitingMag(dParams(t, band), secs, 5); }
// A deep-field catalogue: galaxies and a few stars, magnitudes from 20 to 31.5 following number counts.
const CAT = (() => {
  const r = rng(21), out = [];
  for (let m = 19; m < 31.5; m += 0.25) {
    const perDeg2 = Math.pow(10, 0.31 * (m - 19)) * 2600 * 0.25 * (m > 28 ? Math.pow(10, -0.12 * (m - 28)) : 1);
    let n = perDeg2 * (FIELD_AS / 3600) ** 2;
    while (n > 0) { if (r() < n) { const star = r() < Math.max(0.02, 0.5 - (m - 19) * 0.06);
      out.push({ x: r() * FIELD_AS, y: r() * FIELD_AS, m: m + r() * 0.25, re: star ? 0 : clamp(0.9 - (m - 19) * 0.065, 0.08, 0.9) * (0.6 + r() * 0.8), q: 0.4 + r() * 0.6, pa: r() * Math.PI, star }); } n -= 1; }
  }
  return out;
})();
const NOISE = (() => { const r = rng(99), a = new Float32Array(N * N); for (let i = 0; i < a.length; i += 2) { const u = Math.max(r(), 1e-9), v = r(); const m = Math.sqrt(-2 * Math.log(u)); a[i] = m * Math.cos(6.2832 * v); a[i + 1] = m * Math.sin(6.2832 * v); } return a; })();
function drawDeepField() {
  const t = byId[S.dp.tel], band = S.dp.band, cv = $('#dp-canvas');
  const px = FIELD_AS / N;
  const img = new Float32Array(N * N);
  let fwhm, n0, skyPix, rnPix = 0, secs = S.dp.t;
  if (t.visualLimit) { // eyes and eyepieces: a fixed threshold, no adding up over time
    fwhm = t.id === 'eye' ? 60 : 1.2; secs = 0.1;
    const lim = t.visualLimit; n0 = 1; skyPix = 1;
    // draw only what is brighter than the eye's limit, as plain dots
    for (const s of CAT) if (s.m < lim) { const i = Math.floor(s.x / px), j = Math.floor(s.y / px); img[j * N + i] += 5; }
    paint(cv, gaussBlur(img, 1.2), 'deep');
    return { lim, eye: true };
  }
  const p = dParams(t, band);
  fwhm = p.fwhm; n0 = O.photonRate(0, p.R) * p.area * p.eta;
  skyPix = n0 * Math.pow(10, -0.4 * p.sky) * px * px;
  const reads = Math.max(1, Math.ceil(secs / p.sub));
  // sources: smooth profiles drawn at full resolution, then blurred by the telescope
  for (const s of CAT) {
    const F = n0 * Math.pow(10, -0.4 * s.m) * secs;
    if (s.re === 0) { const i = Math.floor(s.x / px), j = Math.floor(s.y / px); if (i >= 0 && j >= 0 && i < N && j < N) img[j * N + i] += F; continue; }
    const re = s.re, R = Math.ceil(re * 4 / px), ci = s.x / px, cj = s.y / px, c = Math.cos(s.pa), sn = Math.sin(s.pa);
    let tot = 0; const idx = [], val = [];
    for (let j = Math.max(0, Math.floor(cj - R)); j <= Math.min(N - 1, Math.ceil(cj + R)); j++) for (let i = Math.max(0, Math.floor(ci - R)); i <= Math.min(N - 1, Math.ceil(ci + R)); i++) {
      const dx = (i + 0.5 - ci) * px, dy = (j + 0.5 - cj) * px, u = dx * c + dy * sn, v = (-dx * sn + dy * c) / s.q;
      const w = Math.exp(-1.68 * Math.hypot(u, v) / re); idx.push(j * N + i); val.push(w); tot += w;
    }
    for (let k = 0; k < idx.length; k++) img[idx[k]] += F * val[k] / (tot || 1);
  }
  const blurred = gaussBlur(img, fwhm / 2.3548 / px);
  // add sky and noise, then show signal-to-noise per pixel
  const skyE = skyPix * secs, rn2 = (p.rn || 0) ** 2 * reads * (px * px) / (p.pix ? p.pix * p.pix : px * px);
  const out = new Float32Array(N * N), sig0 = Math.sqrt(skyE + rn2) || 1;
  for (let k = 0; k < N * N; k++) { const e = blurred[k] + skyE; out[k] = (blurred[k] + NOISE[k] * Math.sqrt(e + rn2)) / sig0; }
  paint(cv, out, 'snr');
  return { lim: O.limitingMag(p, secs, 5), p };
}
function drawDepth() {
  telOptions($('#dp-tel'), DEPTH_TELS, S.dp.tel);
  const t = byId[S.dp.tel];
  if (!bandsOf(t).includes(S.dp.band)) S.dp.band = bandsOf(t)[0];
  for (const b of $$('#dp-band button')) { b.hidden = !bandsOf(t).includes(b.dataset.v); b.setAttribute('aria-pressed', String(b.dataset.v === S.dp.band)); }
  const tIn = $('#dp-t'); tIn.disabled = !!t.visualLimit;
  tIn.value = logPos(S.dp.t, T_LO, T_HI);
  $('#dp-t-v').textContent = t.visualLimit ? 'a glance' : fmtTime(S.dp.t);
  const r = drawDeepField();
  const lim = r.lim, shown = CAT.filter(s => s.m < lim).length;
  const candle = 28.74;
  $('#dp-lim').textContent = sig(lim, 3);
  const items = [['Found in this patch', `${shown} of ${CAT.length}`]];
  if (!t.visualLimit) {
    const p = r.p, tc = O.timeToReach(p, candle, 5);
    items.push(['Photons an hour from a magnitude 25 galaxy', sig(O.photonRate(25, p.R) * p.area * p.eta * 3600, 2)]);
    items.push(['Time to spot a candle on the Moon', isFinite(tc) ? fmtTime(tc) : 'never']);
  } else items.push(['Light collected, against your eye', t.id === 'eye' ? '1×' : sig(byId.backyard.area / byId.eye.area, 3) + '×']);
  $('#dp-read').innerHTML = items.map(([k, v]) => wide(k, v)).join('');
  drawDepthChart(); drawMagLadder(lim); drawWhy();
}
function drawDepthChart() {
  const el = $('#dp-chart'), band = S.dp.band;
  const others = ['hubble', 'jwst', 'keck', 'rubin', 'euclid', 'elt'].filter(id => byId[id].depth && byId[id].depth[band]);
  const ids = [S.dp.tel].concat(others.filter(i => i !== S.dp.tel)).filter(id => byId[id].depth && byId[id].depth[band]).slice(0, 5);
  onSize(el, () => {
    const W = Math.max(300, el.clientWidth), H = 260, L = 44, R = 96, top = 12, B = 34;
    const lx = s => L + (Math.log10(s) - 0) / (Math.log10(T_HI)) * (W - L - R);
    const all = ids.map(id => ({ id, pts: [] }));
    let lo = 99, hi = 0;
    for (const s of all) for (let e = 0; e <= Math.log10(T_HI); e += 0.1) { const m = limitFor(byId[s.id], band, Math.pow(10, e)); s.pts.push([Math.pow(10, e), m]); lo = Math.min(lo, m); hi = Math.max(hi, m); }
    lo = Math.floor(lo); hi = Math.ceil(hi);
    const y = m => top + (hi - m) / (hi - lo) * (H - top - B);
    let g = '';
    for (let m = lo; m <= hi; m += (hi - lo > 12 ? 4 : 2)) g += `<line x1="${L}" x2="${W - R}" y1="${y(m)}" y2="${y(m)}" stroke="var(--line)"/>` + txt(L - 6, y(m) + 4, String(m), { a: 'end', fs: 11.5, fill: 'var(--muted)' });
    for (const [s, lab] of [[1, '1 s'], [60, '1 min'], [3600, '1 h'], [86400, '1 day'], [86400 * 30, '30 days']]) g += txt(lx(s), H - 12, lab, { a: 'middle', fs: 11.5, fill: 'var(--muted)' });
    const labels = [];
    for (const s of all) {
      const t = byId[s.id], sel = s.id === S.dp.tel;
      g += `<polyline points="${s.pts.map(([a, m]) => lx(a).toFixed(1) + ',' + y(m).toFixed(1)).join(' ')}" fill="none" stroke="${sel ? 'var(--acc)' : 'var(--faint)'}" stroke-width="${sel ? 2.4 : 1.6}"/>`;
      labels.push({ y: y(s.pts[s.pts.length - 1][1]), name: t.short, sel });
    }
    labels.sort((a, b) => a.y - b.y); for (let i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 15) labels[i].y = labels[i - 1].y + 15;
    for (const l of labels) g += txt(W - R + 6, l.y + 4, l.name, { fs: 12.5, w: l.sel ? 600 : 400, fill: l.sel ? 'var(--acc-text)' : 'var(--muted)' });
    const cur = limitFor(byId[S.dp.tel], band, S.dp.t);
    if (!byId[S.dp.tel].visualLimit) g += `<circle cx="${lx(S.dp.t)}" cy="${y(cur)}" r="5" fill="var(--acc)" stroke="var(--bg)" stroke-width="2"/>`;
    g += txt(L - 30, 10, 'mag', { fs: 11, fill: 'var(--muted)' });
    el.innerHTML = svgEl(W, H, g);
  });
}
function drawMagLadder(lim) {
  const el = $('#dp-ladder');
  onSize(el, () => {
    const W = Math.max(300, el.clientWidth), H = 440, x0 = 44, top = 14, bot = 14;
    // the bright end (Sun to Sirius) gets a third of the height, the faint end, where telescopes work, two thirds
    const split = 0, k1 = (H - top - bot) * 0.3 / 28, k2 = (H - top - bot) * 0.7 / 33;
    const y = m => m < split ? top + (m + 28) * k1 : top + 28 * k1 + (m - split) * k2;
    let g = `<line x1="${x0}" x2="${x0}" y1="${y(-28)}" y2="${y(33)}" stroke="var(--rule)" stroke-width="1.5"/>`;
    for (const m of [-25, -15, -5, 0, 5, 10, 15, 20, 25, 30]) g += `<line x1="${x0 - 5}" x2="${x0}" y1="${y(m)}" y2="${y(m)}" stroke="var(--rule)"/>` + txt(x0 - 9, y(m) + 4, String(m).replace('-', '−'), { a: 'end', fs: 11.5, fill: 'var(--muted)' });
    // labels: keep 16 px apart, pushing down then back up from the bottom
    const items = MAG_LADDER.map(o => ({ o, y: y(o.m) }));
    for (let i = 1; i < items.length; i++) items[i].y = Math.max(items[i].y, items[i - 1].y + 16);
    items[items.length - 1].y = Math.min(items[items.length - 1].y, H - 4);
    for (let i = items.length - 2; i >= 0; i--) items[i].y = Math.min(items[i].y, items[i + 1].y - 16);
    for (const it of items) g += `<line x1="${x0}" x2="${x0 + 14}" y1="${y(it.o.m)}" y2="${it.y}" stroke="var(--faint)"/>` + txt(x0 + 18, it.y + 4, `${it.o.name}, ${String(sig(it.o.m, 3)).replace('-', '−')}`, { fs: 13 }).replace('<text ', '<text stroke="var(--paper)" stroke-width="5" paint-order="stroke" stroke-linejoin="round" ');
    const clearX = yy => Math.max(x0, ...items.filter(it => Math.abs(it.y - 4 - yy) < 10).map(it => x0 + 18 + (`${it.o.name}, ${sig(it.o.m, 3)}`).length * 7.2 + 8));
    const yl = Math.min(y(lim), H - bot), lab = `${byId[S.dp.tel].short} reaches ${sig(lim, 3)}`;
    const band = `<rect x="${x0}" y="${yl}" width="${W - x0}" height="${H - yl}" fill="var(--wash)"/><line x1="${clearX(yl)}" x2="${W}" y1="${yl}" y2="${yl}" stroke="var(--acc)" stroke-width="1.6" stroke-dasharray="5 4"/>`;
    // the limit's label goes above or below its line, wherever no name is in the way
    const lw = lab.length * 7.2, hits = ly => items.some(it => Math.abs(it.y - ly) < 15 && x0 + 18 + (it.o.name.length + 6) * 7 > W - 2 - lw);
    const ly = [yl - 6, yl + 17, yl - 22, yl + 33].find(v => v < H - 2 && !hits(v)) || yl - 6;
    g += `<path d="M${x0 - 2} ${yl}l-9 -6v12z" fill="var(--acc)"/>` + `<rect x="${W - 6 - lw}" y="${ly - 12}" width="${lw + 6}" height="16" fill="var(--paper)" opacity=".85"/>` + txt(W - 2, ly, lab, { a: 'end', fs: 12.5, w: 600, fill: 'var(--acc-text)' });
    el.innerHTML = svgEl(W, H, band + g);
  });
}
function drawWhy() {
  const a = byId.keck, b = byId.hubble, band = 'nir';
  const pa = dParams(a, band), pb = dParams(b, band), h = 3600;
  const ma = O.limitingMag(pa, h, 5), mb = O.limitingMag(pb, h, 5);
  $('#dp-why').innerHTML = `<h2 class="sh">Small in space beats big on the ground</h2>
    <table class="sheet"><thead><tr><th>1 hour, near infrared</th><th class="r">Keck, 10 m</th><th class="r">Hubble, 2.4 m</th></tr></thead><tbody>
        <tr><td>Collecting area</td><td class="r num">${fmtM2(pa.area)}</td><td class="r num">${fmtM2(pb.area)}</td></tr>
    <tr><td>Sky glow, against Hubble’s</td><td class="r num">${sig(Math.pow(10, 0.4 * (pb.sky - pa.sky)), 2)}×</td><td class="r num">1×</td></tr>
    <tr><td>Width of a star’s image</td><td class="r num">${fmtAngle(pa.fwhm)}</td><td class="r num">${fmtAngle(pb.fwhm)}</td></tr>
    <tr><td><b>Faintest star</b></td><td class="r num">${sig(ma, 3)}</td><td class="r num">${sig(mb, 3)}</td></tr></tbody></table>`;
}
function drawTrust() {
  const rows = CALIB.map(c => { const t = byId[c.tel] || { id: c.tel, plat: 'ground', kind: 'mirror', D: 8.2, area: c.area, seeing: 0.61 };
    const band = c.lam < 1e-6 ? 'vis' : c.lam < 3e-6 ? 'nir' : 'mir';
    const p = O.depthParams(t, c.lam, c.R, { kit: (t.depth && t.depth[band]) || {}, sky: c.sky, fwhm: c.fwhm, area: c.area, pix: c.pix });
    const m = O.limitingMag(p, c.t, c.snr); return { c, m, d: m - c.pub }; });
  const mean = rows.reduce((a, r) => a + Math.abs(r.d), 0) / rows.length;
  $('#dp-trust-body').innerHTML = `<p>The model weighs a star’s light against the sky glow inside its blurred image and the camera’s own noise, and finds the faintest star that stands five times above the noise. It uses each telescope’s collecting area, image size, sky and read-out noise.</p>
    <p>One number is calibrated: ${Math.round(O.ETA * 100)}% of the light survives the mirrors, filter and detector, for every telescope. Against published depths it is off by ${sig(mean, 2)} magnitudes on average.</p>
    <div class="table-wrap"><table class="sheet" style="margin-top:10px"><thead><tr><th>Published depth</th><th class="r">Exposure</th><th class="r">Model</th><th class="r">Published</th><th class="r">Off by</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td><a href="${esc(r.c.src)}" target="_blank" rel="noopener">${esc(r.c.label)}</a> <span class="why">${r.c.snr}σ${r.c.note ? ', ' + esc(r.c.note) : ''}</span></td><td class="r num">${fmtTime(r.c.t)}</td><td class="r num">${r.m.toFixed(1)}</td><td class="r num">${r.c.pub.toFixed(1)}</td><td class="r num">${(r.d >= 0 ? '+' : '') + r.d.toFixed(1)}</td></tr>`).join('')}</tbody></table></div>`;
}
$('#dp-tel').addEventListener('change', e => { S.dp.tel = e.target.value; drawDepth(); });
$('#dp-band').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; S.dp.band = b.dataset.v; drawDepth(); });
$('#dp-t').addEventListener('input', e => { S.dp.t = logVal(+e.target.value, T_LO, T_HI); drawDepth(); });
RENDER.depth = () => { drawDepth(); drawTrust(); };
