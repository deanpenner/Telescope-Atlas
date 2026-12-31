/* ---------- field: footprints at true scale ---------- */
const FIELD_TELS = TELS.filter(t => mainField(t));
const ZOOM_HI = 130; // widest picture, in degrees
// The span an outline needs across the picture: its width, or its height scaled by the picture's shape
const fdAspect = () => { const w = $('#fd-sky').clientWidth || 1100; return w < 600 ? 0.9 : 42 / 72; };
const fieldW = f => { const w = f.shape === 'pair' ? 2 * f.w + f.gap : f.shape === 'tess' ? 24 : (f.w || f.d || Math.sqrt(f.deg2)), h = f.shape === 'tess' ? 96 : (f.h || f.d || Math.sqrt(f.deg2)); return Math.max(w, h / fdAspect()); };
// The closest zoom: the smallest outline switched on fills most of the picture
function zoomLo() { const ws = S.fd.picks.map(id => byId[id]).filter(Boolean).map(t => fieldW(mainField(t))); return ws.length ? Math.min(...ws) * 1.3 : 0.05; }
const zPos = z => 1000 - logPos(z, zoomLo(), ZOOM_HI), zVal = p => logVal(1000 - p, zoomLo(), ZOOM_HI);
// Outline colours: each telescope's type of light, lifted so it shows on the night sky
const SKY_TINT = {};
function skyColour(t) {
  const g = t.group; if (SKY_TINT[g]) return SKY_TINT[g];
  const v = getComputedStyle(document.documentElement).getPropertyValue(gcss(t).slice(4, -1)).trim() || '#6eb0f0';
  const n = parseInt(v.slice(1), 16), mix = c => Math.round(c + (255 - c) * 0.38);
  return (SKY_TINT[g] = `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`);
}
const moonsText = n => n >= 1 ? `${sig(n, 2)}<span class="mu"> Moon${sig(n, 2) === '1' ? '' : 's'}</span>` : `1/${sig(1 / n, 2)}<span class="mu"> Moon</span>`;
function fieldPicker() {
  const rows = FIELD_TELS.slice().sort((a, b) => mainField(b).deg2 - mainField(a).deg2);
  $('#fd-count').textContent = `${S.fd.picks.length} of ${rows.length} on`;
  $('#fd-picks').innerHTML = '<div class="fhead"><span>Field</span><span>Moons</span></div>' + rows.map(t => { const f = mainField(t), n = O.fullMoons(f.deg2);
    return `<button data-id="${t.id}" aria-pressed="${S.fd.picks.includes(t.id)}" title="${esc(f.inst)}, ${esc(fmtArea2(f.deg2))}"><span class="box"></span>${dot(t)}<span>${esc(t.short)}</span><span>${moonsText(n)}</span><span></span></button>`; }).join('');
  $('#fd-clear').hidden = !S.fd.picks.length;
}
$('#fd-picks').addEventListener('click', e => {
  const b = e.target.closest('button[data-id]'); if (!b) return;
  const id = b.dataset.id, i = S.fd.picks.indexOf(id);
  if (i >= 0) S.fd.picks.splice(i, 1); else { S.fd.picks.push(id); S.fd.zoomTo = id; }
  S.fd.zoom = clamp(S.fd.zoom, zoomLo(), ZOOM_HI);
  drawField(); const el = $(`#fd-picks button[data-id="${id}"]`); el && el.focus({ preventScroll: true });
});
for (const [ev, on] of [['pointerover', true], ['focusin', true], ['pointerout', false], ['focusout', false]])
  $('#fd-picks').addEventListener(ev, e => { const b = e.target.closest('button[data-id]'); const id = on && b && S.fd.picks.includes(b.dataset.id) ? b.dataset.id : null; if (id !== (S.fd.hi || null)) { S.fd.hi = id; drawField(true); } });
