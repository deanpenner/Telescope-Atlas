/* ---------- compare: side by side, and every telescope on one chart ---------- */
function cmpPicker() {
  $('#cp-picks').innerHTML = '<span class="label" style="align-self:center;margin-right:4px">Pick 2 to 4</span>' + TELS.concat([byId.eye]).map(t =>
    `<button data-id="${t.id}" aria-pressed="${S.cp.picks.includes(t.id)}"><i class="chip-dot" style="background:${gcss(t)}"></i>${esc(t.short)}</button>`).join('');
}
$('#cp-picks').addEventListener('click', e => {
  const b = e.target.closest('button[data-id]'); if (!b) return;
  const id = b.dataset.id, i = S.cp.picks.indexOf(id);
  if (i >= 0) { if (S.cp.picks.length > 2) S.cp.picks.splice(i, 1); }
  else { S.cp.picks.push(id); if (S.cp.picks.length > 4) S.cp.picks.shift(); }
  drawCompare();
});
function totalArea(t) { return t.area == null ? null : t.area * (t.twin || 1); }
function surveySpeed(t) { const f = mainField(t), a = t.area; return f && a ? O.etendue(a, f.deg2) : null; }
function drawCompare() {
  cmpPicker();
  const ts = S.cp.picks.map(id => byId[id]);
  const withDepth = ts.filter(t => t.depth);
  const common = ['vis', 'nir', 'mir'].find(b => withDepth.length && withDepth.every(t => t.depth[b]));
  const bandFor = t => common || Object.keys(t.depth)[0];
  const rows = [
    { k: 'Kind', f: t => t.plat === 'space' ? 'In space' : t.kind === 'array' ? 'Array of dishes' : t.kind === 'dish' ? 'Single dish' : t.plat === 'ref' ? 'Reference' : 'On the ground' },
    { k: 'Mirror or dish', f: t => esc(sizeLabel(t)) },
    { k: 'Collecting area', v: t => totalArea(t), best: 'max', f: t => t.area == null ? '<span class="why">varies</span>' : fmtM2(totalArea(t)) + (t.twin ? ` <span class="why">(${t.twin} units)</span>` : '') + est(t, 'area') },
    { k: 'Light', f: t => `${fmtLam(t.lam[0])} to ${fmtLam(t.lam[1])}` },
    { k: 'Sharpest detail', v: t => headline(t).fwhm, best: 'min', f: t => `${fmtAngle(headline(t).fwhm)} <span class="why">at ${fmtLam(t.lamRef)}</span>` },
    { k: 'That angle on the Moon', v: t => headline(t).fwhm, best: 'min', f: t => fmtLen(O.sizeAtMoon(headline(t).fwhm), 2) },
    { k: 'Field of view', v: t => mainField(t) ? mainField(t).deg2 : null, best: 'max', f: t => mainField(t) ? fmtArea2(mainField(t).deg2) : '<span class="why">none to speak of</span>' },
    { k: 'Full Moons per shot', v: t => mainField(t) ? mainField(t).deg2 : null, best: 'max', f: t => { const f = mainField(t); if (!f) return '–'; const n = O.fullMoons(f.deg2); return n >= 1 ? sig(n, 2) : '1/' + sig(1 / n, 2); } },
    { k: 'Survey speed (area × field)', v: t => surveySpeed(t), best: 'max', f: t => surveySpeed(t) == null ? '–' : sig(surveySpeed(t), 2) + ' m² deg²' },
    { k: 'Faintest star in 1 hour', v: t => common && t.depth ? limitFor(t, common, 3600) : null, best: 'max', f: t => t.depth ? `${sig(limitFor(t, bandFor(t), 3600), 3)} <span class="why">${DEPTH_BANDS[bandFor(t)].name.toLowerCase()}, model</span>` : t.visualLimit ? `${t.visualLimit} <span class="why">by eye</span>` : '<span class="why">not measured in magnitudes</span>' },
    { k: 'Where', f: t => esc(placeLine(t)) },
    { k: 'Status', f: t => esc(statusWord(t)) + (t.year ? `, ${esc(t.yearText || yearLine(t))}` : '') },
    { k: 'Cost', f: t => t.cost ? esc(t.cost) : '<span class="why">no single figure</span>' },
    { k: 'What sets it apart', f: t => `<span class="small">${esc(t.diff)}</span>` }
  ];
  const head = `<thead><tr><th style="width:170px"></th>${ts.map(t => `<th><i class="chip-dot" style="background:${gcss(t)}"></i><span style="font-family:Geist,sans-serif;font-size:15px;color:var(--ink)">${esc(t.short)}</span></th>`).join('')}</tr></thead>`;
  const body = rows.map(r => {
    let bestIdx = -1;
    if (r.best) { const vals = ts.map(r.v); const ok = vals.map((v, i) => [v, i]).filter(x => x[0] != null && isFinite(x[0])); if (ok.length > 1) { ok.sort((a, b) => r.best === 'max' ? b[0] - a[0] : a[0] - b[0]); if (ok[0][0] !== ok[1][0]) bestIdx = ok[0][1]; } }
    return `<tr><td>${r.k}</td>${ts.map((t, i) => `<td>${i === bestIdx ? '<span style="color:var(--gold)">●</span> ' : ''}${r.f(t)}</td>`).join('')}</tr>`;
  }).join('');
  $('#cp-table').innerHTML = head + `<tbody>${body}</tbody>`;
  drawScatter();
}
function drawScatter() {
  const el = $('#cp-scatter');
  onSize(el, () => {
    const W = Math.max(320, el.clientWidth), narrow = W < 600, H = narrow ? 420 : 480, L = 30, R = 14, top = 16, B = 40;
    const pts = TELS.filter(t => mainField(t)).map(t => ({ t, x: headline(t).fwhm, y: mainField(t).deg2 }));
    const xl = [-5, 4], yl = [-7, 4.5];
    const X = v => L + (Math.log10(v) - xl[0]) / (xl[1] - xl[0]) * (W - L - R);
    const Y = v => top + (yl[1] - Math.log10(v)) / (yl[1] - yl[0]) * (H - top - B);
    let g = '';
    ANGLE_TICKS.forEach(([v, lab], i) => { g += `<line x1="${X(v)}" x2="${X(v)}" y1="${top}" y2="${H - B}" stroke="var(--line)"/>` + (narrow && i % 2 ? '' : txt(X(v), H - B + 16, lab, { a: 'middle', fs: 11, mono: true, fill: 'var(--muted)' })); });
    for (const [v, lab] of [[1e4, '10,000 deg²'], [100, '100 deg²'], [1, '1 deg²'], [1 / 3600 * 10, '10 arcmin²'], [1 / 3600 / 10, '360 arcsec²'], [1 / 3600 / 3600 * 3.6, '3.6 arcsec²']])
      g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/>` + txt(L + 4, Y(v) - 4, lab, { fs: 11, mono: true, fill: 'var(--muted)' });
    g += txt(L, H - 6, '← sharper detail', { fs: 12, fill: 'var(--muted)' }) + txt(W - R, H - 6, 'blurrier →', { fs: 12, fill: 'var(--muted)', a: 'end' });
    g += txt(W - R, top + 12, '↑ wider field', { fs: 12, fill: 'var(--muted)', a: 'end' });
    // full Moon reference
    g += `<line x1="${L}" x2="${W - R}" y1="${Y(O.MOON_AREA_DEG2)}" y2="${Y(O.MOON_AREA_DEG2)}" stroke="var(--faint)" stroke-dasharray="4 4"/>` + txt(W - R - 2, Y(O.MOON_AREA_DEG2) - 5, 'one full Moon', { a: 'end', fs: 11.5, fill: 'var(--muted)' });
    // labels with simple collision avoidance
    const placed = [];
    const fits = (x, y, w) => x > L && x + w < W - R && y > top + 8 && y < H - B - 2 && !placed.some(p => x < p.x + p.w && x + w > p.x && Math.abs(y - p.y) < 13) && !pts.some(p => { const px = X(p.x), py = Y(p.y); return px > x - 4 && px < x + w + 4 && Math.abs(py - (y - 4)) < 7; });
    const marks = pts.map(p => { const on = S.cp.picks.includes(p.t.id); return `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${on ? 7 : 5.5}" fill="${gcss(p.t)}" stroke="${on ? 'var(--ink)' : 'var(--bg)'}" stroke-width="${on ? 2 : 1.5}"><title>${esc(p.t.short)}: ${fmtAngle(p.x)}, ${fmtArea2(p.y)}</title></circle>`; }).join('');
    let labs = '';
    for (const p of pts.sort((a, b) => S.cp.picks.includes(b.t.id) - S.cp.picks.includes(a.t.id))) {
      const on = S.cp.picks.includes(p.t.id), w = p.t.short.length * 7 + 6, x = X(p.x), y = Y(p.y);
      for (const [dx, dy, a] of [[9, 4, 'start'], [-9, 4, 'end'], [0, -10, 'middle'], [0, 18, 'middle'], [9, -8, 'start'], [-9, 14, 'end']]) {
        const bx = a === 'start' ? x + dx : a === 'end' ? x + dx - w : x - w / 2;
        if (fits(bx, y + dy, w)) { placed.push({ x: bx, y: y + dy, w }); labs += txt(x + dx, y + dy, p.t.short, { a, fs: 12.5, w: on ? 600 : 400, fill: on ? 'var(--ink)' : 'var(--muted)' }); break; }
      }
    }
    el.innerHTML = svgEl(W, H, g + marks + labs);
  });
}
RENDER.compare = drawCompare;
