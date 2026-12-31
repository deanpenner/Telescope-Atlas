/* ---------- sharpness: the same target through two telescopes ---------- */
const N = 300; // simulated image size in pixels
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function besselJ1(x) { // rational approximation (Numerical Recipes)
  const ax = Math.abs(x);
  if (ax < 8) {
    const y = x * x;
    const a = x * (72362614232.0 + y * (-7895059235.0 + y * (242396853.1 + y * (-2972611.439 + y * (15704.48260 + y * (-30.16036606))))));
    const b = 144725228442.0 + y * (2300535178.0 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y))));
    return a / b;
  }
  const z = 8 / ax, y = z * z, xx = ax - 2.356194491;
  const p = 1 + y * (0.183105e-2 + y * (-0.3516396496e-4 + y * (0.2457520174e-5 + y * (-0.240337019e-6))));
  const q = 0.04687499995 + y * (-0.2002690873e-3 + y * (0.8449199096e-5 + y * (-0.88228987e-6 + y * 0.105787412e-6)));
  const ans = Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * p - z * Math.sin(xx) * q);
  return x < 0 ? -ans : ans;
}
const airy = x => { if (Math.abs(x) < 1e-6) return 1; const v = 2 * besselJ1(x) / x; return v * v; };

/* Truth scenes, each N x N, with their width in arcsec. */
const SCENES = {};
function sceneMoon() { // a 1.5 km patch of lunar surface, lit from the left
  const W = 1500, px = W / N, img = new Float32Array(N * N), r = rng(7);
  for (let i = 0; i < N * N; i++) img[i] = 0.5 + (r() - 0.5) * 0.06;
  const craters = [];
  for (let k = 0; k < 900; k++) { const D = 6 / Math.sqrt(1 - r() * 0.985); if (D > 420) continue; craters.push([r() * W, r() * W, D]); }
  for (const [x, y, D] of [[260, 300, 380], [1150, 420, 260], [520, 1180, 310], [1240, 1210, 170], [880, 860, 120], [380, 760, 90], [980, 210, 70]]) craters.push([x, y, D]);
  craters.sort((a, b) => b[2] - a[2]);
  for (const [x, y, D] of craters) {
    const R = D / 2, x0 = Math.max(0, Math.floor((x - R * 1.3) / px)), x1 = Math.min(N - 1, Math.ceil((x + R * 1.3) / px));
    const y0 = Math.max(0, Math.floor((y - R * 1.3) / px)), y1 = Math.min(N - 1, Math.ceil((y + R * 1.3) / px));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const dx = (i + 0.5) * px - x, dy = (j + 0.5) * px - y, d = Math.hypot(dx, dy) / R;
      if (d < 1) img[j * N + i] += -0.22 * (1 - d * d) + 0.38 * (dx / R) * (1 - d * d * 0.5);
      else if (d < 1.3) img[j * N + i] += 0.1 * (1.3 - d) / 0.3 * (dx < 0 ? 1.4 : 0.7);
    }
  }
  // the lander: a bright 4 m body with legs and a long shadow, at the centre
  const c = N / 2;
  for (let j = 0; j <= 1; j++) for (let i = 0; i <= 1; i++) img[(c + j) * N + c + i] = 0.95;
  for (let i = 2; i < 9; i++) img[c * N + c + i] = 0.18;
  return { img, width: 1500 / 384.4e6 * O.ARCSEC, note: 'a 1.5 km patch of the Moon, with a lander at the centre (simulated)', marker: true };
}
function sceneGalaxy() { // a spiral galaxy about 2.4″ across, like one at redshift 1
  const W = 3.2, px = W / N, img = new Float32Array(N * N), r = rng(11);
  const knots = []; for (let k = 0; k < 70; k++) { const rr = 0.15 + r() * 1.05, arm = r() < 0.5 ? 0 : Math.PI; const a = arm + Math.log(rr / 0.15) * 2.3 + (r() - 0.5) * 0.5; knots.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.72, 0.4 + r()]); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) * px - W / 2, y = ((j + 0.5) * px - W / 2) / 0.72;
    const R = Math.hypot(x, y), th = Math.atan2(y, x);
    const arms = 0.5 + 0.5 * Math.cos(2 * (th - Math.log(Math.max(R, 0.05) / 0.15) * 2.3));
    img[j * N + i] = Math.exp(-R / 0.38) * (0.35 + 0.9 * arms) + 1.6 * Math.exp(-R * R / 0.012);
  }
  for (const [x, y, b] of knots) { const i = Math.round((x + W / 2) / px), j = Math.round((y + W / 2) / px); for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const k = (j + dj) * N + i + di; if (k >= 0 && k < N * N) img[k] += b * (di || dj ? 0.35 : 1); } }
  return { img, width: W, note: 'a spiral galaxy about 2.4″ across, like one 8 billion light-years away (simulated)' };
}
function sceneBH() { // a ring 42 µas across, brighter on the bottom, like M87*
  const W = 150e-6, px = W / N, img = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) * px - W / 2, y = (j + 0.5) * px - W / 2, R = Math.hypot(x, y), th = Math.atan2(y, x);
    img[j * N + i] = Math.exp(-((R - 21e-6) ** 2) / (2 * (3.2e-6) ** 2)) * (1 + 0.7 * Math.sin(th));
  }
  return { img, width: W, note: 'a glowing ring 42 millionths of an arcsecond across, like the one around M87’s black hole (simulated)' };
}
function getScene(k) { if (!SCENES[k]) SCENES[k] = k === 'moon' ? sceneMoon() : k === 'galaxy' ? sceneGalaxy() : sceneBH(); return SCENES[k]; }

