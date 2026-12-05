/* Telescope Atlas optics model.
   Pure functions, no drawing. Every quantity in SI unless the name says otherwise
   (arcsec, deg2, mag). Tested on its own in tests/test_optics.js. */
(function (root) {
  const ARCSEC = 206264.806;            // arcseconds per radian
  const H = 6.62607015e-34;             // Planck constant, J s
  const AB0 = 3631e-26;                 // AB zero point, W m^-2 Hz^-1
  const MOON_KM = 384400;               // mean Earth–Moon distance
  const MOON_DIAM_DEG = 0.518;          // mean apparent diameter of the full Moon
  const MOON_AREA_DEG2 = Math.PI * (MOON_DIAM_DEG / 2) ** 2;
  const SKY_DEG2 = 41252.96;            // whole sky
  const COIN_M = 0.02426;               // a US quarter

  /* ---------- sharpness ---------- */
  // Rayleigh limit: the angle at which two equal stars just separate.
  const rayleigh = (lambda, D) => 1.22 * lambda / D * ARCSEC;
  // Full width at half maximum of the Airy core.
  const fwhmDiff = (lambda, D) => 1.03 * lambda / D * ARCSEC;
  // Atmospheric seeing gets slightly better at longer wavelengths (Kolmogorov turbulence).
  const seeingAt = (s500, lambda) => s500 * Math.pow(lambda / 5e-7, -0.2);
  // Share of light adaptive optics puts in the sharp core (Marechal approximation).
  const strehl = (sigmaNm, lambda) => Math.exp(-((2 * Math.PI * sigmaNm * 1e-9 / lambda) ** 2));

  // FWHM of a two-part image of a star: a sharp core holding `s` of the light
  // plus a seeing halo holding the rest. Found numerically, so it is a true FWHM.
  function twoPartFwhm(core, halo, s) {
    if (s >= 0.999 || halo <= core) return core;
    if (s <= 0.001) return halo;
    const sc = core / 2.3548, sh = halo / 2.3548;
    const p = r => s / (sc * sc) * Math.exp(-r * r / (2 * sc * sc)) + (1 - s) / (sh * sh) * Math.exp(-r * r / (2 * sh * sh));
    const half = p(0) / 2;
    let lo = 0, hi = halo * 2;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (p(m) > half) lo = m; else hi = m; }
    return 2 * lo;
  }

  /* Image quality of telescope `t` at wavelength `lambda`.
     opts.air: false lifts a ground telescope above the atmosphere (a thought experiment).
     opts.ao: false switches adaptive optics off.
     Returns {fwhm, core, halo, strehl, limit} in arcsec; `limit` names what sets the sharpness. */
  function imageQuality(t, lambda, opts) {
    opts = opts || {};
    const air = opts.air !== false, ao = opts.ao !== false;
    if (t.kind === 'array') {                       // linked dishes: baseline sets sharpness
      const B = t.lowArray && lambda >= t.lowArray.from ? t.lowArray.km : t.baseline_km; // e.g. SKA-Low for long waves
      const fwhm = 1.2 * lambda / (B * 1000) * ARCSEC;
      return { fwhm, core: fwhm, halo: fwhm, strehl: 1, limit: 'baseline' };
    }
    if (t.kind === 'dish') {                        // single radio dish
      const fwhm = 1.2 * lambda / t.D * ARCSEC;
      return { fwhm, core: fwhm, halo: fwhm, strehl: 1, limit: 'diffraction' };
    }
    if (t.kind === 'eye') {                         // the eye: retina and optics, about 1 arcminute
      const d = fwhmDiff(lambda, t.D);
      return { fwhm: Math.max(60, d), core: Math.max(60, d), halo: 60, strehl: 1, limit: 'eye' };
    }
    const diff = t.D ? fwhmDiff(lambda, t.D) : 0;
    if (t.psfFloor) {                               // mirror-limited (X-ray, gamma) or detector-limited
      const f = typeof t.psfFloor === 'function' ? t.psfFloor(lambda) : t.psfFloor === 'planck' ? planckBeam(lambda) : t.psfFloor;
      const fwhm = Math.max(diff, f);
      return { fwhm, core: fwhm, halo: fwhm, strehl: 1, limit: fwhm > diff * 1.05 ? 'optics' : 'diffraction' };
    }
    if (t.plat === 'space' || !air) return { fwhm: diff, core: diff, halo: diff, strehl: 1, limit: 'diffraction' };
    const see = seeingAt(t.seeing, lambda);
    if (ao && t.ao && lambda >= t.ao.minLambda) {
      const s = strehl(t.ao.sigmaNm, lambda);
      const halo = Math.max(see, diff);
      // Below 10% Strehl the sharp core is too faint to use: count the image as seeing-limited.
      const fwhm = s >= 0.1 ? twoPartFwhm(diff, halo, s) : Math.sqrt(diff * diff + see * see);
      return { fwhm, core: diff, halo, strehl: s, limit: s >= 0.3 ? 'adaptive optics' : s >= 0.1 ? 'partly corrected air' : 'air' };
    }
    const fwhm = Math.sqrt(diff * diff + see * see);
    return { fwhm, core: diff, halo: see, strehl: 0, limit: see > diff ? 'air' : 'diffraction' };
  }

  // Planck's published beam widths (arcsec), interpolated in log-log between its bands.
  function planckBeam(lambda) {
    const P = [[3.5e-4, 253], [2.08e-3, 433], [4.29e-3, 786], [1e-2, 1937]];
    const x = Math.log(clampv(lambda, P[0][0], P[3][0]));
    for (let i = 1; i < P.length; i++) if (x <= Math.log(P[i][0])) {
      const f = (x - Math.log(P[i - 1][0])) / (Math.log(P[i][0]) - Math.log(P[i - 1][0]));
      return Math.exp(Math.log(P[i - 1][1]) + f * (Math.log(P[i][1]) - Math.log(P[i - 1][1])));
    }
    return P[3][1];
  }
  const clampv = (x, a, b) => Math.max(a, Math.min(b, x));
  // Turn an angle into everyday sizes.
  const sizeAtMoon = arcsec => arcsec / ARCSEC * MOON_KM * 1000;  // metres on the Moon
  const coinDistance = arcsec => COIN_M / (arcsec / ARCSEC);       // metres away a coin just shows as a disc

  /* ---------- field of view ---------- */
  const fullMoons = deg2 => deg2 / MOON_AREA_DEG2;
  const pointingsForSky = deg2 => Math.ceil(SKY_DEG2 / deg2);
  // A camera with `mpx` megapixels, each `scale` arcsec wide, covers this much sky.
  const fieldFromPixels = (mpx, scale) => mpx * 1e6 * (scale / 3600) ** 2;
  // Survey speed figure of merit: collecting area times field (etendue), m² deg².
  const etendue = (area, deg2) => area * deg2;

  /* ---------- light and brightness ---------- */
  // Photons per second per m² from a source of AB magnitude m in a band of relative width R = Δλ/λ.
  const photonRate = (m, R) => AB0 * Math.pow(10, -0.4 * m) * R / H;
  const magFromRatio = ratio => -2.5 * Math.log10(ratio);
  const ratioFromMag = dm => Math.pow(10, -0.4 * dm);
  // Brightness of a light of `candela` at distance `d` metres, in magnitudes (visual).
  const candleMag = (candela, d) => -14.18 - 2.5 * Math.log10(candela / (d * d));

  /* Faintest point source (AB mag) reaching signal-to-noise `snr` in `t` seconds.
     p: {area m², eta throughput, R band width, fwhm arcsec, sky AB mag/arcsec²,
         pix arcsec, rn read noise e-, sub seconds per read} */
  function limitingMag(p, t, snr) {
    snr = snr || 5;
    const r = 0.67 * p.fwhm;                       // near-optimal photometry aperture
    const omega = Math.PI * r * r;                 // arcsec²
    const fAp = 1 - Math.exp(-((r / (p.fwhm / 2.3548)) ** 2) / 2); // share of starlight inside it
    const n0 = photonRate(0, p.R) * p.area * p.eta; // detected photons/s from a 0 mag star
    const B = n0 * Math.pow(10, -0.4 * p.sky) * omega * t;
    const npix = p.pix ? Math.max(1, omega / (p.pix * p.pix)) : 4;
    const reads = p.sub ? Math.max(1, Math.ceil(t / p.sub)) : 1;
    const N2 = B + npix * reads * (p.rn || 0) ** 2;
    const S = (snr * snr + snr * Math.sqrt(snr * snr + 4 * N2)) / 2; // solve S/sqrt(S+N2) = snr
    return -2.5 * Math.log10(S / (n0 * fAp * t));
  }
  // Exposure needed to reach magnitude m (bisection on log time).
  function timeToReach(p, m, snr) {
    let lo = Math.log(1e-3), hi = Math.log(1e9);
    if (limitingMag(p, Math.exp(hi), snr) < m) return Infinity;
    for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (limitingMag(p, Math.exp(mid), snr) >= m) hi = mid; else lo = mid; }
    return Math.exp(hi);
  }

  /* Sky surface brightness (AB mag/arcsec²) at a dark site and in space, by wavelength.
     Ground: Paranal/Mauna Kea dark-time values (Vega converted to AB). Space: average zodiacal light
     (Hubble handbook) and Webb's 1–5 µm background. Interpolated in log wavelength. */
  const SKY = {
    ground: [[3.6e-7, 22.3], [5.5e-7, 21.7], [6.2e-7, 21.2], [7.7e-7, 20.3], [1.25e-6, 17.0], [1.6e-6, 15.2], [2.15e-6, 16.6], [3.8e-6, 6.5], [4.4e-6, 4.0], [1e-5, 0]],
    space: [[3.6e-7, 23.0], [5.5e-7, 22.7], [7.7e-7, 22.5], [1.6e-6, 22.1], [2e-6, 22.2], [2.8e-6, 22.3], [4.4e-6, 22.2], [7.7e-6, 19.0], [1e-5, 17.5], [2e-5, 14.8]]
  };
  function skyAt(where, lam) {
    const a = SKY[where], x = Math.log10(lam);
    if (x <= Math.log10(a[0][0])) return a[0][1];
    for (let i = 1; i < a.length; i++) {
      const x0 = Math.log10(a[i - 1][0]), x1 = Math.log10(a[i][0]);
      if (x <= x1) return a[i - 1][1] + (a[i][1] - a[i - 1][1]) * (x - x0) / (x1 - x0);
    }
    return a[a.length - 1][1];
  }
  const ETA = 0.2; // one end-to-end throughput for every telescope: mirrors, filter and detector together
  /* Parameters for limitingMag. t: telescope, lam/R: band, o: overrides {area, sky, fwhm, pix, rn, sub, eta}. */
  function depthParams(t, lam, R, o) {
    o = o || {};
    const kit = o.kit || {};
    const where = t.plat === 'space' ? 'space' : 'ground';
    const iq = imageQuality(t, lam, { ao: false });
    const pix = o.pix || kit.pix || 0;
    const fwhm0 = o.fwhm || kit.fwhm || iq.fwhm;
    return { area: o.area || t.area / (t.twin || 1), eta: o.eta || ETA, R,
      fwhm: Math.sqrt(fwhm0 * fwhm0 + pix * pix), sky: o.sky != null ? o.sky : skyAt(where, lam),
      pix, rn: o.rn != null ? o.rn : (kit.rn || 5), sub: o.sub || kit.sub || 1000 };
  }

  /* ---------- wavelength ---------- */
  const wienPeak = T => 2.897771955e-3 / T;          // metres
  const observed = (lambdaEmit, z) => lambdaEmit * (1 + z);

  // Flat ΛCDM with Planck 2018 values. Returns ages in billions of years.
  const COSMO = { H0: 67.7, Om: 0.31, Ol: 0.69 };
  function cosmicAge(z) {
    const H0 = COSMO.H0 * 1000 / 3.0856775814913673e22;      // s^-1
    const Gyr = 3.15576e16;
    // age = ∫_z^∞ dz' / ((1+z') E(z')) / H0 ; substitute a = 1/(1+z)
    const a1 = 1 / (1 + z), n = 4000;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const a = a1 * (i + 0.5) / n;
      sum += 1 / (a * Math.sqrt(COSMO.Om / (a * a * a) + COSMO.Ol + 9e-5 / (a * a * a * a)));
    }
    return sum * (a1 / n) / H0 / Gyr;
  }
  const lookback = z => cosmicAge(0) - cosmicAge(z);

  /* Height (km) at which roughly half of incoming light of wavelength λ has been absorbed.
     A smoothed version of the standard figure (e.g. Giacconi's); approximate by design. */
  const ABSORB = [ // [log10 λ in m, km]
    [-14, 26], [-12, 28], [-11, 32], [-10, 40], [-9, 80], [-8.3, 120], [-7.7, 90], [-7.4, 50], [-7.0, 40], [-6.6, 25],
    [-6.53, 0], [-5.9, 0], [-5.75, 2], [-5.55, 0.5], [-5.3, 4], [-5.1, 0], [-4.95, 0], [-4.8, 6], [-4.5, 12], [-4.2, 14],
    [-3.9, 12], [-3.6, 6], [-3.3, 4], [-3.0, 1], [-2.6, 0], [0.9, 0], [1.2, 60], [1.6, 150], [2, 200]];
  function absorbHeight(lambda) {
    const x = Math.log10(lambda);
    if (x <= ABSORB[0][0]) return ABSORB[0][1];
    for (let i = 1; i < ABSORB.length; i++) {
      const [x1, y1] = ABSORB[i], [x0, y0] = ABSORB[i - 1];
      if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    }
    return ABSORB[ABSORB.length - 1][1];
  }

  const api = { ARCSEC, MOON_KM, MOON_DIAM_DEG, MOON_AREA_DEG2, SKY_DEG2, COIN_M, COSMO,
    rayleigh, fwhmDiff, seeingAt, strehl, twoPartFwhm, imageQuality, sizeAtMoon, coinDistance,
    fullMoons, pointingsForSky, fieldFromPixels, etendue,
    photonRate, magFromRatio, ratioFromMag, candleMag, limitingMag, timeToReach,
    wienPeak, observed, cosmicAge, lookback, absorbHeight, ABSORB, skyAt, depthParams, ETA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Optics = api;
})(this);
