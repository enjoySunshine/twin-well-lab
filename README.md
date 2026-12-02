# twin-well-lab

Stage floor with two square wells, triangulated by [`earcut`](src/earcut.js).

The regression geometry is in [`test/fixtures/twin-wells.json`](test/fixtures/twin-wells.json):

- outer frame: `(0,0) → (18,0) → (18,12) → (0,12)` — area `216`
- left well: `(2,2) → (6,2) → (6,6) → (2,6)` — area `16`
- right well: `(10,4) → (14,4) → (14,8) → (10,8)` — area `16`
- remaining floor area: `216 - 16 - 16 = 184`

The canonical cut is fourteen triangles with areas
`8, 4, 4, 18, 12, 4, 12, 8, 20, 24, 18, 8, 8, 36`, summing to `184`.
`earcut` returns the exact statement order and `deviation(...)` is `0`.

## Commands

```sh
npm test
npm run test:twin-wells
npm run verify:twin-wells
npm run render:twin-wells
```

- `npm test` runs the full Node test suite, including the new fixture under its four rotations and the dedicated exact-order regression.
- `npm run verify:twin-wells` independently checks every area, index, deviation, center, and squared-edge claim and writes [`twin-well-report.json`](twin-well-report.json).
- `npm run render:twin-wells` writes [`twin-well.svg`](twin-well.svg), the labeled fourteen-piece ledger diagram.

The committed [`twin-well.png`](twin-well.png) is a rasterized version of the SVG, produced with ImageMagick:

```sh
convert -background white twin-well.svg -depth 8 -type TrueColor twin-well.png
```