/* Separable Gaussian blur, three box passes, edges clamped. */
function boxesForGauss(sigma) {
  const wIdeal = Math.sqrt(12 * sigma * sigma / 3 + 1); let wl = Math.floor(wIdeal); if (wl % 2 === 0) wl--;
  const m = Math.round((12 * sigma * sigma - 3 * wl * wl - 12 * wl - 9) / (-4 * wl - 4));
  return [0, 1, 2].map(i => (i < m ? wl : wl + 2));
}
function boxPass(src, dst, r, horiz) {
  const norm = 1 / (2 * r + 1);
  for (let a = 0; a < N; a++) {
    const at = b => horiz ? src[a * N + clamp(b, 0, N - 1)] : src[clamp(b, 0, N - 1) * N + a];
    let acc = 0; for (let b = -r; b <= r; b++) acc += at(b);
    for (let b = 0; b < N; b++) {
      if (horiz) dst[a * N + b] = acc * norm; else dst[b * N + a] = acc * norm;
      acc += at(b + r + 1) - at(b - r);
    }
  }
}
function gaussBlur(img, sigmaPx) {
  const out = Float32Array.from(img);
  if (sigmaPx < 0.35) return out;
  if (sigmaPx > N * 4) { let m = 0; for (const v of img) m += v; return out.fill(m / img.length); }
  const tmp = new Float32Array(N * N);
  for (const w of boxesForGauss(sigmaPx)) { const r = (w - 1) / 2; boxPass(out, tmp, r, true); boxPass(tmp, out, r, false); }
  return out;
}
// Point-spread image of a star at (x, y) arcsec offsets, added into `img`.
function addStar(img, field, x0, y0, q, t, lam, amp) {
  const px = field / N, lamD = q.core / 1.029, airyCore = q.limit === 'diffraction' || q.limit === 'adaptive optics' || q.limit === 'partly corrected air';
  const sc = q.core / 2.3548, sh = q.halo / 2.3548, S = q.strehl;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const dx = (i + 0.5) * px - field / 2 - x0, dy = (j + 0.5) * px - field / 2 - y0, r = Math.hypot(dx, dy);
    let v;
    if (q.limit === 'air' || q.limit === 'eye') v = Math.exp(-r * r / (2 * sh * sh)) / (sh * sh);
    else if (airyCore && t.kind === 'mirror') {
      const core = airy(Math.PI * r / lamD) / (1.273 * lamD * lamD);
      v = S >= 0.999 ? core : S * core + (1 - S) * Math.exp(-r * r / (2 * sh * sh)) / (2 * Math.PI * sh * sh);
    } else v = Math.exp(-r * r / (2 * sc * sc)) / (sc * sc);
    img[j * N + i] += amp * v;
  }
}
function paint(canvas, img, mode, overlay) {
  if (mode === 'snr' || mode === 'deep') return paintSnr(canvas, img, mode);
  const ctx = canvas.getContext('2d'), id = ctx.createImageData(N, N);
  let max = 0, mean = 0; for (const v of img) { if (v > max) max = v; mean += v; } mean /= img.length;
  const d = id.data;
  for (let k = 0; k < N * N; k++) {
    let v;
    if (mode === 'moon') v = clamp(img[k], 0, 1);
    else { v = img[k] / (max || 1); v = Math.asinh(v * 12) / Math.asinh(12); }
    const g = Math.round(v * 255);
    d[k * 4] = mode === 'bh' ? Math.min(255, g * 1.08) : g; d[k * 4 + 1] = mode === 'bh' ? g * 0.86 : g; d[k * 4 + 2] = mode === 'bh' ? g * 0.62 : Math.min(255, g * 1.04); d[k * 4 + 3] = 255;
  }
  canvas.width = N; canvas.height = N; ctx.putImageData(id, 0, 0);
  if (overlay) overlay(ctx);
}
// Signal-to-noise images: noise sits at a dark grey floor, real sources rise above it.
function paintSnr(canvas, img, mode) {
  canvas.width = N; canvas.height = N;
  const ctx = canvas.getContext('2d'), id = ctx.createImageData(N, N), d = id.data;
  for (let k = 0; k < N * N; k++) {
    const v = mode === 'snr' ? clamp(Math.asinh(Math.max(img[k] + 0.4, 0) * 0.55) / Math.asinh(14), 0, 1) : clamp(img[k], 0, 1);
    const g = Math.round(v * 255); d[k * 4] = g; d[k * 4 + 1] = g; d[k * 4 + 2] = Math.min(255, g + 8); d[k * 4 + 3] = 255;
  }
  ctx.putImageData(id, 0, 0);
}
// When the blur is far wider than the picture, say so on the image itself.
function cvMsg(canvas, html, kind) {
  let w = canvas.parentElement;
  if (!w.classList.contains('cv-wrap')) { w = document.createElement('div'); w.className = 'cv-wrap'; canvas.replaceWith(w); w.append(canvas); }
  let m = w.querySelector('.cv-msg');
  if (!m) { m = document.createElement('div'); m.className = 'cv-msg'; w.append(m); }
  m.hidden = !html; m.dataset.kind = kind || ''; m.innerHTML = html ? `<span>${html}</span>` : '';
}
function smudgeNote(canvas, fwhm, field) {
  if (fwhm < field * 2.5) { cvMsg(canvas, null); return; }
  cvMsg(canvas, `All one smudge: the blur is ${sig(fwhm / field, 2)} times wider than this picture`, 'smudge');
}
function blocked(canvas, lines) {
  canvas.width = N; canvas.height = N;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#0b1019'; ctx.fillRect(0, 0, N, N);
  cvMsg(canvas, lines.map(esc).join(' '), 'block');
}

