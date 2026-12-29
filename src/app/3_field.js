/* ---------- field: footprints at true scale ---------- */
const FIELD_TELS = TELS.filter(t => mainField(t));
const ZOOM_LO = 10 / 3600, ZOOM_HI = 130; // picture width in degrees
function fieldPicker() {
  const rows = FIELD_TELS.slice().sort((a, b) => mainField(b).deg2 - mainField(a).deg2);
  $('#fd-picks').innerHTML = '<div class="fhead"><span>Field</span><span>Moons</span></div>' + rows.map(t => { const f = mainField(t), n = O.fullMoons(f.deg2);
    return `<button data-id="${t.id}" aria-pressed="${S.fd.picks.includes(t.id)}" title="${esc(f.inst)}"><span class="box"></span>${dot(t)}<span>${esc(t.short)}</span><span>${fmtArea2(f.deg2)}</span><span>${n >= 1 ? sig(n, 2) : '1/' + sig(1 / n, 2)}</span></button>`; }).join('');
}
$('#fd-picks').addEventListener('click', e => {
  const b = e.target.closest('button[data-id]'); if (!b) return;
  const id = b.dataset.id, i = S.fd.picks.indexOf(id);
  if (i >= 0) S.fd.picks.splice(i, 1); else { S.fd.picks.push(id); S.fd.zoomTo = id; }
  drawField(); const el = $(`#fd-picks button[data-id="${id}"]`); el && el.focus({ preventScroll: true });
});
function fitZoom(id) { const f = mainField(byId[id]); const w = Math.max(f.w || f.d || Math.sqrt(f.deg2), f.h || f.d || 0); return clamp(w * 2.6, ZOOM_LO, ZOOM_HI); }
// Decorative, fixed background stars (screen space).
const BG_STARS = (() => { const r = rng(3), a = []; for (let i = 0; i < 140; i++) a.push([r(), r(), r()]); return a; })();
function drawField() {
  fieldPicker();
  if (S.fd.zoomTo) { S.fd.zoom = fitZoom(S.fd.zoomTo); S.fd.zoomTo = null; }
  const cv = $('#fd-sky'), W = clamp(cv.clientWidth || 1100, 300, 1100), H = W * (W < 600 ? 0.9 : 42 / 72); // taller on a phone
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
  ctx.fillStyle = 'rgba(205,208,214,.9)'; ctx.beginPath(); ctx.arc(cx, cy, Math.max(mr, 1.2), 0, Math.PI * 2); ctx.fill();
  if (mr > 30) { const r = rng(5); ctx.fillStyle = 'rgba(150,154,162,.55)'; for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = r() * 0.8 * mr, s = (0.05 + r() * 0.16) * mr; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, s, 0, Math.PI * 2); ctx.fill(); } }
  ctx.font = '500 13px Inter, system-ui, sans-serif'; ctx.fillStyle = 'rgba(220,228,240,.9)'; ctx.textAlign = 'left';
  const moonLabel = mr > 8 && mr < 400;
  if (1.6 * k > 20 && 1.6 * k < 900) ctx.fillText('Andromeda Galaxy', cx + and.x * k - 1.2 * k, cy + and.y * k + 0.95 * k);
  if (k > 18 && k < 500) ctx.fillText('Pleiades', cx + 5.6 * k, cy - 2.6 * k);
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
    const tiny = p.wpx < 5;
    ctx.strokeStyle = tiny ? 'rgba(244,196,92,.95)' : 'rgba(110,176,240,.98)'; ctx.lineWidth = 1.6;
    if (tiny) { ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(cx, cy, 8 + p.i * 3, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
    else {
      const svg = footprint(p.f, 0, 0, 1, '#000', 1);
      const re = /<(rect|circle) ([^>]*)\/>/g; let m;
      while ((m = re.exec(svg))) {
        const a = Object.fromEntries([...m[2].matchAll(/([\w-]+)="([^"]*)"/g)].map(x => [x[1], parseFloat(x[2])]));
        ctx.beginPath();
        if (m[1] === 'rect') ctx.rect(cx + a.x * k, cy + a.y * k, a.width * k, a.height * k);
        else ctx.arc(cx + a.cx * k, cy + a.cy * k, Math.max(a.r * k, 0.5), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  // labels: beside each footprint's top-left corner; tiny or huge ones listed at the top-left
  let ly = 22; const used = [];
  ctx.font = '500 13.5px Inter, system-ui, sans-serif'; ctx.textAlign = 'left';
  for (const p of svgParts) {
    const tiny = p.wpx < 5, h = (p.f.h || p.f.d || Math.sqrt(p.f.deg2)) * k, huge = p.wpx > W * 1.2;
    let x = cx - p.wpx / 2, y = cy - h / 2 - 6, label = p.t.short;
    const w = ctx.measureText(label).width;
    const clash = used.some(u => Math.abs(u.y - y) < 15 && x < u.x + u.w + 6 && x + w > u.x - 6);
    if (tiny || huge || clash || y < 30 || x < 4) {
      label = tiny ? `${p.t.short}: zoom in` : huge ? `${p.t.short}: zoom out` : p.t.short;
      x = 14; y = ly; ly += 19;
    }
    const lw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(11,16,25,.82)'; ctx.fillRect(x - 4, y - 13, lw + 8, 18);
    ctx.fillStyle = tiny ? 'rgba(244,196,92,.95)' : 'rgba(150,200,250,1)';
    ctx.fillText(label, x, y); used.push({ x, y, w: lw });
  }
  if (moonLabel) { ctx.font = '500 13px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; const mw = ctx.measureText('Full Moon').width, my = cy + mr + 17; ctx.fillStyle = 'rgba(11,16,25,.82)'; ctx.fillRect(cx - mw / 2 - 4, my - 13, mw + 8, 18); ctx.fillStyle = 'rgba(225,230,238,.95)'; ctx.fillText('Full Moon', cx, my); }
  ctx.fillStyle = 'rgba(200,210,225,.6)'; ctx.font = '12px Inter, system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText('Andromeda and the Pleiades moved here for size', W - 12, H - 12);
  $('#fd-zoom').value = logPos(S.fd.zoom, ZOOM_LO, ZOOM_HI);
  $('#fd-zoom-v').textContent = fmtAngle(S.fd.zoom * 3600);
}
$('#fd-zoom').addEventListener('input', e => { S.fd.zoom = logVal(+e.target.value, ZOOM_LO, ZOOM_HI); drawField(); });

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
  $('#px-scale').value = logPos(S.fd.scale, 0.005, 60);
  $('#px-scale-v').textContent = fmtAngle(S.fd.scale);
  const deg2 = O.fieldFromPixels(cam.mpx, S.fd.scale), blur = headline(t).fwhm, finest = Math.max(2 * S.fd.scale, blur);
  const real = Math.abs(Math.log(S.fd.scale / cam.scale)) < 0.05;
  const wasted = 2 * S.fd.scale < blur * 0.6;
  const n = O.fullMoons(deg2);
  $('#px-read').innerHTML = wide('Field', `${fmtArea2(deg2)}, ${n >= 1 ? sig(n, 2) + ' full Moons' : '1/' + sig(1 / n, 2) + ' of the full Moon'}`) + wide('Finest detail', fmtAngle(finest)) + wide('Blur before the camera', fmtAngle(blur));
  $('#px-note').textContent = real ? `The real ${cam.name}, ${sig(cam.mpx, 3)} megapixels.` : wasted ? 'Pixels finer than the blur: wasted.' : 2 * S.fd.scale > blur * 3 ? 'Pixels coarser than the blur: detail lost.' : 'Pixels and blur well matched.';
  const el = $('#px-fig');
  onSize(el, () => {
    const W = Math.max(260, el.clientWidth), H = 260, side = Math.sqrt(deg2), moon = O.MOON_DIAM_DEG;
    const span = Math.max(side, moon) * 1.15, k = Math.min(W, H) / span;
    const cx = W / 2, cy = H / 2, s = side * k;
    let g = `<rect width="${W}" height="${H}" fill="var(--sky)"/><circle cx="${cx}" cy="${cy}" r="${Math.max(moon / 2 * k, 0.8)}" fill="#c9ccd3" fill-opacity=".85"/>`;
    g += `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${Math.max(s, 1)}" height="${Math.max(s, 1)}" fill="none" stroke="var(--mark)" stroke-width="1.8"/>`;
    if (s > 40) { const n = 8; for (let i = 1; i < n; i++) g += `<line x1="${cx - s / 2 + s * i / n}" y1="${cy - s / 2}" x2="${cx - s / 2 + s * i / n}" y2="${cy + s / 2}" stroke="var(--mark)" stroke-opacity=".25"/><line x1="${cx - s / 2}" y1="${cy - s / 2 + s * i / n}" x2="${cx + s / 2}" y2="${cy - s / 2 + s * i / n}" stroke="var(--mark)" stroke-opacity=".25"/>`; }
    el.innerHTML = svgEl(W, H, g);
  });
}
$('#px-cam').addEventListener('change', e => { S.fd.cam = e.target.value; S.fd.scale = CAMS.find(c => c.id === S.fd.cam).scale; drawPix(); });
$('#px-scale').addEventListener('input', e => { S.fd.scale = logVal(+e.target.value, 0.005, 60); drawPix(); });
RENDER.field = () => { drawField(); drawPix(); };
