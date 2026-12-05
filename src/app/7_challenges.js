/* ---------- challenges: the right telescope for the job ---------- */
const CH = [
  { id: 'bh', title: 'Photograph a black hole’s shadow',
    goal: 'The ring of glowing gas around the black hole in the galaxy M87 is 42 millionths of an arcsecond across. Make a picture that shows the ring. Millimetre light is best: it passes through the gas around the black hole, and longer waves would be fogged.',
    needs: { light: [1.3e-3, 1.3e-3], sharp: { as: 3e-5, lam: 1.3e-3 } }, scene: 'bh',
    insight: 'Only linking dishes across the planet gives enough sharpness: 1.2 × 1.3 mm ÷ 12,700 km is about 25 millionths of an arcsecond. That is how the Event Horizon Telescope made the first picture of a black hole, M87*, in 2019.' },
  { id: 'first', title: 'See a galaxy from 300 million years after the Big Bang',
    goal: 'Its stars shone in ultraviolet and visible light, but the expanding universe has stretched that light about 15 times, to beyond 2 µm. It is also fainter than magnitude 29.',
    needs: { light: [2e-6, 4.5e-6], space: true, depth: { mag: 29, secs: 86400, lam: 3e-6, R: 0.25 } },
    insight: 'Webb was built for this: a 6.5 m mirror kept at about −230 °C so it doesn’t glow in the infrared light it is looking for. It has confirmed MoM-z14 at redshift 14.44, seen 280 million years after the Big Bang: the most distant galaxy known. From the ground, the warm air glows far too brightly at these wavelengths.' },
  { id: 'survey', title: 'Photograph the whole southern sky every few nights',
    goal: 'To catch asteroids and exploding stars as they change, cover about 18,000 square degrees again and again, reaching magnitude 24 in a 30-second snapshot.',
    needs: { light: [4e-7, 9e-7], field: 5, depth: { mag: 24, secs: 30, lam: 6.2e-7, R: 0.23 } },
    insight: 'Rubin’s 9.6 square degree camera covers the southern sky in about 2,000 shots, so it can come back every few nights, and its 8.4 m mirror reaches magnitude 24 or so in each 30-second visit. Its ten-year survey began on 30 June 2026, and it found over 11,000 new asteroids in its first weeks.' },
  { id: 'transit', title: 'Find Earth-size planets crossing nearby stars',
    goal: 'A small planet passing in front of its star dims it by less than 0.01%. You need to watch tens of thousands of bright stars at once, for weeks, without interruption.',
    needs: { light: [6e-7, 9e-7], space: true, field: 1000 },
    insight: 'TESS’s four small cameras see a 24° × 96° strip, so it can watch every bright star in it for weeks. In space there is no air to make starlight flicker and no daylight to interrupt. By October 2026 it had found about 1,000 confirmed planets.' },
  { id: 'atmos', title: 'Read the air of a planet around another star',
    goal: 'When a planet crosses its star, a sliver of starlight filters through its atmosphere. Water, carbon dioxide and methane leave fingerprints between 1 and 5 µm. The signal is tiny, so you need a big mirror and a very steady view.',
    needs: { light: [1e-6, 5e-6], space: true, area: 20 },
    insight: 'Webb’s 25 m² mirror, its steady view from L2 and its infrared range make it the best tool for this today. The ELT will try from the ground through the gaps in our own air, but steadiness is hard to match.' },
  { id: 'disc', title: 'See rings in a disc where planets are forming',
    goal: 'Young planets carve gaps in discs of cold dust that glows at about 1 mm. A nearby disc is about 1″ across and its gaps are 0.05″ wide, so you need a picture, not a single point.',
    needs: { light: [1.3e-3, 1.3e-3], sharp: { as: 0.05, lam: 1.3e-3 }, field: 1 / 3600 / 3600 },
    insight: 'ALMA’s dishes, spread across up to 16 km of the dry Chajnantor plateau, give detail of about 0.02″ at 1.3 mm. Its 2014 image of HL Tauri showed rings and gaps that young planets are probably carving.' },
  { id: 'dark', title: 'Map dark matter from a billion galaxy shapes',
    goal: 'Dark matter bends light, warping the shapes of distant galaxies by about 1%. To measure that you need sharp, very steady pictures over a third of the sky.',
    needs: { light: [6e-7, 9e-7], space: true, sharp: { as: 0.2, lam: 8e-7 }, field: 0.25, imager: true },
    insight: 'Euclid has been doing exactly this since 2024, and Roman, launched in 2026, will add sharper infrared images. Space keeps the image steady: the air’s blur changes every second and smears galaxy shapes. Rubin attempts it from the ground with a much bigger mirror and careful corrections.' },
  { id: 'xray', title: 'See 10-million-degree gas in a galaxy cluster',
    goal: 'Gas that hot glows in X-rays, around 0.2 to 1 nm, and X-rays never reach the ground. You want details of about 1″ to see the shock fronts in it.',
    needs: { light: [2e-10, 1e-9], space: true, sharp: { as: 1, lam: 1e-9 } },
    insight: 'Chandra’s nested mirrors make the sharpest X-ray images ever taken, about 0.5″. Its 2006 picture of the Bullet Cluster showed hot gas pulled away from where most of the mass is: strong evidence for dark matter.' },
  { id: 'gaia', title: 'Chart the positions and motions of a billion stars',
    goal: 'To map the Milky Way in 3D you must measure star positions to millionths of an arcsecond, over the whole sky, again and again for years.',
    needs: { light: [4e-7, 9e-7], space: true, special: 'astrometry' },
    insight: 'Gaia spun slowly for over ten years, sweeping the whole sky again and again and timing each star’s passage across its camera. That gave positions to about 24 millionths of an arcsecond for bright stars, for nearly two billion stars. It retired in 2025.' },
  { id: 'cmb', title: 'Map the afterglow of the Big Bang',
    goal: 'The universe’s first light now glows at 2.7 degrees above absolute zero, brightest near 1 mm. The differences you are after are 1 part in 100,000, across the entire sky.',
    needs: { light: [1e-3, 3e-3], space: true, special: 'allsky' },
    insight: 'Planck swept detectors cooled to a tenth of a degree above absolute zero across the whole sky for four years, from L2 where Earth’s warmth and air can’t interfere. Its maps pinned the age of the universe at 13.8 billion years.' },
  { id: 'grb', title: 'Catch gamma-ray bursts the moment they flash',
    goal: 'Bursts flash anywhere in the sky without warning, for a few seconds, in gamma rays that never reach the ground.',
    needs: { light: [1e-15, 1e-14], space: true, field: 1000 },
    insight: 'Fermi watches a fifth of the sky at once and covers all of it every three hours. In 2017 it caught gamma rays two seconds after the first neutron-star merger seen in gravitational waves.' },
  { id: 'pulsar', title: 'Find faint pulsars across the Milky Way',
    goal: 'Pulsars are spinning neutron stars that flash radio pulses, many too faint for most telescopes. What matters most is sheer collecting area at radio wavelengths around 21 cm.',
    needs: { light: [0.2, 0.3], area: 50000 },
    insight: 'FAST’s 500 m bowl, with 300 m in use at once, has more collecting area than any other radio telescope. It found more than 1,300 pulsars in its first ten years. SKA, being built now, is designed to rival it.' },
  { id: 'apollo', title: 'See the Apollo 11 landing stage on the Moon',
    goal: 'The stage left on the Moon is 9.4 m across with its legs. Seen from Earth, that is 0.005″. Pick a telescope that could show it in visible light.',
    needs: { light: [4e-7, 7e-7], sharp: { as: 0.005, lam: 5.5e-7 } }, scene: 'moon', noneCorrect: true,
    insight: 'None can. Even the 39 m ELT would only just reach that detail in visible light if the air were perfectly still, and adaptive optics doesn’t work well in visible light. NASA’s Lunar Reconnaissance Orbiter photographed the landing sites from lunar orbit from 2009 onward.' }
];
const CH_TELS = TELS.concat([byId.eye]);
function judge(c, t) {
  const n = c.needs, out = [];
  if (n.light) { const ok = t.lam[0] <= n.light[0] * 1.001 && t.lam[1] >= n.light[1] * 0.999; out.push({ k: 'Light', ok, txt: `Needs ${n.light[0] === n.light[1] ? fmtLam(n.light[0]) : fmtLam(n.light[0]) + ' to ' + fmtLam(n.light[1])}; it catches ${fmtLam(t.lam[0])} to ${fmtLam(t.lam[1])}.` }); }
  if (n.space) { const ok = t.plat === 'space'; out.push({ k: 'Place', ok, txt: ok ? 'In space, above the air.' : t.plat === 'ref' ? 'On the ground, under the air.' : `On the ground${t.alt ? ' at ' + fmtLen(t.alt, 2) : ''}: the air ${n.light && n.light[1] < 1e-7 ? 'stops this light completely' : 'glows, blurs or shakes too much for this'}.` }); }
  if (n.sharp) {
    const can = seesLam(t, n.sharp.lam), q = can ? iq(t, n.sharp.lam) : null, ok = !!q && q.fwhm <= n.sharp.as;
    out.push({ k: 'Sharpness', ok, txt: !q ? `Needs ${fmtAngle(n.sharp.as)} at ${fmtLam(n.sharp.lam)}; it can’t see that light.` : `Needs ${fmtAngle(n.sharp.as)}; it gets ${fmtAngle(q.fwhm)}${ok ? '.' : `, ${sig(q.fwhm / n.sharp.as, 2)} times too blurry.`}` });
  }
  if (n.field) { const f = mainField(t), ok = !!f && f.deg2 >= n.field; out.push({ k: 'Field', ok, txt: `Needs at least ${fmtArea2(n.field)}; ${f ? 'it covers ' + fmtArea2(f.deg2) + '.' : 'it has no camera field: it sees one tiny spot at a time.'}` }); }
  if (n.area) { const a = totalArea(t), ok = a != null && a >= n.area; out.push({ k: 'Collecting area', ok, txt: `Needs ${fmtM2(n.area)}; it has ${a != null ? fmtM2(a) : 'no single figure'}.` }); }
  if (n.depth) {
    const band = n.depth.lam < 1e-6 ? 'vis' : n.depth.lam < 3e-6 ? 'nir' : 'mir';
    const kit = t.depth ? (t.depth[band] || Object.values(t.depth)[0]) : null;
    if (!kit || !seesLam(t, n.depth.lam)) out.push({ k: 'Depth', ok: false, txt: `Needs magnitude ${n.depth.mag} in ${fmtTime(n.depth.secs)}; it has no camera for this light.` });
    else { const m = O.limitingMag(O.depthParams(t, n.depth.lam, n.depth.R, { kit }), n.depth.secs, 5); out.push({ k: 'Depth', ok: m >= n.depth.mag, txt: `Needs magnitude ${n.depth.mag} in ${fmtTime(n.depth.secs)}; it reaches about ${sig(m, 3)} (model).` }); }
  }
  if (n.imager) { const ok = t.id !== 'gaia'; out.push({ k: 'Pictures', ok, txt: ok ? 'Takes full pictures.' : 'Gaia read out only small windows around stars, not full pictures.' }); }
  if (n.special === 'astrometry') { const ok = t.id === 'gaia'; out.push({ k: 'Positions', ok, txt: ok ? 'Built to time each star’s position as it sweeps the sky, over and over for years.' : 'Takes pictures of small patches; it can’t re-measure the whole sky’s positions this precisely.' }); }
  if (n.special === 'allsky') { const ok = t.id === 'planck'; out.push({ k: 'Whole sky', ok, txt: ok ? 'Spun to sweep its beam over the entire sky.' : 'It points at one patch at a time; mapping the whole sky this evenly isn’t what it does.' }); }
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
  $('#ch-score').textContent = `${Object.keys(done).length} of ${CH.length} solved`;
  $('#ch-list').innerHTML = CH.map((c, i) => `<button data-i="${i}" aria-pressed="${i === S.ch.i}" class="${done[c.id] ? 'done' : ''}"><span class="mark">${done[c.id] ? '✓' : String(i + 1)}</span><span>${esc(c.title)}</span></button>`).join('');
  const c = CH[S.ch.i], pick = S.ch.pick;
  const tried = S.ch.tried || (S.ch.tried = {});
  const triedHere = tried[c.id] || {};
  let res = '';
  if (pick) {
    if (pick === 'none') {
      const ok = !!c.noneCorrect;
      res = ok ? `<p><b class="tick-ok">Right.</b></p><p class="insight">${esc(c.insight)}</p>` :
        `<p><b class="tick-no">Not this time.</b> One of the twenty can do this job. Try the properties it needs one at a time.</p>`;
    } else {
      const t = byId[pick], checks = judge(c, t), ok = checks.every(x => x.ok);
      const others = ok ? CH_TELS.filter(o => o.id !== t.id && judge(c, o).every(x => x.ok)).map(o => o.short) : [];
      res = `<h4 style="margin-top:6px">${esc(t.name)}</h4>
        <div class="checks">${checks.map(x => `<div><span class="${x.ok ? 'tick-ok' : 'tick-no'}" aria-label="${x.ok ? 'passes' : 'fails'}">${x.ok ? '✓' : '✗'}</span><span class="k">${x.k}</span><span>${esc(x.txt)}</span></div>`).join('')}</div>
        ${c.scene ? `<canvas id="ch-canvas" width="${N}" height="${N}" style="width:min(100%,300px);aspect-ratio:1;border-radius:3px;background:var(--sky);display:block"></canvas><p class="note">What ${esc(t.short)} would see (simulated).</p>` : ''}
        ${ok ? `<p style="margin-top:10px"><b class="tick-ok">It works.</b>${others.length ? ` ${esc(others.join(' and '))} could also do it.` : ''}</p><p class="insight">${esc(c.insight)}</p>` :
        (c.noneCorrect && Object.keys(triedHere).length >= 3 ? `<p class="note">Stuck? Maybe no telescope can do this one.</p>` : '')}`;
    }
  }
  $('#ch-main').innerHTML = `<h3>${esc(c.title)}</h3><p style="margin-top:8px;max-width:70ch">${esc(c.goal)}</p>
    <div class="picker" role="group" aria-label="Pick a telescope">${CH_TELS.map(t => `<button data-id="${t.id}" aria-pressed="${pick === t.id}" class="${triedHere[t.id] === 'ok' ? 'won' : ''}"><i class="chip-dot" style="background:${gcss(t)}"></i>${esc(t.short)}${triedHere[t.id] === 'no' ? ' <span class="tick-no" aria-label="tried">✗</span>' : ''}</button>`).join('')}<button data-id="none" aria-pressed="${pick === 'none'}">None of them can</button></div>
    <div id="ch-res">${res || '<p class="note">Pick a telescope to see what it would get.</p>'}</div>
    <div class="jump" style="margin-top:16px">${S.ch.i < CH.length - 1 ? '<a href="#challenges" id="ch-next">Next challenge</a>' : ''}</div>`;
  if (pick && pick !== 'none' && c.scene) renderSceneOn($('#ch-canvas'), byId[pick], c.scene, c.needs.sharp.lam);
}
$('#ch-list').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (!b) return; S.ch.i = +b.dataset.i; S.ch.pick = null; drawChallenges(); });
$('#ch-main').addEventListener('click', e => {
  const b = e.target.closest('button[data-id]');
  if (b) {
    const c = CH[S.ch.i], id = b.dataset.id; S.ch.pick = id;
    const ok = id === 'none' ? !!c.noneCorrect : judge(c, byId[id]).every(x => x.ok);
    S.ch.tried = S.ch.tried || {}; (S.ch.tried[c.id] = S.ch.tried[c.id] || {})[id] = ok ? 'ok' : 'no';
    if (ok) { S.ch.done[c.id] = true; store.set('done', S.ch.done); }
    drawChallenges(); return;
  }
  if (e.target.id === 'ch-next') { e.preventDefault(); S.ch.i = Math.min(CH.length - 1, S.ch.i + 1); S.ch.pick = null; drawChallenges(); $('#v-challenges').scrollIntoView({ behavior: 'smooth' }); }
});
RENDER.challenges = drawChallenges;
window.__TA = { judge, CH, byId, CH_TELS, iq, headline, limitFor };