// the band each preset stands for, so the switch always shows where the slider is
const lamBand = l => l < 1e-8 ? 'X-ray' : l < 3.8e-7 ? '' : l < 7.5e-7 ? 'Visible' : l < 1e-3 ? 'Infrared' : l < 1e-2 ? 'Millimetre' : 'Radio';
const LAM_PRESETS = [['X-ray', 1e-9], ['Visible', 5.5e-7], ['Infrared', 2.2e-6], ['Millimetre', 1.3e-3], ['Radio', 0.21]];
const LAM_LO = 1e-10, LAM_HI = 1;
function pickTarget(id) { return id === 'eht' ? 'bh' : 'double'; }
function shQ(t) { return iq(t, S.sh.lam, { air: S.sh.air, ao: S.sh.ao }); }

function renderPane(which) {
  const t = byId[S.sh[which]], canvas = $('#sh-c' + which), cap = $('#sh-cap' + which);
  const lam = S.sh.lam;
  if (!seesLam(t, lam)) {
    blocked(canvas, [`${t.short} can’t catch`, `${fmtLam(lam)} light.`, `It sees ${fmtLam(t.lam[0])} to ${fmtLam(t.lam[1])}.`]);
    cap.innerHTML = `<b>–</b><span>wrong light</span>`;
    return null;
  }
  const q = shQ(t);
  let field, img, mode = S.sh.target, overlay = null;
  if (mode === 'double') {
    field = S.sh.field; img = new Float32Array(N * N);
    addStar(img, field, -S.sh.sep / 2, 0, q, t, lam, 1); addStar(img, field, S.sh.sep / 2, 0, q, t, lam, 1);
  } else {
    const sc = getScene(mode); field = sc.width;
    const px = field / N;
    if (q.strehl > 0 && q.strehl < 0.999 && q.halo > q.core * 1.01) {
      const a = gaussBlur(sc.img, q.core / 2.3548 / px), b = gaussBlur(sc.img, q.halo / 2.3548 / px);
      img = new Float32Array(N * N); for (let k = 0; k < img.length; k++) img[k] = q.strehl * a[k] + (1 - q.strehl) * b[k];
    } else img = gaussBlur(sc.img, q.fwhm / 2.3548 / px);
    if (sc.marker) overlay = ctx => { ctx.strokeStyle = 'rgba(232,180,80,.9)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(N / 2 + 1, N / 2, 12, 0, Math.PI * 2); ctx.stroke(); };
  }
  paint(canvas, img, mode, overlay);
  smudgeNote(canvas, q.fwhm, field);
  cap.innerHTML = `<b>${fmtAngle(q.fwhm)}</b><span>${esc(LIMIT_WORDS[q.limit] || q.limit)}</span>`;
  return { t, q, field };
}
function drawSharp() {
  // both pictures share one width: wide enough for the pair and for the bigger blur
  const blurs = ['a', 'b'].map(w => byId[S.sh[w]]).filter(t => seesLam(t, S.sh.lam)).map(t => shQ(t).fwhm);
  S.sh.field = Math.max(S.sh.sep * 5, Math.min(Math.max(0, ...blurs) * 3, S.sh.sep * 60));
  telOptions($('#sh-a'), TELS.concat([byId.eye]), S.sh.a); telOptions($('#sh-b'), TELS.concat([byId.eye]), S.sh.b);
  $('#sh-lam').value = logPos(clamp(S.sh.lam, LAM_LO, LAM_HI), LAM_LO, LAM_HI);
  $('#sh-lam-v').textContent = fmtLam(S.sh.lam);
  $('#sh-sep-row').hidden = S.sh.target !== 'double';
  $('#sh-sep').value = logPos(S.sh.sep, 1e-5, 200);
  $('#sh-sep-v').textContent = fmtAngle(S.sh.sep);
  paintTarget(); paintAir(); paintAo();
  const A = renderPane('a'), B = renderPane('b');
  for (const b of $$('#sh-lamp button')) { b.setAttribute('aria-pressed', String(lamBand(S.sh.lam) === b.textContent)); const l = +b.dataset.v, none = !seesLam(byId[S.sh.a], l) && !seesLam(byId[S.sh.b], l); b.disabled = none; b.title = none ? 'Neither telescope catches this light' : ''; }
  const off = $$('#sh-lamp button:disabled').map(b => b.textContent); $('#sh-lamp-note').hidden = !off.length; const low = off.map(x => x === 'X-ray' ? x : x.toLowerCase()); $('#sh-lamp-note').textContent = off.length ? `Neither telescope sees ${low.length > 1 ? low.slice(0, -1).join(', ') + ' or ' + low[low.length - 1] : low[0]} light. Pick another telescope to try ${off.length > 1 ? 'them' : 'it'}.` : '';
  const field = (A || B) ? (A || B).field : null;
  const cols = [A, B].map((r, i) => r ? r : { t: byId[S.sh[i ? 'b' : 'a']], q: null });
  const cell = (r, f) => r.q ? f(r) : '–';
  $('#sh-read').innerHTML = `<table class="sheet"><thead><tr><th></th><th class="r">${esc(cols[0].t.short)}</th><th class="r">${esc(cols[1].t.short)}</th></tr></thead><tbody>
    <tr><td>Smallest thing on the Moon</td>${cols.map(r => `<td class="r num">${cell(r, r => fmtLen(O.sizeAtMoon(r.q.fwhm), 2))}</td>`).join('')}</tr>
    <tr><td>Can see a coin from</td>${cols.map(r => `<td class="r num">${cell(r, r => fmtLen(O.coinDistance(r.q.fwhm), 2))}</td>`).join('')}</tr>
    ${field ? `<tr><td>Width of each picture</td><td class="num both" colspan="2">${fmtAngle(field)}, both</td></tr>` : ''}
    </tbody></table>${S.sh.target === 'moon' ? '<p class="note">Dashed ring: the Apollo lander.</p>' : ''}`;
  $('#sh-formula').innerHTML = cols.map(r => `<p>${formulaFor(r)}</p>`).join('');
}
function formulaFor(r) {
  const t = r.t, lam = S.sh.lam;
  if (!r.q) return `${esc(t.short)}: cannot see ${fmtLam(lam)}.`;
  const q = r.q;
  if (t.kind === 'array') return `${esc(t.short)}: 1.2 × ${fmtLam(lam)} ÷ ${fmtLen(t.baseline_km * 1000, 3)} between the farthest dishes = ${fmtAngle(q.fwhm)}`;
  if (t.kind === 'eye') return `Eye: the retina limits it to about 1′ (1.03 × λ ÷ 7 mm would be ${fmtAngle(O.fwhmDiff(lam, 0.007))})`;
  if (q.limit === 'optics') return `${esc(t.short)}: its ${t.group === 'xray' || t.group === 'gamma' ? 'detector and mirrors' : t.id === 'tess' ? 'big pixels' : 'optics'} limit it to ${fmtAngle(q.fwhm)}, coarser than 1.03 × λ ÷ D`;
  const d = t.D ? `1.03 × ${fmtLam(lam)} ÷ ${fmtLen(t.D, 3)} = ${fmtAngle(O.fwhmDiff(lam, t.D))}` : '';
  if (q.limit === 'diffraction') return `${esc(t.short)}: ${d}`;
  const see = O.seeingAt(t.seeing, lam);
  if (q.limit === 'air') return `${esc(t.short)}: mirror alone ${d}, but the air blurs it to ${fmtAngle(see)}${t.ao && lam < t.ao.minLambda ? ' (adaptive optics only works in infrared)' : ''}`;
  return `${esc(t.short)}: ${d}; adaptive optics puts ${Math.round(q.strehl * 100)}% of the light in that core, on a ${fmtAngle(see)} haze from the air`;
}
const paintTarget = opts('sh-target', () => S.sh.target, v => { S.sh.target = v; if (v === 'bh') { S.sh.lam = 1.3e-3; if (!['eht'].includes(S.sh.b)) S.sh.b = 'eht'; S.sh.a = S.sh.a === 'eht' ? 'alma' : S.sh.a; } else if (S.sh.lam > 1e-4 && S.sh.lam === 1.3e-3 && v !== 'double') S.sh.lam = 5.5e-7; drawSharp(); });
const paintAir = () => { $('#sh-air').checked = S.sh.air; };
function paintAo() {
  const ts = [byId[S.sh.a], byId[S.sh.b]], ground = ts.filter(t => t.plat !== 'space');
  const withAo = ground.filter(t => t.ao), works = withAo.filter(t => S.sh.lam >= t.ao.minLambda);
  const air = $('#sh-air'), ao = $('#sh-ao'), note = $('#sh-ao-note');
  air.checked = S.sh.air; ao.checked = S.sh.ao;
  air.disabled = !ground.length; ao.disabled = !ground.length || !S.sh.air || !works.length;
  let msg = '';
  if (!ground.length) msg = 'Both telescopes are in space, above the air.';
  else if (!withAo.length) { msg = ground.length === 2 ? 'Neither telescope has adaptive optics.' : `${esc(ground[0].short)} has no adaptive optics.`; }
  else if (!S.sh.air) msg = 'Adaptive optics only matters with the air on.';
  else if (!works.length) { const lo = Math.min(...withAo.map(t => t.ao.minLambda)); const to = [1.6e-6, 2.2e-6, 1.25e-6, 3.5e-6, 1e-5].find(l => l >= lo && ts.every(t => seesLam(t, l))) || [1.6e-6, 2.2e-6, 3.5e-6].find(l => l >= lo && withAo.some(t => seesLam(t, l))) || Math.max(lo, 2.2e-6); msg = `Adaptive optics works from ${fmtLam(lo)} here, in infrared. <button class="btn small" id="sh-to-ir" data-l="${to}">Try ${fmtLam(to)}</button>`; }
  note.innerHTML = msg; note.hidden = !msg;
  air.closest('label').classList.toggle('off', air.disabled); ao.closest('label').classList.toggle('off', ao.disabled);
}
$('#sh-ao-note').addEventListener('click', e => { const b = e.target.closest('#sh-to-ir'); if (b) { S.sh.lam = +b.dataset.l; drawSharp(); } });
$('#sh-air').addEventListener('change', e => { S.sh.air = e.target.checked; drawSharp(); });
$('#sh-ao').addEventListener('change', e => { S.sh.ao = e.target.checked; drawSharp(); });
$('#sh-lam').addEventListener('input', e => { S.sh.lam = logVal(+e.target.value, LAM_LO, LAM_HI); drawSharp(); });
$('#sh-sep').addEventListener('input', e => { S.sh.sep = logVal(+e.target.value, 1e-5, 200); drawSharp(); });
$('#sh-a').addEventListener('change', e => { S.sh.a = e.target.value; drawSharp(); drawLadder(); });
$('#sh-b').addEventListener('change', e => { S.sh.b = e.target.value; drawSharp(); drawLadder(); });
// wavelength presets beside the slider
$('#sh-lamp').innerHTML = LAM_PRESETS.map(([n, l]) => `<button data-v="${l}">${n}</button>`).join('');
$('#sh-lamp').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.sh.lam = +b.dataset.v; drawSharp(); } });

