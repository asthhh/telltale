# Telltale

Is the crack in your wall growing? Three paper cards and a phone answer in tenths of a millimetre.

After the earthquakes of 23 January and 4 March 2024, people in Almaty filed [about 400 requests](https://krisha.kz/content/news/2024/povrezhdeniya-ot-zemletryaseniy-almatincy-podali-400-zayavok) about damaged homes. The first inspection found nothing serious. But a crack can change later. A crack that stays still is a job for a plasterer. A crack that keeps moving is a job for an engineer. Nobody can see the difference by eye.

![The result page](docs/2-result.png)

## How to use it

1. Print a page and cut out cards A, B and C.
2. Glue A and B on one side of the crack and C on the other, in a row.
3. Take five photos: front, left, right, above, below. Repeat once a month and after an earthquake.

It shows how far the crack opened or closed, how far the sides slid, and nearby earthquakes from the US Geological Survey on the same chart. It prints a dated record for an inspector. English, Russian and Kazakh. Photos never leave the browser.

## How it works

- **Finding the cards** (`js/find.js`). Dark frames are found, then all 25 dots of each card are placed to a small part of a pixel. A dot is solid or a ring. Both have the same centre, so the code that numbers the card costs no accuracy. Two different cards differ in at least four dots.
- **Uneven walls** (`js/measure.js`). A flat-wall calculation fails on rough plaster: in simulation it was wrong by up to 1.8 mm (95th percentile, five photos from wide angles). So Telltale solves the camera positions, the focal length and the tilt and height of each card together. The same test then gives 0.014 mm.
- **Damp paper**. Paper swells. Cards A and B sit on wall that has no crack, so the distance between them cannot change. If it seems to, the paper changed, and the reading is corrected. Without this step the error in the picture test is about six times larger.
- **Refusing**. Blurred, distant, bent or loose cards, too few photos, or photos from one side only give a reason and no number.

Plain JavaScript, no libraries, no server.

## Tests

`npm test` (Node 20 or newer) runs 11 tests. Two larger checks are in `eval/`:

| Check | What it does | Result |
|---|---|---|
| `render.py`, `check.py` | 480 drawn photos of 80 walls, in two sets of 40: slant, blur, noise, uneven light, lens bend, JPEG. The drawing code shares nothing with the reader | cards found in all 480; error 0.02 mm (median), 0.13 mm (worst) |
| `uneven.mjs` | Rough and smooth walls, 1 to 8 photos. Nothing moves, so any reading is an error | five photos: at most 0.02 mm (95th percentile) |

Nothing under 0.1 mm is ever reported as movement. That is not a guarantee: 28 of the drawn walls did not move, and one of them read 0.13 mm, so it was wrongly called moving. It is in the second set (`python3 eval/render.py OUT 40 1`). These tests use three photos per visit; the app asks for five.

## Limits

- These are computer-drawn photos. Real paper can curl and real phones process pictures, so real errors will be larger.
- It measures movement on the surface. It cannot say whether a building is safe.
- Walls also move with heat, cold and damp. Several months of readings mean more than two.
- The Kazakh text needs review by a native editor.

## Related work

[Hairline](https://devpost.com/software/hairline) measures the width of a crack next to a printed marker. Research groups have measured crack movement with [printed plates and desktop software](https://isprs-archives.copernicus.org/articles/XLVI-5-W1-2022/245/2022/). Telltale measures how two sides of a crack move against each other, on uneven walls, with paper and a browser. The name comes from the glass or plaster strips, called tell-tales, that builders fix across cracks.

## Sources

Crack widths and what they usually mean: [BRE](https://www.bre.co.uk/page.jsp?id=3356), Digest 251. Earthquakes: [USGS](https://earthquake.usgs.gov/fdsnws/event/1/).

## Licence

MIT. The Geologica font is under the SIL Open Font License (`fonts/OFL.txt`).
