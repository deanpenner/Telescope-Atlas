/* ---------- guided lessons ---------- */
const LESSONS = [
  { v: 'lineup', title: 'A telescope is a light bucket', set() { S.lu.kind = 'small'; S.lu.sel = 'backyard'; },
    text: () => `Your eye’s opening is 7 mm wide. A backyard mirror collects ${sig(byId.backyard.area / byId.eye.area, 2)} times more light, and Webb ${sig(byId.jwst.area / byId.eye.area / 1e3, 3)} thousand times more.`,
    scroll: null },
  { v: 'depth', title: 'Bigger buckets, and more time, see fainter', set() { S.dp.tel = 'hubble'; S.dp.band = 'vis'; S.dp.t = 3600; },
    text: () => `Magnitudes run backwards: 5 more is 100 times fainter. Slide the exposure and watch faint galaxies appear.` },
  { v: 'sharpness', title: 'Sharpness: mirror size and the colour of light', set() { Object.assign(S.sh, { target: 'double', a: 'hubble', b: 'jwst', lam: 1.5e-6, sep: 0.09, air: true, ao: true }); },
    text: () => `Webb splits this pair and Hubble cannot, because its mirror is 2.7 times wider. Slide to longer waves and both blur.` },
  { v: 'sharpness', title: 'The air blurs everything', set() { Object.assign(S.sh, { target: 'double', a: 'hubble', b: 'keck', lam: 5.5e-7, sep: 0.15, air: true, ao: true }); },
    text: () => `Keck’s mirror is 4 times wider than Hubble’s, yet it sees ${fmtAngle(iq(byId.keck, 5.5e-7).fwhm)} against ${fmtAngle(iq(byId.hubble, 5.5e-7).fwhm)}. Turn the air off to see why.` },
  { v: 'sharpness', title: 'Adaptive optics fights back', set() { Object.assign(S.sh, { target: 'double', a: 'keck', b: 'vlt', lam: 2.2e-6, sep: 0.08, air: true, ao: true }); },
    text: () => `A mirror that reshapes itself hundreds of times a second undoes most of the air’s blur. Turn it off and compare.` },
  { v: 'sharpness', title: 'Link dishes to see finer', set() { Object.assign(S.sh, { target: 'bh', a: 'alma', b: 'eht', lam: 1.3e-3, air: true, ao: true }); },
    text: () => `Linked dishes are as sharp as the distance between them. ALMA spans 16 km; the Event Horizon Telescope spans the Earth.` },
  { v: 'field', title: 'Wide or sharp: field of view', set() { S.fd.picks = ['hubble', 'jwst', 'euclid', 'roman', 'rubin']; S.fd.zoom = 14; },
    text: () => `Hubble’s camera covers 1/${sig(1 / O.fullMoons(0.00315), 2)} of the full Moon; Rubin’s covers ${sig(O.fullMoons(9.6), 2)} Moons. Slide right, or tap a name on the sky, to find Hubble and Webb.` },
  { v: 'compare', more: true, title: 'Survey speed: area times field', set() { S.cp.picks = innerWidth < 600 ? ['rubin', 'keck'] : ['hubble', 'euclid', 'rubin', 'keck']; },
    text: () => `Mapping the sky takes a big mirror and a wide field together. Rubin is about ${sig(surveySpeed(byId.rubin) / surveySpeed(byId.keck), 2)} times faster than Keck.` },
  { v: 'light', title: 'Different light, different universe', set() { S.lt.temp = 20; S.lt.z = 0; },
    text: () => `Hotter things glow in shorter light. Cold dust at 20 K peaks at ${fmtLam(O.wienPeak(20))}, which the air blocks. ALMA catches the longer-wave side of the same glow. Try the others.`, scroll: '#lt-fig', only: ['hubble', 'jwst', 'planck', 'keck', 'alma', 'vla'] },
  { v: 'light', title: 'Why some telescopes must be in space', set() { S.lt.temp = 5e7; S.lt.hi = 'chandra'; },
    text: () => 'The grey shape is where the air stops light. X-rays never reach the ground, so Chandra has to fly.', scroll: '#lt-fig', only: ['fermi', 'chandra', 'hubble', 'keck', 'vla'] },
  { v: 'light', title: 'Seeing far means seeing red', set() { S.lt.z = 14.44; S.lt.temp = 5772; },
    text: () => `The expanding universe stretches light on its way here. From this galaxy, green light arrives at ${fmtLam(O.observed(5e-7, 14.44))}, so it takes an infrared telescope.`, scroll: '#lt-fig', zFirst: true, noPeak: true, only: () => [...new Set(TELS.filter(t => seesLam(t, O.observed(5e-7, 14.44))).map(t => t.id).concat(['hubble', 'keck']))] },
  { v: 'challenges', title: 'Choosing the right telescope', set() { S.ch.i = 0; S.ch.pick = null; },
    text: () => 'Pick a telescope. A wrong one shows where it falls short.' }
];
function applyLesson(i) {
  S.lesson = i; store.set('lesson', i); store.set('lessonOpen', true); const l = LESSONS[i];
  l.set && l.set();
  renderBrief();
  if (S.view === l.v) show(l.v); else go(l.v);
  // a lesson's picture starts just under the lesson panel; on laptops the controls sit beside it, so the page stays at the top
  setTimeout(() => { const el = l.scroll && innerWidth < 1100 && $(l.scroll); scrollTo({ top: el ? Math.max(0, el.getBoundingClientRect().top + scrollY - $('#brief').offsetHeight - 12) : 0, behavior: 'smooth' }); }, 80);
}
function renderBrief() {
  const b = $('#brief');
  if (S.lesson < 0) { b.hidden = true; document.body.classList.remove('in-lesson', 'lt-z-first', 'ls-air'); const cr = $('#v-sharpness .checks-row'), home = $('#sh-sep-row').parentElement; if (cr.parentElement !== home) home.append(cr, $('#sh-ao-note')); if (S.view === 'light') drawLight(); return; }
  const l = LESSONS[S.lesson], away = S.view !== l.v;
  b.hidden = false; b.classList.toggle('away', away); document.body.classList.toggle('in-lesson', !away);
  document.body.classList.toggle('lt-z-first', !away && !!l.zFirst);
  // lessons 4 and 5 ask for a checkbox: on phones it moves up under the pictures
  const cr = $('#v-sharpness .checks-row'), home = $('#sh-sep-row').parentElement, airLesson = !away && (S.lesson === 3 || S.lesson === 4) && innerWidth < 1100;
  document.body.classList.toggle('ls-air', airLesson);
  if (airLesson && cr.parentElement === home) $('#v-sharpness .panes').after(cr, $('#sh-ao-note'));
  if (!airLesson && cr.parentElement !== home) home.append(cr, $('#sh-ao-note'));
  $('#brief-count').textContent = `Lesson ${S.lesson + 1} of ${LESSONS.length}`;
  $('#brief-title').textContent = l.title;
  $('#brief-text').textContent = l.text();
  $('#brief-prev').disabled = S.lesson === 0;
  $('#brief-next').disabled = S.lesson === LESSONS.length - 1;
  $('#brief-onward').textContent = away ? `Return to lesson ${S.lesson + 1}` : S.lesson === LESSONS.length - 1 ? 'Finish' : 'Next lesson';
  $('#brief-restart').hidden = S.lesson === 0 || away;
}
const lastLesson = () => clamp(store.get('lesson', 0), 0, LESSONS.length - 1);
function openLessons() { applyLesson(S.lesson >= 0 ? S.lesson : lastLesson()); }
$('#start-lessons').addEventListener('click', openLessons);
$('#brief-prev').addEventListener('click', () => applyLesson(Math.max(0, S.lesson - 1)));
$('#brief-next').addEventListener('click', () => applyLesson(Math.min(LESSONS.length - 1, S.lesson + 1)));
$('#brief-restart').addEventListener('click', () => applyLesson(0));
$('#brief-onward').addEventListener('click', () => {
  if (S.view !== LESSONS[S.lesson].v) return applyLesson(S.lesson);
  if (S.lesson === LESSONS.length - 1) { S.lesson = -1; store.set('lesson', 0); store.set('lessonOpen', false); renderBrief(); } else applyLesson(S.lesson + 1);
});
$('#brief-close').addEventListener('click', () => { S.lesson = -1; store.set('lessonOpen', false); renderBrief(); RENDER.lineup && S.view === 'lineup' && RENDER.lineup(); });
document.addEventListener('click', e => { if (e.target.closest('[data-lessons]')) openLessons(); });
AFTER_SHOW.push(renderBrief);

for (const l of $$('.lkey')) l.innerHTML = legend();

/* start: a lesson left open stays open across a reload */
if (store.get('lessonOpen', false)) S.lesson = lastLesson();
show(location.hash.slice(1) || 'lineup');