$('#fd-clear').addEventListener('click', () => { S.fd.picks = []; S.fd.hi = null; drawField(); });
function fitZoom(id) { return clamp(fieldW(mainField(byId[id])) * 1.4, zoomLo(), ZOOM_HI); }
// Decorative, fixed background stars (screen space).
const BG_STARS = (() => { const r = rng(3), a = []; for (let i = 0; i < 140; i++) a.push([r(), r(), r()]); return a; })();
let fdLabels = [];
function drawField(hoverOnly) {
  if (!hoverOnly) fieldPicker();
  S.fd.zoom = clamp(S.fd.zoom, zoomLo(), ZOOM_HI);
  if (S.fd.zoomTo) { S.fd.zoom = fitZoom(S.fd.zoomTo); S.fd.zoomTo = null; }
  const cv = $('#fd-sky'), W = clamp(cv.clientWidth || 1100, 300, 1600), H = W * (W < 600 ? 0.9 : 42 / 72); // taller on a phone
  cv.style.aspectRatio = `${W} / ${H}`;
  cv.width = W * 2; cv.height = H * 2;
  const ctx = cv.getContext('2d'); ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.fillStyle = '#0b1019'; ctx.fillRect(0, 0, W, H);
  const k = W / S.fd.zoom, cx = W / 2, cy = H / 2; // pixels per degree
  for (const [x, y, b] of BG_STARS) { ctx.fillStyle = `rgba(220,228,240,${0.15 + b * 0.35})`; ctx.fillRect(x * W, y * H, b > 0.85 ? 1.6 : 1, b > 0.85 ? 1.6 : 1); }
  // Andromeda and the Pleiades, placed beside the Moon for size only
  const and = { x: -4.6, y: 1.4 };
  ctx.save(); ctx.translate(cx + and.x * k, cy + and.y * k); ctx.rotate(-0.6);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.6 * k); g.addColorStop(0, 'rgba(235,225,205,.75)'); g.addColorStop(0.15, 'rgba(225,215,200,.32)'); g.addColorStop(1, 'rgba(200,200,210,0)');
  ctx.scale(1, 0.32); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1.6 * k, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const ple = [[0, 0, 3], [0.35, -0.12, 2.4], [-0.3, 0.2, 2.6], [0.55, 0.3, 2], [0.1, 0.5, 2.2], [-0.55, -0.35, 1.8], [0.8, -0.5, 1.6]];
  for (const [x, y, r] of ple) { ctx.fillStyle = 'rgba(205,220,255,.95)'; ctx.beginPath(); ctx.arc(cx + (5 + x) * k, cy + (-2.2 + y) * k, Math.max(1.2, r * Math.min(1, k / 60)), 0, Math.PI * 2); ctx.fill(); }
  // the Moon at true size
  const mr = O.MOON_DIAM_DEG / 2 * k;
  const inside = mr > Math.hypot(W, H) / 2; // zoomed in so far that the picture is all Moon
  ctx.fillStyle = inside ? 'rgba(205,208,214,.16)' : mr > 120 ? 'rgba(205,208,214,.3)' : 'rgba(205,208,214,.9)'; ctx.beginPath(); ctx.arc(cx, cy, Math.max(mr, 1.2), 0, Math.PI * 2); ctx.fill();
  if (inside) { ctx.font = '13px Inter, system-ui, sans-serif'; ctx.fillStyle = 'rgba(200,210,225,.7)'; ctx.textAlign = 'left'; ctx.fillText('This whole picture is inside the full Moon', 12, H - 12); }
  if (mr > 30 && mr <= 120) { const r = rng(5); ctx.fillStyle = 'rgba(150,154,162,.55)'; for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = r() * 0.8 * mr, s = (0.05 + r() * 0.16) * mr; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, s, 0, Math.PI * 2); ctx.fill(); } }
  ctx.font = '500 13px Inter, system-ui, sans-serif'; ctx.fillStyle = 'rgba(220,228,240,.9)'; ctx.textAlign = 'left';
  const moonLabel = mr > 8 && mr < 400;
  if (1.6 * k > 20 && 1.6 * k < 900) ctx.fillText('Andromeda Galaxy', cx + and.x * k - 1.2 * k, cy + and.y * k + 0.95 * k);
  if (k > 18 && k < 500) { const pw = ctx.measureText('Pleiades').width, px = cx + 5.6 * k; if (px + pw > W - 8) { ctx.textAlign = 'right'; ctx.fillText('Pleiades', cx + 4.9 * k, cy - 2.6 * k); ctx.textAlign = 'left'; } else ctx.fillText('Pleiades', px, cy - 2.6 * k); }
  // footprints, biggest first
  const picks = S.fd.picks.map(id => byId[id]).filter(Boolean).sort((a, b) => mainField(b).deg2 - mainField(a).deg2);
  const svgParts = [];
  picks.forEach((t, i) => {
    const f = mainField(t);
    const wpx = (f.w || f.d || Math.sqrt(f.deg2)) * k;
    svgParts.push({ t, f, wpx, i });
  });
  // draw with an offscreen SVG→canvas path: reuse footprint() geometry via Path2D
  for (const p of svgParts) {
    const tiny = p.wpx < 5, dim = S.fd.hi && S.fd.hi !== p.t.id;
    ctx.globalAlpha = dim ? 0.22 : 1;
    ctx.strokeStyle = skyColour(p.t); ctx.lineWidth = S.fd.hi === p.t.id ? 2.6 : 1.6;
    if (tiny) { ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(cx, cy, 8 + p.i * 3, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
    else {
      const svg = footprint(p.f, 0, 0, 1e5, '#000', 1); // drawn large, then scaled back, so tiny fields keep their precision
      const re = /<(rect|circle) ([^>]*)\/>/g; let m;
      while ((m = re.exec(svg))) {
        const a = Object.fromEntries([...m[2].matchAll(/([\w-]+)="([^"]*)"/g)].map(x => [x[1], parseFloat(x[2]) / 1e5]));
        ctx.beginPath();
        if (m[1] === 'rect') ctx.rect(cx + a.x * k, cy + a.y * k, a.width * k, a.height * k);
        else ctx.arc(cx + a.cx * k, cy + a.cy * k, Math.max(a.r * k, 0.5), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
  // labels: beside each footprint's top-left corner; tiny or huge ones listed at the top-left
  let ly = 22; const used = []; fdLabels = [];
  ctx.font = '500 13.5px Inter, system-ui, sans-serif'; ctx.textAlign = 'left';
  for (const p of svgParts) {
    const tiny = p.wpx < 5, h = (p.f.h || p.f.d || Math.sqrt(p.f.deg2)) * k, huge = p.wpx > W * 1.2;
    let x = cx - p.wpx / 2, y = cy - h / 2 - 6, label = p.t.short;
    const w = ctx.measureText(label).width;
    const clash = used.some(u => Math.abs(u.y - y) < 15 && x < u.x + u.w + 6 && x + w > u.x - 6);
    if (tiny || huge || clash || y < 30 || x < 4) {
      label = tiny ? `${p.t.short}: tap to zoom in` : huge ? `${p.t.short}: tap to zoom out` : p.t.short;
      x = 14; y = ly; ly += 22;
    }
    const lw = ctx.measureText(label).width;
    ctx.globalAlpha = S.fd.hi && S.fd.hi !== p.t.id ? 0.35 : 1;
    ctx.fillStyle = 'rgba(11,16,25,.82)'; ctx.fillRect(x - 4, y - 13, lw + 8, 18);
    ctx.fillStyle = skyColour(p.t);
    ctx.fillText(label, x, y); used.push({ x, y, w: lw }); ctx.globalAlpha = 1;
    fdLabels.push({ id: p.t.id, x: x - 4, y: y - 15, w: lw + 8, h: 22 });
  }
  if (moonLabel) { ctx.font = '500 13px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; const mw = ctx.measureText('Full Moon').width, my = cy + mr + 17; ctx.fillStyle = 'rgba(11,16,25,.82)'; ctx.fillRect(cx - mw / 2 - 4, my - 13, mw + 8, 18); ctx.fillStyle = 'rgba(225,230,238,.95)'; ctx.fillText('Full Moon', cx, my); }
  ctx.fillStyle = 'rgba(200,210,225,.6)'; ctx.font = '13px Inter, system-ui, sans-serif'; ctx.textAlign = 'right';
  const andIn = Math.abs(and.x * k) < W / 2 + 1.5 * k && Math.abs(and.y * k) < H / 2 + 1.5 * k, pleIn = 5.6 * k < W / 2 + 40 && 2.6 * k < H / 2 + 40;
  if (!inside && (andIn || pleIn)) ctx.fillText(`${andIn && pleIn ? 'Andromeda and the Pleiades' : andIn ? 'Andromeda' : 'The Pleiades'} moved here for size`, W - 12, H - 12);
  $('#fd-zoom').value = zPos(S.fd.zoom);
  $('#fd-zoom-v').textContent = fmtAngle(S.fd.zoom * 3600);
  fills();
}
$('#fd-zoom').addEventListener('input', e => { S.fd.zoom = zVal(+e.target.value); drawField(); });
// A label on the sky fits its telescope's outline
const fdHit = e => { const r = $('#fd-sky').getBoundingClientRect(), W = clamp($('#fd-sky').clientWidth || 1100, 300, 1600), k = W / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k; return fdLabels.find(l => x >= l.x && x <= l.x + l.w && y >= l.y && y <= l.y + l.h); };
$('#fd-sky').addEventListener('click', e => { const l = fdHit(e); if (l) { S.fd.zoom = fitZoom(l.id); drawField(); } });
$('#fd-sky').addEventListener('pointermove', e => { $('#fd-sky').style.cursor = fdHit(e) ? 'pointer' : ''; });

/* pixel budget */
const CAMS = [
  { id: 'hubble', name: 'Hubble ACS', mpx: 16.8, scale: 0.05 },
  { id: 'jwst', name: 'Webb NIRCam', mpx: 41.9, scale: 0.031 },
  { id: 'euclid', name: 'Euclid VIS', mpx: 609, scale: 0.1 },
  { id: 'rubin', name: 'Rubin LSST Camera', mpx: 3200, scale: 0.2 },
  { id: 'tess', name: 'TESS', mpx: 64, scale: 21 }
];
function drawPix() {
  const cam = CAMS.find(c => c.id === S.fd.cam), t = byId[cam.id];
  $('#px-cam').innerHTML = CAMS.map(c => `<option value="${c.id}" ${c.id === S.fd.cam ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  const real0 = mainField(t).deg2, hiScale = Math.min(60, cam.scale * Math.sqrt(O.SKY_DEG2 / real0)), loScale = Math.min(0.005, cam.scale / 4);
  S.fd.scale = clamp(S.fd.scale, loScale, hiScale); S.fd.pxLo = loScale; S.fd.pxHi = hiScale;
  $('#px-scale').value = logPos(S.fd.scale, loScale, hiScale);
  $('#px-scale-v').textContent = fmtAngle(S.fd.scale);
  const deg2 = Math.min(O.SKY_DEG2, real0 * (S.fd.scale / cam.scale) ** 2), blur = headline(t).fwhm, finest = Math.max(2 * S.fd.scale, blur);
  const real = Math.abs(Math.log(S.fd.scale / cam.scale)) < 0.05;
  const wasted = 2 * S.fd.scale < blur * 0.6;
  const n = O.fullMoons(deg2);
  $('#px-read').innerHTML = wide('Field', `${fmtArea2(deg2)}, ${n >= 1 ? sig(n, 2) + ' full Moons' : '1/' + sig(1 / n, 2) + ' of the full Moon'}`) + wide('Finest detail', fmtAngle(finest)) + wide('Blur before the camera', fmtAngle(blur));
  $('#px-note').textContent = deg2 >= O.SKY_DEG2 * 0.999 ? 'That is the whole sky: no camera can take in more.' : real ? `The real ${cam.name}, ${sig(cam.mpx, 3)} megapixels.` : wasted ? 'Pixels finer than the blur: wasted.' : 2 * S.fd.scale > blur * 3 ? 'Pixels coarser than the blur: detail lost.' : 'Pixels and blur well matched.';
  const el = $('#px-fig');
  onSize(el, () => {
    const W = Math.max(260, el.clientWidth), H = 260, side = Math.sqrt(deg2), moon = O.MOON_DIAM_DEG;
    const span = Math.max(side, moon) * 1.15, k = Math.min(W, H) / span;
    const cx = W / 2, cy = H / 2, s = side * k;
    let g = `<rect width="${W}" height="${H}" rx="8" fill="var(--sky)"/><circle cx="${cx}" cy="${cy}" r="${Math.max(moon / 2 * k, 0.8)}" fill="#c9ccd3" fill-opacity=".85"/>`;
    g += `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${Math.max(s, 1)}" height="${Math.max(s, 1)}" fill="none" stroke="${skyColour(t)}" stroke-width="1.8"/>`;
    if (s > 40) { const n = 8; for (let i = 1; i < n; i++) g += `<line x1="${cx - s / 2 + s * i / n}" y1="${cy - s / 2}" x2="${cx - s / 2 + s * i / n}" y2="${cy + s / 2}" stroke="${skyColour(t)}" stroke-opacity=".25"/><line x1="${cx - s / 2}" y1="${cy - s / 2 + s * i / n}" x2="${cx + s / 2}" y2="${cy - s / 2 + s * i / n}" stroke="${skyColour(t)}" stroke-opacity=".25"/>`; }
    el.innerHTML = svgEl(W, H, g);
  });
}
$('#px-cam').addEventListener('change', e => { S.fd.cam = e.target.value; S.fd.scale = CAMS.find(c => c.id === S.fd.cam).scale; drawPix(); });
$('#px-scale').addEventListener('input', e => { S.fd.scale = logVal(+e.target.value, S.fd.pxLo, S.fd.pxHi); drawPix(); });
RENDER.field = () => { drawField(); drawPix(); };
