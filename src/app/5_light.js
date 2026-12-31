/* ---------- light: wavelength, the air, temperature, redshift ---------- */
const LX0 = -14, LX1 = 1.1; // log10 wavelength range of the chart (m)
const BAND_INFO = [
  { id: 'gamma', name: 'Gamma rays', range: 'below 0.01 nm', shows: 'Exploding stars, jets from black holes' },
  { id: 'xray', name: 'X-rays', range: '0.01 to 10 nm', shows: 'Gas at millions of degrees' },
  { id: 'uv', name: 'Ultraviolet', range: '10 to 380 nm', shows: 'Hot young stars' },
  { id: 'vis', name: 'Visible', range: '380 to 750 nm', shows: 'Stars, planets, glowing gas' },
  { id: 'ir', name: 'Infrared', range: '0.75 µm to 0.3 mm', shows: 'Warm dust, planets, the first galaxies' },
  { id: 'radio', name: 'Microwave and radio', range: 'above 0.3 mm', shows: 'Cold gas, pulsars, the Big Bang’s afterglow' }
];
const TEMP_PRESETS = [['Big Bang', 2.725], ['Cold dust', 20], ['Earth', 288], ['Sun', 5772], ['Hot star', 30000], ['Cluster gas', 5e7]];
const Z_PRESETS = [['Nearby', 0], ['Mid-age galaxy', 1], ['Distant quasar', 6], ['Record galaxy', 14.44]];
const lx = (l, W, L, R) => L + (Math.log10(l) - LX0) / (LX1 - LX0) * (W - L - R);
function bandOf(l) { for (const b of BANDS) if (l >= b.from && l < b.to) return b; return l < BANDS[0].from ? BANDS[0] : BANDS[BANDS.length - 1]; }
function drawLight() {
  const el = $('#lt-fig');
  onSize(el, () => {
    const W = Math.max(340, el.clientWidth), narrow = W < 640, L = narrow ? 64 : 84, R = 10;
    const les = S.lesson >= 0 && LESSONS[S.lesson].v === 'light' ? LESSONS[S.lesson].only : null, lesOnly = typeof les === 'function' ? les() : les, keep = t => !lesOnly || lesOnly.includes(t.id);
    const space = TELS.filter(t => t.plat === 'space' && keep(t)).sort((a, b) => a.lam[0] - b.lam[0]);
    const ground = TELS.filter(t => t.plat !== 'space' && keep(t)).concat(les ? [] : [byId.eye]).sort((a, b) => a.lam[0] - b.lam[0]);
    const rowH = narrow ? 24 : 20, bandH = 30, airH = les ? (narrow ? 130 : 170) : narrow ? 200 : 240;
    $('#lt-few').hidden = !les; $('#lt-few').textContent = les ? `This lesson shows ${space.length + ground.length} of the telescopes. Close the lesson to see them all.` : '';
    const y0 = bandH + 14, ySpace = y0 + 18, yAir = ySpace + space.length * rowH + 24, yGround = yAir + airH + 38;
    const H = yGround + ground.length * rowH + 30;
    const X = l => lx(l, W, L, R);
    let g = '';
    // band strip
    for (const b of BANDS) {
      const x0 = Math.max(X(b.from), L), x1 = Math.min(X(b.to), W - R); if (x1 <= x0) continue;
      const col = b.id === 'uv' ? 'var(--b-xray)' : b.id === 'radio' ? 'var(--b-radio)' : `var(--b-${b.id})`;
      g += `<rect x="${x0}" y="4" width="${x1 - x0}" height="${bandH - 10}" fill="${col}" opacity="${b.id === 'uv' ? 0.3 : 0.55}"/>`;
      if (x1 - x0 > (narrow ? 44 : 60)) g += txt((x0 + x1) / 2, bandH + 6, narrow ? b.name.split(' ')[0] : b.name, { a: 'middle', fs: 12.5, fill: 'var(--muted)' });
    }
    // wavelength ticks
    for (let e = -14; e <= 0; e += narrow ? 3 : 2) { const x = X(Math.pow(10, e)); g += `<line x1="${x}" x2="${x}" y1="${y0}" y2="${H - 22}" stroke="var(--line)"/>` + txt(x, H - 6, fmtLam(Math.pow(10, e)), { a: 'middle', fs: 11.5, fill: 'var(--muted)' }); }
    // a telescope bar
    const bar = (t, y) => {
      const x0 = X(Math.max(t.lam[0], Math.pow(10, LX0))), x1 = Math.max(X(t.lam[1]), x0 + 3), hi = S.lt.hi === t.id;
      const range = `${fmtLam(t.lam[0])} to ${fmtLam(t.lam[1])}`, right = x1 + 8 + range.length * 6.6 < W - R;
      return `<g class="lt-bar" data-id="${t.id}" role="button" tabindex="0" aria-pressed="${hi}" aria-label="${esc(t.short)}, ${esc(range)}"><rect x="0" y="${y - rowH / 2}" width="${W}" height="${rowH}" fill="${hi ? 'var(--wash)' : 'transparent'}"/><rect x="${x0}" y="${y - 6}" width="${x1 - x0}" height="12" rx="2" fill="${gcss(t)}" fill-opacity="${hi ? 1 : 0.85}" ${hi ? 'stroke="var(--ink)" stroke-width="1.5"' : ''}/>` +
        txt(x0 - 6, y + 4, t.short + (t.plat !== 'space' && t.alt && !narrow ? `, ${fmtLen(t.alt, 2)} up` : ''), { a: 'end', fs: 13, fill: 'var(--ink)', w: hi ? 600 : 400 }) +
        (hi ? txt(right ? x1 + 8 : x0 + 6, right ? y + 4 : y - 9, range, { fs: 12, w: 500, fill: 'var(--ink)' }) : '') + '</g>';
    };
    g += txt(0, ySpace - 8, 'In space', { fs: 13, w: 600 });
    space.forEach((t, i) => { g += bar(t, ySpace + 8 + i * rowH); });
    // the atmosphere: height where half the light is absorbed
    const hy = h => yAir + airH - Math.log10(1 + h / 2) / Math.log10(1 + 150 / 2) * airH;
    let path = `M${L} ${yAir + airH}`;
    for (let k = 0; k <= 400; k++) { const l = Math.pow(10, LX0 + (LX1 - LX0) * k / 400); path += `L${X(l).toFixed(1)} ${hy(Math.min(150, O.absorbHeight(l))).toFixed(1)}`; }
    path += `L${W - R} ${yAir + airH}Z`;
    g += `<rect x="${L}" y="${yAir}" width="${W - L - R}" height="${airH}" fill="var(--wash)" opacity=".6"/>`;
    g += `<path d="${path}" fill="var(--faint)" fill-opacity=".38" stroke="var(--muted)" stroke-width="1.2"/>`;
    const mi = 1.609344, marks = S.units === 'us' ? [[0, 'Sea level'], [3 * mi, '3 mi, high mountains'], [8 * mi, '8 mi, airliners'], [25 * mi, '25 mi, balloons'], [90 * mi, '90 mi, space']] : [[0, 'Sea level'], [5, '5 km, high mountains'], [13, '13 km, airliners'], [40, '40 km, balloons'], [150, '150 km, space']];
    for (const [h, lab] of marks) {
      g += `<line x1="${L}" x2="${W - R}" y1="${hy(h)}" y2="${hy(h)}" stroke="var(--line)" stroke-dasharray="${h ? '3 4' : '0'}"/>` + txt(L - 6, hy(h) + 4, lab.split(',')[0], { a: 'end', fs: 12, fill: 'var(--muted)' });
      if (!narrow && h && h < 140) g += txt(X(4e-3), hy(h) - 4, lab.split(', ')[1], { fs: 11.5, fill: 'var(--muted)' });
    }
    g += txt(X(1e-9), hy(30) + 4, narrow ? 'Stopped' : 'Stopped by the air', { a: 'middle', fs: 13, w: 500, fill: 'var(--ink)' });
    g += txt(X(5.5e-7) + 8, hy(70), narrow ? 'Visible' : 'Visible gets in', { fs: 13, w: 500, fill: 'var(--ink)' });
    g += txt(X(0.05), hy(70), narrow ? 'Radio' : 'Radio gets in', { a: 'middle', fs: 13, w: 500, fill: 'var(--ink)' });
    g += txt(0, yGround - 10, 'On the ground', { fs: 13, w: 600 });
    ground.forEach((t, i) => { g += bar(t, yGround + 6 + i * rowH); });
    // temperature peak and redshift markers
    const pk = O.wienPeak(S.lt.temp), noPeak = S.lesson >= 0 && LESSONS[S.lesson].v === 'light' && LESSONS[S.lesson].noPeak;
    if (!noPeak && pk > Math.pow(10, LX0) && pk < Math.pow(10, LX1)) {
      const right = X(pk) > W * 0.7;
      g = `<line x1="${X(pk)}" x2="${X(pk)}" y1="${y0}" y2="${H - 22}" stroke="var(--gold)" stroke-width="2" stroke-opacity=".8"/>` + g + txt(right ? X(pk) - 5 : X(pk) + 5, y0 + 10, `${sig(S.lt.temp, 3)} K peaks here`, { fs: 12, w: 600, fill: 'var(--gold-ink)', a: right ? 'end' : 'start' });
    }
    if (S.lt.z > 0) {
      const a = 5e-7, b = O.observed(a, S.lt.z);
      g = `<line x1="${X(b)}" x2="${X(b)}" y1="${y0}" y2="${H - 22}" stroke="var(--acc)" stroke-width="1.2" stroke-opacity=".7"/>` + g;
      g += `<line x1="${X(a)}" x2="${X(b)}" y1="${yAir - 3}" y2="${yAir - 3}" stroke="var(--acc)" stroke-width="2"/><circle cx="${X(b)}" cy="${yAir - 3}" r="4" fill="var(--acc)"/>` + (() => { const lab = `starlight, now ${fmtLam(b)}`, left = X(b) + 7 + lab.length * 6.8 > W - R; return txt(left ? X(b) - 8 : X(b) + 8, yAir + 1, lab, { fs: 12, w: 600, fill: 'var(--acc-text)', a: left ? 'end' : 'start' }).replace('<text ', '<text stroke="var(--paper)" stroke-width="4" paint-order="stroke" '); })();
    }
    el.innerHTML = svgEl(W, H, g);
  });
}
function presetOpts(list, on) { const hit = list.some(([, v]) => on(v)); return (hit ? '' : '<option value="" selected>Your own</option>') + list.map(([n, v]) => `<option value="${v}"${on(v) ? ' selected' : ''}>${esc(n)}</option>`).join(''); }
function seeList(l) { return TELS.filter(t => seesLam(t, l)).map(t => t.short); }
function drawLightText() {
  $('#lt-temp').value = logPos(S.lt.temp, 2, 1e8);
  $('#lt-temp-v').textContent = `${sig(S.lt.temp, 3)} K`;
  $('#lt-temp-p').innerHTML = presetOpts(TEMP_PRESETS, v => Math.abs(S.lt.temp - v) / v < 0.01);
  const pk = O.wienPeak(S.lt.temp), b = bandOf(pk), who = seeList(pk), h = O.absorbHeight(pk);
  $('#lt-temp-out').innerHTML = wide('Glows brightest at', `${fmtLam(pk)}, ${esc(b.name.toLowerCase())}`) +
    wide('Through the air?', h < 0.5 ? 'Yes, to the ground' : h < 6 ? `Only above ${sig(h, 2)} km` : `No, stopped ${sig(h, 2)} km up`) + wide('Its peak caught by', esc(who.join(', ') || 'None here'));
  $('#lt-z').value = Math.round(S.lt.z / 15 * 1000);
  $('#lt-z-v').textContent = sig(S.lt.z, 3);
  $('#lt-z-p').innerHTML = presetOpts(Z_PRESETS, v => Math.abs(S.lt.z - v) < 0.01);
  const z = S.lt.z, back = O.lookback(z);
  const vis = 5e-7 * (1 + z);
  $('#lt-z-out').innerHTML = wide('Light left', z < 0.005 ? 'Just now' : `${sig(back, 3)} billion years ago`) +
    wide('Green light arrives at', `${fmtLam(vis)}, ${esc(bandOf(vis).name.toLowerCase())}`) + wide('Caught by', esc(seeList(vis).join(', ') || 'None here'));
}
function drawBandTable() {
  $('#lt-bands').innerHTML = `<thead><tr><th>Light</th><th>Shows</th><th>Caught by</th></tr></thead><tbody>` +
    BAND_INFO.map(b => { const band = BANDS.find(x => x.id === b.id); const who = TELS.filter(t => t.lam[0] < band.to && t.lam[1] > band.from).map(t => t.short);
      return `<tr><td>${esc(b.name)}<br><span class="why">${esc(b.range)}</span></td><td>${esc(b.shows)}</td><td>${esc(who.join(', ') || 'none')}</td></tr>`; }).join('') + '</tbody>';
}
$('#lt-temp').addEventListener('input', e => { S.lt.temp = logVal(+e.target.value, 2, 1e8); drawLightText(); drawLight(); });
$('#lt-z').addEventListener('input', e => { S.lt.z = +e.target.value / 1000 * 15; drawLightText(); drawLight(); });
$('#lt-temp-p').addEventListener('change', e => { if (!e.target.value) return; S.lt.temp = +e.target.value; drawLightText(); drawLight(); });
$('#lt-z-p').addEventListener('change', e => { if (e.target.value === '') return; S.lt.z = +e.target.value; drawLightText(); drawLight(); });
const ltPick = (g, kb) => { S.lt.hi = S.lt.hi === g.dataset.id ? null : g.dataset.id; drawLight(); const el = $(`.lt-bar[data-id="${g.dataset.id}"]`); if (kb && el) el.focus({ preventScroll: true }); };
$('#lt-fig').addEventListener('click', e => { const g = e.target.closest('.lt-bar'); if (g) ltPick(g); });
$('#lt-fig').addEventListener('keydown', e => { const g = e.target.closest('.lt-bar'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ltPick(g, true); } });
RENDER.light = () => { drawLight(); drawLightText(); drawBandTable(); };
