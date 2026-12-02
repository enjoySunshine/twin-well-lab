// 复核“18×12 台面、两个 4×4 方洞、十四块三角形”的完整剖分。
// 运行：node verify/twin-wells.mjs
//
// 坐标编号按题面依次展开：
//   0=(0,0) 1=(18,0) 2=(18,12) 3=(0,12)
//   4=(2,2) 5=(6,2) 6=(6,6) 7=(2,6)
//   8=(10,4) 9=(14,4) 10=(14,8) 11=(10,8)
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import earcut, {deviation, flatten} from '../src/earcut.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

export const rings = JSON.parse(
    readFileSync(new URL('../test/fixtures/twin-wells.json', import.meta.url), 'utf8')
);
export const points = rings.flat();

// 题面给出的十四块；indices 是 points 中的顶点编号，顺序与题面三元组一致。
export const pieces = [
    {number: 1, indices: [5, 8, 11], coordinates: [[6, 2], [10, 4], [10, 8]], area: 8},
    {number: 2, indices: [9, 8, 5], coordinates: [[14, 4], [10, 4], [6, 2]], area: 4},
    {number: 3, indices: [5, 4, 0], coordinates: [[6, 2], [2, 2], [0, 0]], area: 4},
    {number: 4, indices: [5, 0, 1], coordinates: [[6, 2], [0, 0], [18, 0]], area: 18},
    {number: 5, indices: [3, 0, 4], coordinates: [[0, 12], [0, 0], [2, 2]], area: 12},
    {number: 6, indices: [3, 4, 7], coordinates: [[0, 12], [2, 2], [2, 6]], area: 4},
    {number: 7, indices: [3, 7, 6], coordinates: [[0, 12], [2, 6], [6, 6]], area: 12},
    {number: 8, indices: [6, 5, 11], coordinates: [[6, 6], [6, 2], [10, 8]], area: 8},
    {number: 9, indices: [9, 5, 1], coordinates: [[14, 4], [6, 2], [18, 0]], area: 20},
    {number: 10, indices: [9, 1, 2], coordinates: [[14, 4], [18, 0], [18, 12]], area: 24},
    {number: 11, indices: [3, 6, 11], coordinates: [[0, 12], [6, 6], [10, 8]], area: 18},
    {number: 12, indices: [3, 11, 10], coordinates: [[0, 12], [10, 8], [14, 8]], area: 8},
    {number: 13, indices: [10, 9, 2], coordinates: [[14, 8], [14, 4], [18, 12]], area: 8},
    {number: 14, indices: [10, 2, 3], coordinates: [[14, 8], [18, 12], [0, 12]], area: 36}
];

export const canonicalIndices = pieces.flatMap(piece => piece.indices);
export const holeCenters = [
    {name: 'left', point: [4, 4], square: [2, 2, 6, 6]},
    {name: 'right', point: [12, 6], square: [10, 4, 14, 8]}
];

