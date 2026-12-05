/* ---------- guided lessons ---------- */
const LESSONS = [
  { v: 'lineup', title: 'A telescope is a light bucket', set() { S.lu.kind = 'mirror'; S.lu.sel = 'backyard'; },
    text: () => `Your eye collects light through a 7 mm pupil. A backyard 8-inch mirror is 29 times wider, so it collects about ${sig(byId.backyard.area / byId.eye.area, 2)} times more light: area grows with the square of the width. Webb collects ${sig(byId.jwst.area / byId.eye.area / 1e3, 3)} thousand times more than your eye. Light-gathering is what makes faint things visible.`,
    scroll: '#lu-fig' },
  { v: 'depth', title: 'Bigger buckets, and more time, see fainter', set() { S.dp.tel = 'hubble'; S.dp.band = 'vis'; S.dp.t = 3600; },
    text: () => `Brightness is measured in magnitudes, which run backwards: every 5 magnitudes is 100 times fainter. In an hour Hubble reaches about magnitude ${sig(limitFor(byId.hubble, 'vis', 3600), 3)}. Slide the exposure time: each 10 times longer gains about 1.25 magnitudes, because the noise grows too. In astronomy “deep” means faint, and the faintest things are usually the farthest.` },
  { v: 'sharpness', title: 'Sharpness depends on mirror size and the colour of light', set() { Object.assign(S.sh, { target: 'double', a: 'hubble', b: 'jwst', lam: 1.5e-6, sep: 0.09, air: true, ao: true }); },
    text: () => `Two stars 0.09″ apart, seen at 1.5 µm. Webb’s mirror is 2.7 times wider than Hubble’s, so its blur spot is 2.7 times smaller and it splits the pair. The blur is about 1.03 × wavelength ÷ mirror width: slide to longer wavelengths and both telescopes blur more. This is called the diffraction limit.` },
  { v: 'sharpness', title: 'The air blurs everything', set() { Object.assign(S.sh, { target: 'double', a: 'hubble', b: 'keck', lam: 5.5e-7, sep: 0.15, air: true, ao: true }); },
    text: () => `Keck’s mirror is 4 times wider than Hubble’s, yet in visible light it sees a blur of ${fmtAngle(iq(byId.keck, 5.5e-7).fwhm)} against Hubble’s ${fmtAngle(iq(byId.hubble, 5.5e-7).fwhm)}. Turbulent air bends starlight back and forth many times a second; this is called seeing. Switch the air off to see what Keck’s mirror could do above the atmosphere.` },
  { v: 'sharpness', title: 'Adaptive optics fights back', set() { Object.assign(S.sh, { target: 'double', a: 'keck', b: 'vlt', lam: 2.2e-6, sep: 0.08, air: true, ao: true }); },
    text: () => `Adaptive optics measures the air’s distortion, often using a laser guide star, and reshapes a thin mirror hundreds of times a second to undo it. It works best in infrared light: at 2.2 µm Keck gets ${fmtAngle(iq(byId.keck, 2.2e-6).fwhm)}, with ${Math.round(iq(byId.keck, 2.2e-6).strehl * 100)}% of the light in the sharp core. Turn it off and compare.` },
  { v: 'sharpness', title: 'Link dishes to see finer', set() { Object.assign(S.sh, { target: 'bh', a: 'alma', b: 'eht', lam: 1.3e-3, air: true, ao: true }); },
    text: () => `Radio and millimetre waves are long, so single dishes see little detail. The fix is to link dishes far apart: sharpness then depends on the distance between them, not their size. ALMA spreads across 16 km; the Event Horizon Telescope spans the Earth and reaches about ${fmtAngle(iq(byId.eht, 1.3e-3).fwhm)}, enough to see the ring around M87’s black hole.` },
  { v: 'field', title: 'Wide or sharp: field of view', set() { S.fd.picks = ['hubble', 'jwst', 'euclid', 'roman', 'rubin']; S.fd.zoom = 14; },
    text: () => `Field of view is how much sky one picture covers. Hubble’s camera sees about 1/${sig(1 / O.fullMoons(0.00315), 2)} of the full Moon; Rubin’s covers about ${sig(O.fullMoons(9.6), 2)} full Moons. A camera has only so many pixels, so making each pixel see finer detail shrinks the whole picture. Zoom in to find Hubble and Webb.` },
  { v: 'compare', title: 'Survey speed: area times field', set() { S.cp.picks = ['hubble', 'euclid', 'rubin', 'keck']; },
    text: () => `To map large areas of sky deeply, what matters is collecting area multiplied by field of view. Rubin’s is about ${sig(surveySpeed(byId.rubin) / surveySpeed(byId.keck), 2)} times Keck’s, even though Keck’s mirror is bigger. On the chart below, survey telescopes sit high up and zoom telescopes sit to the left.` },
  { v: 'light', title: 'Different light, different universe', set() { S.lt.temp = 20; S.lt.z = 0; },
    text: () => `Everything glows, and hotter things glow at shorter wavelengths. A cold dust cloud at 20 K glows brightest at ${fmtLam(O.wienPeak(20))}, so ALMA sees it; the Sun peaks in visible light; gas at tens of millions of degrees glows in X-rays. Try the examples beside the temperature slider.`, scroll: '#lt-temp' },
  { v: 'light', title: 'Why some telescopes must be in space', set() { S.lt.temp = 5e7; S.lt.hi = 'chandra'; },
    text: () => 'The grey shape shows where the air stops each kind of light. Visible light and radio reach the ground; X-rays and gamma rays are stopped tens of kilometres up, so Chandra and Fermi must fly. Much of the infrared is swallowed by water vapour, which is why infrared telescopes go to high, dry mountains or to space.', scroll: '#lt-fig' },
  { v: 'light', title: 'Seeing far means seeing red', set() { S.lt.z = 14.44; S.lt.temp = 5772; },
    text: () => `Light from the most distant galaxies has travelled for over 13 billion years while the universe expanded, stretching it. For MoM-z14, at redshift 14.44, visible light arrives at ${fmtLam(O.observed(5e-7, 14.44))}, in the infrared. That is why Webb, an infrared telescope, finds the earliest galaxies.`, scroll: '#lt-z' },
  { v: 'challenges', title: 'Choosing the right telescope', set() { S.ch.i = 0; S.ch.pick = null; },
    text: () => 'Every job needs a different mix: the right light, enough sharpness, a wide enough field, enough depth, and sometimes space. Pick a telescope for each challenge. A wrong pick shows which property falls short.' }
];
function applyLesson(i) {
  S.lesson = i; const l = LESSONS[i];
  l.set && l.set();
  renderBrief();
  if (S.view === l.v) show(l.v); else go(l.v);
  setTimeout(() => { const el = l.scroll ? $(l.scroll) : $('#brief'); el && el.scrollIntoView({ behavior: 'smooth', block: l.scroll ? 'center' : 'start' }); }, 80);
}
function renderBrief() {
  const b = $('#brief');
  if (S.lesson < 0) { b.hidden = true; return; }
  const l = LESSONS[S.lesson];
  b.hidden = false;
  $('#brief-count').textContent = `Lesson ${S.lesson + 1} of ${LESSONS.length}`;
  $('#brief-title').textContent = l.title;
  $('#brief-text').textContent = l.text();
  $('#brief-prev').disabled = S.lesson === 0;
  $('#brief-next').disabled = S.lesson === LESSONS.length - 1;
  $('#brief-onward').textContent = S.lesson === LESSONS.length - 1 ? 'Finish' : 'Next lesson';
}
$('#start-lessons').addEventListener('click', () => applyLesson(S.lesson < 0 ? 0 : S.lesson));
$('#brief-prev').addEventListener('click', () => applyLesson(Math.max(0, S.lesson - 1)));
$('#brief-next').addEventListener('click', () => applyLesson(Math.min(LESSONS.length - 1, S.lesson + 1)));
$('#brief-onward').addEventListener('click', () => { if (S.lesson === LESSONS.length - 1) { S.lesson = -1; renderBrief(); } else applyLesson(S.lesson + 1); });
$('#brief-close').addEventListener('click', () => { S.lesson = -1; renderBrief(); });

/* start */
show(location.hash.slice(1) || 'lineup');