/* the ladder: every telescope's sharpest detail on one log scale */
function drawLadder() {
  const el = $('#sh-ladder');
  onSize(el, () => {
    const W = Math.max(320, el.clientWidth), narrow = W < 560;
    const rows = TELS.concat([byId.eye]).map(t => ({ t, v: headline(t).fwhm })).sort((a, b) => a.v - b.v);
    const L = narrow ? 70 : 96, R = 18, top = 46, rh = 22, H = top + rows.length * rh + 30;
    const lo = -5, hi = 4.3, X = v => L + (Math.log10(v) - lo) / (hi - lo) * (W - L - R);
    let g = '';
    ANGLE_TICKS.forEach(([v, lab], i) => { const x = X(v); g += `<line x1="${x}" y1="${top - 6}" x2="${x}" y2="${H - 26}" stroke="var(--line)"/>` + (narrow && i % 2 ? '' : txt(x, H - 10, lab, { a: 'middle', fs: 11.5, fill: 'var(--muted)' })); });
    const refs = SKY_OBJECTS.filter(o => ['moon', 'jupiter', 'pluto', 'betel', 'm87'].includes(o.id));
    refs.forEach((o, i) => { const x = X(o.as); g += `<line x1="${x}" y1="${top - 8 - (i % 2) * 16}" x2="${x}" y2="${H - 26}" stroke="var(--faint)" stroke-dasharray="3 3"/>` + txt(x + 3, top - 12 - (i % 2) * 16, narrow ? (o.name === 'Full Moon' ? 'Moon' : o.name.split(' ')[0].replace('’s', '')) : o.name, { fs: 12, fill: 'var(--muted)' }); });
    rows.forEach((r, i) => {
      const y = top + i * rh + rh / 2, x = X(r.v), hi2 = r.t.id === S.sh.a || r.t.id === S.sh.b;
      if (hi2) g += `<rect x="0" y="${y - rh / 2 + 1}" width="${W}" height="${rh - 2}" fill="var(--wash)"/>`;
      g += txt(0, y + 4.5, r.t.short, { fs: 13, w: hi2 ? 600 : 400 }) + `<circle cx="${x}" cy="${y}" r="5" fill="${gcss(r.t)}" stroke="var(--bg)" stroke-width="2"/>` +
        txt(x + (x > W - 90 ? -9 : 9), y + 4, fmtAngle(r.v), { fs: 11.5, fill: 'var(--muted)', a: x > W - 90 ? 'end' : 'start' });
    });
    el.innerHTML = svgEl(W, H, g);
  });
}
function drawSharpTrust() {
  const rows = [];
  for (const t of T) for (const r of t.res) {
    if (!r.lam || /seeing|pixel|retina|acuity|Dawes|interferometer/i.test(r.basis)) continue;
    const m = iq(t, r.lam).fwhm; rows.push({ t, r, m, e: m / r.as - 1 });
  }
  const mean = rows.reduce((a, x) => a + Math.abs(x.e), 0) / rows.length;
  $('#sh-trust-body').innerHTML = `<p>Blur is the width of a star’s image at half its peak: 1.03 × wavelength ÷ mirror width in space, and 1.2 × wavelength ÷ spread for linked dishes. On the ground the air adds its own blur, which adaptive optics partly removes. X-ray, gamma-ray, Gaia, TESS and Planck use their published image sizes.</p>
    <p>Against ${rows.length} published figures the model is off by ${Math.round(mean * 100)}% on average. Some of those use the Rayleigh limit, about 18% larger.</p>
    <div class="table-wrap"><table class="sheet" style="margin-top:10px"><thead><tr><th>Telescope</th><th>Published figure</th><th class="r">Model</th><th class="r">Published</th><th class="r">Difference</th></tr></thead><tbody>
    ${rows.map(x => `<tr><td>${esc(x.t.short)}</td><td>${esc(x.r.basis)}</td><td class="r num">${fmtAngle(x.m)}</td><td class="r num">${fmtAngle(x.r.as)}</td><td class="r num">${(x.e >= 0 ? '+' : '') + Math.round(x.e * 100)}%</td></tr>`).join('')}</tbody></table></div>`;
}
RENDER.sharpness = () => { drawSharp(); drawLadder(); drawSharpTrust(); };
