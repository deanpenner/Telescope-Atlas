/* ---------- core: helpers, units, state, routing ---------- */
const O = Optics;
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const byId = Object.fromEntries(T.map(t => [t.id, t]));
const TELS = T.filter(t => t.plat !== 'ref' || t.id === 'backyard'); // the twenty
const store = {
  get(k, d) { try { const v = localStorage.getItem('ta_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ta_' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
};
// Units carry over to Rocket Atlas, which reads the same key
const shared = {
  get(k, d) { try { return localStorage.getItem('atlas.' + k) || store.get(k, d); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('atlas.' + k, v); } catch (e) { /* private mode */ } }
};
const S = {
  view: 'lineup', units: shared.get('units', 'metric'), lesson: -1,
  lu: { kind: 'large', sort: 'size', sel: 'jwst' },
  sh: { target: 'double', a: 'hubble', b: 'keck', lam: 5.5e-7, sep: 0.1, air: true, ao: true },
  fd: { picks: ['hubble', 'jwst', 'euclid', 'rubin'], zoom: 14, cam: 'rubin', scale: 0.2 },
  dp: { tel: 'hubble', band: 'vis', t: 3600 },
  lt: { temp: 5772, z: 0, hi: null },
  cp: { picks: ['hubble', 'jwst', 'rubin', 'alma'] },
  ch: { i: 0, pick: null, done: store.get('done', {}) }
};

/* numbers */
function sig(x, n) {
  if (!isFinite(x)) return '–';
  if (x === 0) return '0';
  const r = Number(x.toPrecision(n)), d = Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(r))));
  return r.toLocaleString('en-US', { maximumFractionDigits: Math.min(d, 6) });
}
// Words for what limits sharpness.
const LIMIT_WORDS = { diffraction: 'limited by mirror size', air: 'limited by the air', 'adaptive optics': 'adaptive optics', 'partly corrected air': 'adaptive optics, partly', optics: 'limited by its optics', baseline: 'limited by dish spread', eye: 'limited by the eye' };
const grp = t => GROUPS.find(g => g.id === t.group);
const gcss = t => grp(t).css;
function fmtAngle(as, n) {
  n = n || 2;
  if (as >= 3600) return sig(as / 3600, n) + '°';
  if (as >= 60) return sig(as / 60, n) + '′';
  if (as >= 0.01) return sig(as, n) + '″';
  if (as >= 1e-3) return sig(as * 1000, n) + ' mas';
  return sig(as * 1e6, n) + ' µas';
}
function fmtArea2(deg2) {
  if (deg2 >= 1) return sig(deg2, 3) + ' deg²';
  const am = deg2 * 3600;
  if (am >= 0.5) return sig(am, 2) + ' arcmin²';
  return sig(am * 3600, 2) + ' arcsec²';
}
function fmtMoons(deg2) {
  const n = O.fullMoons(deg2);
  if (n >= 1) { const v = sig(n, 2); return v + (v === '1' ? ' Moon' : ' Moons'); }
  return '1/' + sig(1 / n, 2) + ' Moon';
}
function fmtAreaIn(deg2, u) {
  if (u === 'deg') return sig(deg2, 3) + ' deg²';
  if (u === 'arcmin') return sig(deg2 * 3600, 3) + ' arcmin²';
  return sig(deg2 * 3600 * 3600, 2) + ' arcsec²';
}
function fmtLam(m) {
  if (m < 1e-9) return sig(m * 1e12, 2) + ' pm';
  if (m < 1e-6) return sig(m * 1e9, 3) + ' nm';
  if (m < 1e-3) return sig(m * 1e6, 3) + ' µm';
  if (m < 1e-2) return sig(m * 1e3, 2) + ' mm';
  if (m < 1) return sig(m * 100, 2) + ' cm';
  return sig(m, 2) + ' m';
}
function fmtLen(m, n) {
  n = n || 3;
  if (S.units === 'us') {
    const ft = m / 0.3048;
    if (ft < 1) return sig(ft * 12, n) + ' in';
    if (ft < 5280) return sig(ft, n) + ' ft';
    return sig(ft / 5280, n) + ' mi';
  }
  if (m < 0.01) return sig(m * 1000, n) + ' mm';
  if (m < 1) return sig(m * 100, n) + ' cm';
  if (m < 1000) return sig(m, n) + ' m';
  return sig(m / 1000, n) + ' km';
}
function fmtM2(m2) { return S.units === 'us' ? sig(m2 * 10.7639, 3) + ' ft²' : sig(m2, 3) + ' m²'; }
function fmtTime(s) {
  if (s < 60) return sig(s, 2) + ' s';
  if (s < 3600) return sig(s / 60, 2) + ' min';
  if (s < 86400 * 2) return sig(s / 3600, 2) + ' h';
  return sig(s / 86400, 2) + ' days';
}
const est = (t, f) => t.est && t.est[f] ? `<span class="est" title="${esc('Worked out: ' + t.est[f])}">≈</span> ` : '';

