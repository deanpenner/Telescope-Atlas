// Model sharpness against each telescope's published figure. Run: node tests/test_sharpness.js
const fs = require('fs'), vm = require('vm'), O = require('../src/optics.js');
const c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(__dirname + '/../src/data.js', 'utf8') + ';this.T=T', c);
let n = 0, errs = [];
for (const t of c.T) for (const r of t.res) {
  if (!r.lam || /seeing|pixel|retina|acuity|Dawes|interferometer|one pixel/i.test(r.basis)) continue;
  const m = O.imageQuality(t, r.lam).fwhm, e = m / r.as - 1; n++; errs.push(Math.abs(e));
  console.log(t.short.padEnd(9), r.basis.slice(0, 38).padEnd(39), 'model', m.toPrecision(3).padStart(9), 'published', String(r.as).padStart(8), (e * 100).toFixed(0).padStart(5) + '%');
}
const mean = errs.reduce((a, b) => a + b, 0) / n;
console.log(`\n${n} figures, mean difference ${(mean * 100).toFixed(0)}%, worst ${(Math.max(...errs) * 100).toFixed(0)}%`);
process.exit(mean < 0.25 ? 0 : 1);