export function orientation(a, b, c) {
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

export function triangleArea(coordinates) {
    return Math.abs(orientation(coordinates[0], coordinates[1], coordinates[2])) / 2;
}

export function ringArea(ring) {
    let twice = 0;
    for (let i = 0; i < ring.length; i++) {
        const [x1, y1] = ring[i];
        const [x2, y2] = ring[(i + 1) % ring.length];
        twice += x1 * y2 - y1 * x2;
    }
    return Math.abs(twice) / 2;
}

export function squaredDistance(a, b) {
    return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
}

export function pointInTriangle(p, triangle) {
    const signs = triangle.map((a, i) => {
        const b = triangle[(i + 1) % 3];
        return orientation(a, b, p);
    });
    return signs.every(s => s >= 0) || signs.every(s => s <= 0);
}

function rounded4(value) {
    return Number(value.toFixed(4));
}

export function buildTwinWellReport() {
    const data = flatten(rings);
    const actualIndices = earcut(data.vertices, data.holes, data.dimensions);
    const err = deviation(data.vertices, data.holes, data.dimensions, actualIndices);

    const outerArea = ringArea(rings[0]);
    const leftHoleArea = ringArea(rings[1]);
    const rightHoleArea = ringArea(rings[2]);
    const materialArea = outerArea - leftHoleArea - rightHoleArea;
    const computedPieceAreas = pieces.map(piece => triangleArea(piece.coordinates));
    const pieceAreaSum = computedPieceAreas.reduce((sum, area) => sum + area, 0);

    const centerDelta = [
        holeCenters[1].point[0] - holeCenters[0].point[0],
        holeCenters[1].point[1] - holeCenters[0].point[1]
    ];
    const centerDistanceSquared = squaredDistance(holeCenters[0].point, holeCenters[1].point);
    const holeEdgeSquaredSum = rings.slice(1).reduce((sum, ring) => {
        for (let i = 0; i < ring.length; i++) {
            sum += squaredDistance(ring[i], ring[(i + 1) % ring.length]);
        }
        return sum;
    }, 0);

    const inclusionCases = [
        {label: 'outer rectangle only', includedHoleArea: 0, areaSum: outerArea},
        {label: 'outer + left hole pieces', includedHoleArea: leftHoleArea, areaSum: outerArea + leftHoleArea},
        {label: 'outer + both hole pieces', includedHoleArea: leftHoleArea + rightHoleArea, areaSum: outerArea + leftHoleArea + rightHoleArea}
    ].map(item => ({
        ...item,
        excess: item.areaSum - materialArea,
        relativeDeviation: rounded4((item.areaSum - materialArea) / materialArea)
    }));

    const centersStayEmpty = holeCenters.map(center => ({
        ...center,
        insideHole:
            center.point[0] > center.square[0] && center.point[0] < center.square[2] &&
            center.point[1] > center.square[1] && center.point[1] < center.square[3],
        coveredByPiece: pieces.some(piece => pointInTriangle(center.point, piece.coordinates))
    }));

    const checks = [
        {name: 'outer area is 216', ok: outerArea === 216, detail: String(outerArea)},
        {name: 'each square hole has area 16', ok: leftHoleArea === 16 && rightHoleArea === 16, detail: `${leftHoleArea}, ${rightHoleArea}`},
        {name: 'material area is 184', ok: materialArea === 184, detail: String(materialArea)},
        {name: 'Earcut returns exactly the fourteen stated index triplets in order', ok: JSON.stringify(actualIndices) === JSON.stringify(canonicalIndices), detail: actualIndices.join(',')},
        {name: 'fourteen piece areas match the statement', ok: computedPieceAreas.every((area, i) => area === pieces[i].area), detail: computedPieceAreas.join(',')},
        {name: 'piece area sum is 184', ok: pieceAreaSum === 184, detail: String(pieceAreaSum)},
        {name: 'deviation against the holed polygon is 0', ok: err === 0, detail: String(err)},
        {name: 'wrong inclusion deviations are 0.1739, 0.2609, 0.3478', ok: inclusionCases.map(x => x.relativeDeviation).join(',') === '0.1739,0.2609,0.3478', detail: inclusionCases.map(x => x.relativeDeviation).join(',')},
        {name: 'hole centers are (4,4) and (12,6)', ok: JSON.stringify(holeCenters.map(c => c.point)) === '[[4,4],[12,6]]', detail: JSON.stringify(holeCenters.map(c => c.point))},
        {name: 'center delta is (8,2) and squared distance is 68', ok: centerDelta.join(',') === '8,2' && centerDistanceSquared === 68, detail: `${centerDelta.join(',')}; d²=${centerDistanceSquared}`},
        {name: 'sum of all eight hole edge squared lengths is 128', ok: holeEdgeSquaredSum === 128, detail: String(holeEdgeSquaredSum)},
        {name: 'both centers remain outside all fourteen material triangles', ok: centersStayEmpty.every(c => c.insideHole && !c.coveredByPiece), detail: JSON.stringify(centersStayEmpty)}
    ];

    return {
        generatedAt: new Date().toISOString(),
        geometry: {
            rings,
            points,
            holes: data.holes,
            dimensions: data.dimensions
        },
        areas: {
            outer: outerArea,
            leftHole: leftHoleArea,
            rightHole: rightHoleArea,
            material: materialArea,
            pieceSum: pieceAreaSum
        },
        pieces: pieces.map((piece, i) => ({
            ...piece,
            computedArea: computedPieceAreas[i],
            matchesStatedArea: computedPieceAreas[i] === piece.area
        })),
        earcut: {
            triangleCount: actualIndices.length / 3,
            indices: actualIndices,
            canonicalIndices,
            exactCanonicalMatch: JSON.stringify(actualIndices) === JSON.stringify(canonicalIndices),
            deviation: err
        },
        inclusionCases,
        holeCenters: centersStayEmpty,
        centerGeometry: {delta: centerDelta, squaredDistance: centerDistanceSquared, holeEdgeSquaredSum},
        checks
    };
}

function main() {
    const report = buildTwinWellReport();
    writeFileSync(join(root, 'twin-well-report.json'), JSON.stringify(report, null, 2) + '\n');

    console.log('Twin-well floor verification');
    console.log(`outer=${report.areas.outer}, holes=${report.areas.leftHole}+${report.areas.rightHole}, material=${report.areas.material}`);
    console.log(`pieces=${report.pieces.length}, areaSum=${report.areas.pieceSum}, earcutTriangles=${report.earcut.triangleCount}`);
    console.log(`exact canonical index order: ${report.earcut.exactCanonicalMatch}; deviation=${report.earcut.deviation}`);
    console.log(`wrong inclusion relative deviations: ${report.inclusionCases.map(x => `${x.label}=${x.relativeDeviation}`).join('; ')}`);
    console.log(`centers d²=${report.centerGeometry.squaredDistance}; hole edge d² sum=${report.centerGeometry.holeEdgeSquaredSum}`);

    let failures = 0;
    for (const check of report.checks) {
        console.log(`${check.ok ? 'PASS' : 'FAIL'}  ${check.name}  [${check.detail}]`);
        if (!check.ok) failures++;
    }
    console.log(failures === 0 ? 'All twin-well checks passed; wrote twin-well-report.json.' : `${failures} check(s) failed.`);
    if (failures) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    main();
}
