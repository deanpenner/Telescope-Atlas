// Depth model against published limits. Run: node tests/calibrate.js
const fs = require('fs'), vm = require('vm');
const O = require('../src/optics.js');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + '/../src/data.js', 'utf8') + ';this.T=T;this.CALIB=CALIB;', ctx);
const byId = Object.fromEntries(ctx.T.map(t => [t.id, t]));
byId.subaru = { id: 'subaru', plat: 'ground', kind: 'mirror', D: 8.2, area: 50, seeing: 0.61 };
function run(c) {
  const t = byId[c.tel];
  const band = c.lam < 1e-6 ? 'vis' : c.lam < 3e-6 ? 'nir' : 'mir';
  const kit = (t.depth && t.depth[band]) || {};
  const p = O.depthParams(t, c.lam, c.R, { kit, sky: c.sky, fwhm: c.fwhm, area: c.area, pix: c.pix });
  return O.limitingMag(p, c.t, c.snr);
}
let errs = [];
for (const c of ctx.CALIB) { const m = run(c); errs.push(m - c.pub); console.log(c.label.padEnd(36), 'model', m.toFixed(2), 'published', c.pub.toFixed(2), 'diff', (m - c.pub).toFixed(2)); }
const mean = errs.reduce((a, b) => a + Math.abs(b), 0) / errs.length;
console.log('mean |error| mag', mean.toFixed(2), 'worst', Math.max(...errs.map(Math.abs)).toFixed(2), 'bias', (errs.reduce((a,b)=>a+b,0)/errs.length).toFixed(2));
module.exports = { run, mean };
