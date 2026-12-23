# Telescope Atlas

An interactive guide to what makes astronomy telescopes different. It compares 20 major telescopes, ground and space, and builds intuition for the properties every telescope trades against each other: collecting area, sharpness (resolution), field of view, depth (how faint), and which light it catches.

Open `index.html` in a browser. It is one self-contained page with no install and no build needed to view it.

Figures are as of 5 December 2026.

## What is in it

| View | Question it answers |
| --- | --- |
| Lineup | How big is each mirror or dish? Large mirrors, small mirrors and radio dishes, each group standing on the ground at one scale, with every telescope's rank. |
| Compare | Two to four telescopes side by side, and every telescope on one sharpness-versus-field chart. |
| Sharpness | How fine a detail can it see? The same target through two telescopes, with wavelength, air and adaptive optics controls. |
| Field | How much sky does one shot cover? Camera footprints at true size against the full Moon, plus the pixel-budget trade-off. |
| Depth | How faint can it see, and how long does it take? A simulated deep exposure, limiting magnitude against time, and the magnitude ladder. |
| Light | Which light does it catch, and why go to space? Atmospheric absorption by wavelength, plus temperature and redshift sliders. |
| Challenges | Thirteen real observing jobs: pick the telescope that can do each one. |

Twelve guided lessons step through the views in order.

**Telescopes:**
- Space: Hubble, Webb, Chandra, Fermi, Euclid, Roman, Gaia, TESS, Planck.
- Ground optical and infrared: backyard 8-inch, Keck, VLT, Rubin, ELT, GMT.
- Radio: ALMA, VLA, FAST, Event Horizon Telescope, SKA.
- Reference: the human eye, as a yardstick.

## How the numbers work

- Published figures come from official sources (NASA, ESA, ESO, STScI, observatory sites, papers). The page lists every source. A number marked ≈ is worked out from published parts.
- The optics model (`src/optics.js`) calculates:
  - the diffraction limit
  - seeing, and adaptive optics by wavelength (Strehl ratio)
  - the resolution of linked dishes
  - field of view from pixels
  - limiting magnitude from collecting area, exposure, sky brightness and image size
  - peak wavelength from temperature (Wien's law)
  - lookback time from redshift (Planck 2018 cosmology)
- Checked against published figures:
  - Sharpness is within 8% of 27 published figures on average.
  - Depth is within 0.3 magnitudes of 11 published limits. One number is calibrated: a 20% end-to-end throughput for every telescope.
- The page shows both comparison tables.
- Pictures in the Sharpness, Depth and Challenges views are simulated from the model, not real images.

## Source layout

```
index.html          the built page (this is what gets published)
src/page.html       page template
src/atlas.css       layout and parts shared with Rocket Atlas (keep both copies identical)
src/style.css       this page's colours, and the parts only it uses
src/data.js         telescopes, sky objects, calibration figures
src/optics.js       the optics model, no drawing
src/app/*.js        one file per view, joined in order
scripts/build.py    joins the sources into index.html
research/*.json     the gathered specifications, with sources
tests/              model tests and browser tests
```

## Build and test

```
python3 scripts/build.py          # rebuild index.html
node tests/test_optics.js         # textbook checks of the model
node tests/test_sharpness.js      # model sharpness against published figures
node tests/calibrate.js           # model depth against published limits
python3 tests/check_challenges.py # each challenge is solved by the intended telescopes
python3 tests/interact.py         # clicks through every view, control and lesson
python3 tests/overflow.py         # phone-width overflow check
python3 tests/shoot.py all both   # screenshots, desktop and phone, into shots/
```

Browser tests need Python Playwright with Chromium (`pip install playwright && playwright install chromium`). Set `CHROME_PATH` to use another Chrome.
