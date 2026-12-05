// Textbook checks for the optics model. Run: node tests/test_optics.js
const O = require('../src/optics.js');
let fails = 0, n = 0;
function near(name, got, want, tol) {
  n++;
  const ok = Math.abs(got - want) <= tol;
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${+got.toPrecision(5)} (want ${want} ± ${tol})`);
}
// Diffraction: Hubble at 500 nm ≈ 0.052", Webb at 2 µm ≈ 0.077"
near('Hubble Rayleigh 500 nm (arcsec)', O.rayleigh(500e-9, 2.4), 0.0524, 0.001);
near('Webb Rayleigh 2 µm (arcsec)', O.rayleigh(2e-6, 6.5), 0.0774, 0.001);
near('Hubble detail on the Moon (m)', O.sizeAtMoon(0.05), 93.2, 1);
// Seeing law: 0.6" at 500 nm → 0.46" at 2.2 µm
near('Seeing at K band', O.seeingAt(0.6, 2.2e-6), 0.4485, 0.005);
// Strehl: 290 nm residual at 2.2 µm ≈ 0.50
near('Strehl 290 nm at 2.2 µm', O.strehl(290, 2.2e-6), 0.503, 0.01);
// Two-part FWHM limits
near('two-part all core', O.twoPartFwhm(0.05, 0.5, 1), 0.05, 1e-6);
near('two-part no core', O.twoPartFwhm(0.05, 0.5, 0), 0.5, 1e-6);
near('two-part half: the core sets the FWHM', O.twoPartFwhm(0.05, 0.5, 0.5), 0.0504, 0.001);
// Field of view
near('Full Moon area (deg²)', O.MOON_AREA_DEG2, 0.2107, 0.002);
near('Rubin 9.6 deg² in full Moons', O.fullMoons(9.6), 45.6, 0.5);
near('3200 Mpx at 0.2"/px (deg²)', O.fieldFromPixels(3200, 0.2), 9.88, 0.05);
// Photons: 0 mag AB, R = 0.2 → ≈1.1e10 photons/s/m²
near('photon rate 0 mag (1e10/s/m²)', O.photonRate(0, 0.2) / 1e10, 1.096, 0.01);
near('5 magnitudes = 100×', O.ratioFromMag(5), 0.01, 1e-9);
// A 1 candela light at the Moon's distance ≈ magnitude 28.7
near('candle on the Moon (mag)', O.candleMag(1, 384400e3), 28.73, 0.05);
// Wien: the Sun (5772 K) peaks near 502 nm; 2.725 K CMB near 1.06 mm
near('Wien Sun (nm)', O.wienPeak(5772) * 1e9, 502, 1);
near('Wien CMB (mm)', O.wienPeak(2.725) * 1e3, 1.063, 0.002);
// Cosmology (Planck 2018): age now ≈ 13.8 Gyr; at z = 14.4 ≈ 0.28 Gyr; lookback to z=1 ≈ 7.9 Gyr
near('age of the universe (Gyr)', O.cosmicAge(0), 13.79, 0.06);
near('age at z = 14.44 (Gyr)', O.cosmicAge(14.44), 0.28, 0.02);
near('lookback to z = 1 (Gyr)', O.lookback(1), 7.93, 0.08);
// Depth model behaviour: 100× more time, background-limited → about 2.5 mag deeper
const p = { area: 25.4, eta: 0.4, R: 0.25, fwhm: 0.07, sky: 22.5, pix: 0.031, rn: 0, sub: 0 };
near('100× time → +2.5 mag (bg limited)', O.limitingMag(p, 1e6) - O.limitingMag(p, 1e4), 2.5, 0.15);
const t = O.timeToReach(p, O.limitingMag(p, 3600));
near('timeToReach inverts limitingMag', t, 3600, 5);
// Absorption height: visible reaches the ground, X-rays stop high up
near('visible light reaches ground (km)', O.absorbHeight(5e-7), 0, 0.01);
near('1 nm X-rays absorbed high (km)', O.absorbHeight(1e-9), 80, 0.1);
console.log(`\n${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