/* telescope helpers */
function iq(t, lam, o) { return O.imageQuality(t, lam, o); }
// Sharpest detail at its usual wavelength, with adaptive optics where it has them.
function headline(t) { return iq(t, t.lamRef); }
const seesLam = (t, lam) => lam >= t.lam[0] * 0.999 && lam <= t.lam[1] * 1.001;
function mainField(t) { return (t.fov || []).slice().sort((a, b) => b.deg2 - a.deg2)[0] || null; }
const statusWord = t => ({ operating: 'Working', building: 'Being built', retired: 'Retired', commissioning: 'Testing in space' }[t.status] || t.status);
function placeLine(t) {
  if (t.plat === 'space') return t.where;
  if (t.plat === 'ref') return t.where;
  return t.where + (t.alt ? `, ${fmtLen(t.alt, 3)} up` : '');
}
function yearLine(t) {
  if (!t.year) return '';
  if (t.status === 'building') return `first light planned ${t.year}${t.id === 'gmt' ? 's' : ''}`;
  if (t.end) return `${t.year} to ${t.end}`;
  return `since ${t.year}`;
}

const ANGLE_TICKS = [[1e-5, '10 µas'], [1e-4, '0.1 mas'], [1e-3, '1 mas'], [0.01, '0.01″'], [0.1, '0.1″'], [1, '1″'], [10, '10″'], [60, '1′'], [600, '10′'], [3600, '1°']];
/* svg helpers */
const svgEl = (w, h, body, cls) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ${cls ? `class="${cls}"` : ''} xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const txt = (x, y, s, o) => { o = o || {}; return `<text x="${x}" y="${y}" font-size="${Math.max(o.fs || 13, 12)}" fill="${o.fill || 'var(--ink)'}" text-anchor="${o.a || 'start'}" ${o.w ? `font-weight="${o.w}"` : ''} ${o.mono ? 'font-family="Geist Mono,monospace"' : ''}>${esc(s)}</text>`; };
// Draw on a node at its real width, redraw on resize.
const drawers = new Map();
const ro = new ResizeObserver(entries => { for (const e of entries) { const f = drawers.get(e.target); if (f) f(); } });
function onSize(el, f) { if (!drawers.has(el)) ro.observe(el); drawers.set(el, f); f(); }

/* routing */
const VIEWS = ['lineup', 'compare', 'sharpness', 'field', 'depth', 'light', 'challenges'];
const RENDER = {}, AFTER_SHOW = [];
function show(v) {
  if (!VIEWS.includes(v)) v = 'lineup';
  S.view = v;
  for (const id of VIEWS) $('#v-' + id).hidden = id !== v;
  for (const a of $$('.views a')) a.setAttribute('aria-current', a.getAttribute('href') === '#' + v ? 'page' : 'false');
  const cur = $(`.views a[href="#${v}"]`); if (cur) { const n = cur.parentElement; n.scrollLeft = Math.max(0, cur.offsetLeft - n.offsetLeft - n.clientWidth + cur.offsetWidth + 40); }
  RENDER[v] && RENDER[v]();
  fills(); menuFade();
  for (const f of AFTER_SHOW) f();
}
// The page menu fades at its right edge while more of it is out of sight
function menuFade() { for (const n of $$('.views, .tabs')) n.classList.toggle('fade-r', n.scrollWidth > n.clientWidth + 2 && n.scrollLeft + n.clientWidth < n.scrollWidth - 4); }
for (const n of $$('.views, .tabs')) n.addEventListener('scroll', menuFade, { passive: true });
addEventListener('resize', menuFade);
// The filled part of every slider
function fills() { for (const r of $$('input[type=range]')) r.style.setProperty('--fill', (r.value - r.min) / (r.max - r.min) * 100 + '%'); }
for (const ev of ['input', 'click', 'change']) document.addEventListener(ev, fills);
function go(v) { if (location.hash === '#' + v) show(v); else location.hash = v; }
window.addEventListener('hashchange', () => show(location.hash.slice(1)));

// Text-option groups: <div class="opts" id=...><button data-v=..>
function opts(id, get, set) {
  const el = $('#' + id);
  const paint = () => { for (const b of $$('button[data-v]', el)) b.setAttribute('aria-pressed', String(b.dataset.v === String(get()))); };
  el.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; set(b.dataset.v); paint(); });
  paint();
  return paint;
}
// Log slider helper: position 0..1000 <-> value between lo and hi
const logPos = (v, lo, hi) => Math.round(1000 * Math.log(v / lo) / Math.log(hi / lo));
const logVal = (p, lo, hi) => lo * Math.pow(hi / lo, p / 1000);

/* units */
const paintUnits = opts('units', () => S.units, v => { S.units = v; shared.set('units', v); $('.menu').open = false; show(S.view); });
document.addEventListener('keydown', e => { const m = $('.menu'); if (e.key === 'Escape' && m.open) { m.open = false; $('summary', m).focus(); } });
addEventListener('scroll', () => $('.bar').classList.toggle('scrolled', scrollY > 8), { passive: true });
document.addEventListener('click', e => { const m = $('.menu'); if (e.target.closest('[data-units]')) { e.stopPropagation(); m.open = true; scrollTo({ top: 0, behavior: 'smooth' }); return; } if (m.open && !m.contains(e.target)) m.open = false; });
const STCLS = { operating: 'active', building: 'dev', commissioning: 'dev', retired: 'retired' };
const pill = t => `<span class="status st-${STCLS[t.status]}"><i></i>${esc(statusWord(t))}</span>`;
const dot = t => `<i class="dot" style="background:${gcss(t)}"></i>`;
const wide = (k, v) => `<div class="fact wide"><span>${k}</span><b>${v}</b></div>`;

function telOptions(sel, list, current) {
  sel.innerHTML = list.map(t => `<option value="${t.id}" ${t.id === current ? 'selected' : ''}>${esc(t.short)}${t.status === 'building' ? ' (being built)' : t.status === 'retired' ? ' (retired)' : ''}</option>`).join('');
}
