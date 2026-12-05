/* ---------- light: wavelength, the air, temperature, redshift ---------- */
const LX0 = -14, LX1 = 1.1; // log10 wavelength range of the chart (m)
const BAND_INFO = [
  { id: 'gamma', name: 'Gamma rays', range: 'below 0.01 nm', shows: 'The most violent events: exploding stars, jets from black holes, matter and antimatter.', example: 'Gamma-ray bursts, blazars', space: 'Yes' },
  { id: 'xray', name: 'X-rays', range: '0.01 to 10 nm', shows: 'Gas at millions of degrees: around black holes, in galaxy clusters, in supernova debris.', example: 'Hot gas in the Bullet Cluster', space: 'Yes' },
  { id: 'uv', name: 'Ultraviolet', range: '10 to 380 nm', shows: 'Hot young stars and the gas they light up.', example: 'Star-forming regions', space: 'Mostly' },
  { id: 'vis', name: 'Visible', range: '380 to 750 nm', shows: 'Stars like the Sun, glowing gas, the planets. What your eye sees.', example: 'Almost every famous photo', space: 'No' },
  { id: 'ir', name: 'Infrared', range: '0.75 µm to 0.3 mm', shows: 'Cool stars, planets, warm dust; light from galaxies so far away it has been stretched; it also sees through dust.', example: 'The first galaxies', space: 'Partly: some windows reach high mountains' },
  { id: 'radio', name: 'Microwave and radio', range: 'above 0.3 mm', shows: 'Cold gas and dust where stars form, spinning neutron stars, the afterglow of the Big Bang.', example: 'Pulsars, planet-forming discs', space: 'No, except the shortest microwaves' }
];
const TEMP_PRESETS = [['Big Bang afterglow', 2.725], ['Cold dust cloud', 20], ['Earth', 288], ['The Sun', 5772], ['Hot young star', 30000], ['Gas in a galaxy cluster', 5e7]];
const Z_PRESETS = [['Nearby', 0], ['8 billion years ago', 1], ['A distant quasar', 6], ['Record galaxy, MoM-z14', 14.44]];
const lx = (l, W, L, R) => L + (Math.log10(l) - LX0) / (LX1 - LX0) * (W - L - R);
function bandOf(l) { for (const b of BANDS) if (l >= b.from && l < b.to) return b; return l < BANDS[0].from ? BANDS[0] : BANDS[BANDS.length - 1]; }
function drawLight() {
  const el = $('#lt-fig');
  onSize(el, () => {
    const W = Math.max(340, el.clientWidth), narrow = W < 640, L = narrow ? 64 : 84, R = 10;
    const space = TELS.filter(t => t.plat === 'space').sort((a, b) => a.lam[0] - b.lam[0]);
    const ground = TELS.filter(t => t.plat !== 'space').concat([byId.eye]).sort((a, b) => a.lam[0] - b.lam[0]);
    const rowH = 19, bandH = 30, airH = narrow ? 200 : 240;
    const y0 = bandH + 14, ySpace = y0 + 18, yAir = ySpace + space.length * rowH + 24, yGround = yAir + airH + 28;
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
    for (let e = -14; e <= 0; e += narrow ? 3 : 2) { const x = X(Math.pow(10, e)); g += `<line x1="${x}" x2="${x}" y1="${y0}" y2="${H - 22}" stroke="var(--line)"/>` + txt(x, H - 6, fmtLam(Math.pow(10, e)), { a: 'middle', fs: 11.5, mono: true, fill: 'var(--muted)' }); }
    // a telescope bar
    const bar = (t, y) => {
      const x0 = X(Math.max(t.lam[0], Math.pow(10, LX0))), x1 = Math.max(X(t.lam[1]), x0 + 3), hi = S.lt.hi === t.id;
      return `<g class="lt-bar" data-id="${t.id}"><rect x="${x0}" y="${y - 6}" width="${x1 - x0}" height="12" rx="2" fill="${gcss(t)}" fill-opacity="${hi ? 1 : 0.85}" ${hi ? 'stroke="var(--ink)" stroke-width="1.5"' : ''}/>` +
        txt(x0 - 6, y + 4, t.short + (t.plat !== 'space' && t.alt && !narrow ? ` ${fmtLen(t.alt, 2)}` : ''), { a: 'end', fs: 12, fill: 'var(--ink)' }) + '</g>';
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
    for (const [h, lab] of [[0, 'Sea level'], [5, '5 km, high mountains'], [13, '13 km, airliners'], [40, '40 km, balloons'], [150, '150 km, space']]) {
      g += `<line x1="${L}" x2="${W - R}" y1="${hy(h)}" y2="${hy(h)}" stroke="var(--line)" stroke-dasharray="${h ? '3 4' : '0'}"/>` + txt(L - 6, hy(h) + 4, narrow ? lab.split(',')[0] : lab.split(',')[0], { a: 'end', fs: 11.5, fill: 'var(--muted)', mono: true });
      if (!narrow && h && h < 150) g += txt(X(4e-3), hy(h) - 4, lab.split(', ')[1], { fs: 11.5, fill: 'var(--muted)' });
    }
    g += txt(X(1e-9), hy(30) + 4, 'The air stops this light', { a: 'middle', fs: 13, w: 500, fill: 'var(--ink)' });
    g += txt(X(5.5e-7), hy(70), 'Visible light gets through', { a: 'middle', fs: 13, w: 500, fill: 'var(--ink)' });
    g += txt(X(0.05), hy(70), 'Radio gets through', { a: 'middle', fs: 13, w: 500, fill: 'var(--ink)' });
    g += txt(0, yGround - 10, 'On the ground', { fs: 13, w: 600 });
    ground.forEach((t, i) => { g += bar(t, yGround + 6 + i * rowH); });
    // temperature peak and redshift markers
    const pk = O.wienPeak(S.lt.temp);
    if (pk > Math.pow(10, LX0) && pk < Math.pow(10, LX1)) {
      const right = X(pk) > W * 0.7;
      g += `<line x1="${X(pk)}" x2="${X(pk)}" y1="${y0}" y2="${H - 22}" stroke="var(--gold)" stroke-width="2"/>` + txt(right ? X(pk) - 5 : X(pk) + 5, y0 + 10, `${sig(S.lt.temp, 3)} K glows brightest here`, { fs: 12, w: 600, fill: 'var(--gold)', a: right ? 'end' : 'start' });
    }
    if (S.lt.z > 0) {
      const a = 5e-7, b = O.observed(a, S.lt.z);
      g += `<line x1="${X(a)}" x2="${X(b)}" y1="${yAir + 14}" y2="${yAir + 14}" stroke="var(--acc)" stroke-width="2"/><circle cx="${X(b)}" cy="${yAir + 14}" r="4" fill="var(--acc)"/>` + txt(X(b) + 7, yAir + 18, `starlight stretched to ${fmtLam(b)}`, { fs: 12, w: 600, fill: 'var(--acc-text)' });
    }
    el.innerHTML = svgEl(W, H, g);
  });
}
function seeList(l) { return TELS.filter(t => seesLam(t, l)).map(t => t.short); }
function drawLightText() {
  $('#lt-temp').value = logPos(S.lt.temp, 2, 1e8);
  $('#lt-temp-v').textContent = `${sig(S.lt.temp, 3)} K (${sig(S.lt.temp - 273.15, 3)} °C)`;
  $('#lt-temp-p').innerHTML = TEMP_PRESETS.map(([n, v]) => `<button data-v="${v}" aria-pressed="${Math.abs(S.lt.temp - v) / v < 0.01}">${esc(n)}</button>`).join('');
  const pk = O.wienPeak(S.lt.temp), b = bandOf(pk), who = seeList(pk), h = O.absorbHeight(pk);
  $('#lt-temp-out').innerHTML = `It glows brightest at <b>${fmtLam(pk)}</b>: ${esc(b.name.toLowerCase())}. ${h < 0.5 ? 'That light reaches the ground.' : h < 6 ? `Only the driest, highest sites catch it; the air absorbs half of it below ${sig(h, 2)} km.` : `The air stops it about ${sig(h, 2)} km up, so it needs a telescope in space.`} ${who.length ? `Telescopes here that catch it: ${esc(who.join(', '))}.` : 'None of the twenty here catch that light.'}`;
  $('#lt-z').value = Math.round(S.lt.z / 15 * 1000);
  $('#lt-z-v').textContent = sig(S.lt.z, 3);
  $('#lt-z-p').innerHTML = Z_PRESETS.map(([n, v]) => `<button data-v="${v}" aria-pressed="${Math.abs(S.lt.z - v) < 0.01}">${esc(n)}</button>`).join('');
  const z = S.lt.z, age = O.cosmicAge(z), back = O.lookback(z);
  const ly = 1.216e-7 * (1 + z), vis = 5e-7 * (1 + z);
  const catchers = TELS.filter(t => t.lam[0] <= Math.max(ly, 6e-7) && t.lam[1] >= vis * 0.999 && t.group !== 'radio').map(t => t.short);
  const firstCatch = TELS.filter(t => t.group !== 'radio' && t.group !== 'xray' && t.group !== 'gamma' && t.lam[1] >= ly * 1.3 && t.lam[0] <= ly * 1.3).map(t => t.short);
  $('#lt-z-out').innerHTML = z < 0.005 ? 'Nearby light arrives as it was sent. Slide right to look farther away, and further back in time.' :
    `This light set off <b>${sig(back, 3)} billion years ago</b>, when the universe was ${age < 1 ? sig(age * 1000, 3) + ' million' : sig(age, 3) + ' billion'} years old. Everything is stretched ${sig(1 + z, 3)} times: visible light from its stars (500 nm) arrives at <b>${fmtLam(vis)}</b>, and the galaxy is dark below ${fmtLam(ly)}, where gas swallowed the ultraviolet. ${firstCatch.length ? `Telescopes here that can catch its starlight: ${esc(firstCatch.join(', '))}.` : 'No telescope here catches that light.'}`;
}
function drawBandTable() {
  $('#lt-bands').innerHTML = `<thead><tr><th>Light</th><th>Wavelengths</th><th>What it shows</th><th>Telescopes here</th><th>Needs space?</th></tr></thead><tbody>` +
    BAND_INFO.map(b => { const band = BANDS.find(x => x.id === b.id); const who = TELS.filter(t => t.lam[0] < band.to && t.lam[1] > band.from).map(t => t.short);
      return `<tr><td>${esc(b.name)}</td><td class="num">${esc(b.range)}</td><td>${esc(b.shows)} <span class="why">e.g. ${esc(b.example)}</span></td><td>${esc(who.join(', ') || 'none')}</td><td>${esc(b.space)}</td></tr>`; }).join('') + '</tbody>';
}
$('#lt-temp').addEventListener('input', e => { S.lt.temp = logVal(+e.target.value, 2, 1e8); drawLightText(); drawLight(); });
$('#lt-z').addEventListener('input', e => { S.lt.z = +e.target.value / 1000 * 15; drawLightText(); drawLight(); });
$('#lt-temp-p').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; S.lt.temp = +b.dataset.v; drawLightText(); drawLight(); });
$('#lt-z-p').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; S.lt.z = +b.dataset.v; drawLightText(); drawLight(); });
$('#lt-fig').addEventListener('click', e => { const g = e.target.closest('.lt-bar'); if (!g) return; S.lt.hi = S.lt.hi === g.dataset.id ? null : g.dataset.id; drawLight(); });
RENDER.light = () => { drawLight(); drawLightText(); drawBandTable(); };
