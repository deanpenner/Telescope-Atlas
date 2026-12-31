/* ---------- challenges: the right telescope for the job ---------- */
const CH = [
  { id: 'bh', title: 'Photograph a black hole’s shadow',
    goal: 'Show a ring 42 millionths of an arcsecond across, in millimetre light.',
    needs: { light: [1.3e-3, 1.3e-3], sharp: { as: 3e-5, lam: 1.3e-3 } }, scene: 'bh',
    insight: 'Only dishes spread across the planet are sharp enough. This is how the first picture of a black hole was made, in 2019.' },
  { id: 'first', title: 'See a galaxy from 300 million years after the Big Bang',
    goal: 'Infrared light beyond 2 µm, fainter than magnitude 29.',
    needs: { light: [2e-6, 4.5e-6], space: true, depth: { mag: 29, secs: 86400, lam: 3e-6, R: 0.25 } },
    insight: 'Webb’s mirror is kept at −230 °C so it doesn’t glow in the light it is looking for. The record it has confirmed: 280 million years after the Big Bang.' },
  { id: 'survey', title: 'Photograph the whole southern sky every few nights',
    goal: '18,000 square degrees, down to magnitude 24 in 30 seconds, again and again.',
    needs: { light: [4e-7, 9e-7], field: 5, depth: { mag: 24, secs: 30, lam: 6.2e-7, R: 0.23 } },
    insight: 'Rubin covers it in about 2,000 shots. It found over 11,000 new asteroids in its first weeks.' },
  { id: 'transit', title: 'Find Earth-size planets crossing nearby stars',
    goal: 'Watch tens of thousands of stars at once, for weeks, for a dip under 0.01%.',
    needs: { light: [6e-7, 9e-7], space: true, field: 1000 },
    insight: 'TESS stares at a 24° × 96° strip, with no air and no daylight in the way.' },
  { id: 'atmos', title: 'Read the air of a planet around another star',
    goal: 'Starlight filtered through the planet’s air, from 1 to 5 µm, with a big and steady mirror.',
    needs: { light: [1e-6, 5e-6], space: true, area: 20 },
    insight: 'Webb has the mirror, the infrared range and the steady view.' },
  { id: 'disc', title: 'See rings in a disc where planets are forming',
    goal: 'Gaps 0.05″ wide in cold dust that glows at about 1 mm.',
    needs: { light: [1.3e-3, 1.3e-3], sharp: { as: 0.05, lam: 1.3e-3 }, field: 1 / 3600 / 3600 },
    insight: 'ALMA’s dishes spread across 16 km. Its 2014 image of HL Tauri showed the gaps.' },
  { id: 'dark', title: 'Map dark matter from a billion galaxy shapes',
    goal: 'Sharp, very steady pictures of galaxy shapes across a third of the sky.',
    needs: { light: [6e-7, 9e-7], space: true, sharp: { as: 0.2, lam: 8e-7 }, field: 0.25, imager: true },
    insight: 'Space keeps the pictures steady enough to measure shapes warped by 1%.' },
  { id: 'xray', title: 'See 10-million-degree gas in a galaxy cluster',
    goal: 'X-rays from 0.2 to 1 nm, with detail of about 1″.',
    needs: { light: [2e-10, 1e-9], space: true, sharp: { as: 1, lam: 1e-9 } },
    insight: 'Chandra’s nested mirrors make the sharpest X-ray pictures ever taken, about 0.5″.' },
  { id: 'gaia', title: 'Chart the positions and motions of a billion stars',
    goal: 'Positions to millionths of an arcsecond, over the whole sky, for years.',
    needs: { light: [4e-7, 9e-7], space: true, special: 'astrometry' },
    insight: 'Gaia spun for over ten years, timing nearly two billion stars across its camera.' },
  { id: 'cmb', title: 'Map the afterglow of the Big Bang',
    goal: 'The whole sky near 1 mm, to 1 part in 100,000.',
    needs: { light: [1e-3, 3e-3], space: true, special: 'allsky' },
    insight: 'Planck’s detectors were cooled to a tenth of a degree above absolute zero. Its map put the universe’s age at 13.8 billion years.' },
  { id: 'grb', title: 'Catch gamma-ray bursts the moment they flash',
    goal: 'Flashes of gamma rays, anywhere in the sky, without warning.',
    needs: { light: [1e-15, 1e-14], space: true, field: 1000 },
    insight: 'Fermi watches a fifth of the sky at once and all of it every three hours.' },
  { id: 'pulsar', title: 'Find faint pulsars across the Milky Way',
    goal: 'Faint radio pulses near 21 cm. Collecting area is everything.',
    needs: { light: [0.2, 0.3], area: 50000 },
    insight: 'FAST has the most collecting area of any radio telescope. It found over 1,300 pulsars in ten years.' },
  { id: 'apollo', title: 'See the Apollo 11 landing stage on the Moon',
    goal: 'A lander 9.4 m across, seen from Earth in visible light: 0.005″.',
    needs: { light: [4e-7, 7e-7], sharp: { as: 0.005, lam: 5.5e-7 } }, scene: 'moon', noneCorrect: true,
    insight: 'None can. A Moon orbiter took the pictures instead, from 2009.' }
];
const CH_TELS = TELS.concat([byId.eye]);
function judge(c, t) { // one line per need: what the job asks for, and what this telescope gives
  const n = c.needs, out = [], add = (k, ok, need, got) => out.push({ k, ok, need, got });
  const lamR = a => a[0] === a[1] ? fmtLam(a[0]) : `${fmtLam(a[0])} to ${fmtLam(a[1])}`;
  if (n.light) add('Light', t.lam[0] <= n.light[0] * 1.001 && t.lam[1] >= n.light[1] * 0.999, lamR(n.light), lamR(t.lam));
  if (n.space) add('Place', t.plat === 'space', 'Space', t.plat === 'space' ? 'Space' : 'Ground');
  if (n.sharp) { const q = seesLam(t, n.sharp.lam) ? iq(t, n.sharp.lam) : null; add('Sharpness', !!q && q.fwhm <= n.sharp.as, fmtAngle(n.sharp.as), q ? fmtAngle(q.fwhm) : 'Can’t see it'); }
  if (n.field) { const f = mainField(t); add('Field', !!f && f.deg2 >= n.field, fmtArea2(n.field), f ? fmtArea2(f.deg2) : 'None'); }
  if (n.area) { const a = totalArea(t); add('Area', a != null && a >= n.area, fmtM2(n.area), a != null ? fmtM2(a) : 'Varies'); }
  if (n.depth) {
    const band = n.depth.lam < 1e-6 ? 'vis' : n.depth.lam < 3e-6 ? 'nir' : 'mir';
    const kit = t.depth ? (t.depth[band] || Object.values(t.depth)[0]) : null;
    const m = kit && seesLam(t, n.depth.lam) ? O.limitingMag(O.depthParams(t, n.depth.lam, n.depth.R, { kit }), n.depth.secs, 5) : null;
    add('Depth', m != null && m >= n.depth.mag, `mag ${n.depth.mag} in ${fmtTime(n.depth.secs)}`, m != null ? 'mag ' + sig(m, 3) : 'No camera for it');
  }
  if (n.imager) add('Pictures', t.id !== 'gaia', 'Full pictures', t.id !== 'gaia' ? 'Full pictures' : 'Spots around stars');
  if (n.special === 'astrometry') add('Positions', t.id === 'gaia', 'Whole sky, over and over', t.id === 'gaia' ? 'Whole sky, for years' : 'Small patches');
  if (n.special === 'allsky') add('Coverage', t.id === 'planck', 'Whole sky, evenly', t.id === 'planck' ? 'Whole sky' : 'One patch at a time');
  return out;
}
function renderSceneOn(canvas, t, key, lam) {
  if (!seesLam(t, lam)) { blocked(canvas, [`${t.short} can’t catch`, `${fmtLam(lam)} light.`]); return; }
  const q = iq(t, lam), sc = getScene(key), px = sc.width / N;
  let img;
  if (q.strehl > 0 && q.strehl < 0.999 && q.halo > q.core * 1.01) { const a = gaussBlur(sc.img, q.core / 2.3548 / px), b = gaussBlur(sc.img, q.halo / 2.3548 / px); img = new Float32Array(N * N); for (let k = 0; k < img.length; k++) img[k] = q.strehl * a[k] + (1 - q.strehl) * b[k]; }
  else img = gaussBlur(sc.img, q.fwhm / 2.3548 / px);
  paint(canvas, img, key, sc.marker ? ctx => { ctx.strokeStyle = 'rgba(232,180,80,.9)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(N / 2 + 1, N / 2, 12, 0, Math.PI * 2); ctx.stroke(); } : null);
  smudgeNote(canvas, q.fwhm, sc.width);
}
function drawChallenges() {
  const done = S.ch.done;
  $("#ch-score").textContent = `${Object.keys(done).length} of ${CH.length} done`;
  $('#ch-list').innerHTML = CH.map((c, i) => `<button data-i="${i}" aria-pressed="${i === S.ch.i}" class="${done[c.id] ? 'done' : ''}"><span class="mark">${done[c.id] ? '✓' : String(i + 1)}</span><span>${esc(c.title)}</span></button>`).join('');
  const c = CH[S.ch.i], pick = S.ch.pick;
  const tried = S.ch.tried || (S.ch.tried = {});
  const triedHere = tried[c.id] || {};
  let res = '';
  if (pick) {
    if (pick === 'none') {
      const ok = !!c.noneCorrect;
      res = ok ? `<h3 class="tick-ok">Right</h3><p class="insight">${esc(c.insight)}</p>` :
        `<h3 class="tick-no">One of them can</h3>`;
    } else {
      const t = byId[pick], checks = judge(c, t), ok = checks.every(x => x.ok);
      const others = ok ? CH_TELS.filter(o => o.id !== t.id && judge(c, o).every(x => x.ok)).map(o => o.short) : [];
      res = `<h3>${esc(t.short)} <span class="${ok ? 'tick-ok">can do it' : 'tick-no">falls short'}</span></h3>
        <div class="checks"><div class="hd"><span></span><span></span><span>Needs</span><span>Has</span></div>${checks.map(x => `<div><span class="${x.ok ? 'tick-ok' : 'tick-no'}" aria-label="${x.ok ? 'passes' : 'fails'}">${x.ok ? '✓' : '✗'}</span><span>${x.k}</span><span>${esc(x.need)}</span><span>${esc(x.got)}</span></div>`).join('')}</div>
        ${c.scene ? `<canvas id="ch-canvas" width="${N}" height="${N}"></canvas><p class="note">What ${esc(t.short)} would see</p>` : ''}
        ${ok ? `<p class="insight">${esc(c.insight)}${others.length ? ` ${esc(others.join(' and '))} could too.` : ''}</p>` : ''}`;
    }
  }
  const nextBtn = done[c.id] && S.ch.i < CH.length - 1 ? '<button class="primary" id="ch-next">Next challenge</button>' : '';
  const needs = judge(c, byId.eye).map(x => `<div><span>${esc(x.k)}</span><b>${esc(x.need)}</b></div>`).join('');
  $('#ch-main').innerHTML = `<h2>${esc(c.title)}</h2><p class="ch-need">${esc(c.goal)}</p>
    <div class="needs" aria-label="What the job needs">${needs}</div>
    <p class="pick-ask">Pick the telescope that can do this</p>
    <div class="legend">${legend(CH_TELS)}</div>
    <div class="picker" role="group" aria-label="Pick a telescope">${CH_TELS.map(t => `<button data-id="${t.id}" aria-pressed="${pick === t.id}" class="${triedHere[t.id] === 'ok' ? 'was-ok' : triedHere[t.id] ? 'was-no' : ''}">${dot(t)}${esc(t.short)}${triedHere[t.id] ? `<em class="${triedHere[t.id] === 'ok' ? 'tick-ok">✓' : 'tick-no" aria-label="tried">✗'}</em>` : ''}</button>`).join('')}<button data-id="none" aria-pressed="${pick === 'none'}">None can</button></div>
    <div id="ch-res">${res ? res.replace(/<h3[^]*?<\/h3>/, m => `<div class="res-head">${m}${nextBtn}</div>`) : '<p class="ch-wait">Your answer, and what it can and can’t do, will show here.</p>'}</div>
    ${!res && nextBtn ? `<div class="row-acts">${nextBtn}</div>` : ''}`;
  if (pick && pick !== 'none' && c.scene) renderSceneOn($('#ch-canvas'), byId[pick], c.scene, c.needs.sharp.lam);
}
$('#ch-list').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (!b) return; S.ch.i = +b.dataset.i; S.ch.pick = null; drawChallenges(); if (innerWidth <= 860) { const h = $('#ch-main h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); scrollTo({ top: h.getBoundingClientRect().top + scrollY - 16 - (document.body.classList.contains('in-lesson') ? $('#brief').offsetHeight : 0), behavior: 'smooth' }); } } });
$('#ch-main').addEventListener('click', e => {
  const b = e.target.closest('button[data-id]');
  if (b) {
    const c = CH[S.ch.i], id = b.dataset.id; S.ch.pick = id;
    const ok = id === 'none' ? !!c.noneCorrect : judge(c, byId[id]).every(x => x.ok);
    S.ch.tried = S.ch.tried || {}; (S.ch.tried[c.id] = S.ch.tried[c.id] || {})[id] = ok ? 'ok' : 'no';
    if (ok) { S.ch.done[c.id] = true; store.set('done', S.ch.done); }
    drawChallenges();
    // Bring the verdict into sight when it lands below the screen
    const r = $('#ch-res'), box = r && r.getBoundingClientRect();
    if (box && box.top > innerHeight - 120) r.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    return;
  }
  if (e.target.id === 'ch-next') { e.preventDefault(); S.ch.i = Math.min(CH.length - 1, S.ch.i + 1); S.ch.pick = null; drawChallenges(); $('#v-challenges').scrollIntoView({ behavior: 'smooth' }); }
});
RENDER.challenges = drawChallenges;
window.__TA = { judge, CH, byId, CH_TELS, iq, headline, limitFor };
