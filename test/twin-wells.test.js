import test from 'node:test';
import assert from 'node:assert/strict';
import earcut, {deviation, flatten} from '../src/earcut.js';
import rings from './fixtures/twin-wells.json' with {type: 'json'};
import {
    canonicalIndices,
    pieces,
    buildTwinWellReport,
    pointInTriangle,
    holeCenters
} from '../verify/twin-wells.mjs';

function edgeKey(a, b) {
    return a < b ? `${a}:${b}` : `${b}:${a}`;
}

function rotatedRings(rotation) {
    const theta = rotation * Math.PI / 180;
    const c = Math.round(Math.cos(theta));
    const s = Math.round(Math.sin(theta));
    return rings.map(ring => ring.map(([x, y]) => [c * x - s * y, s * x + c * y]));
}

test('twin-wells flatten the outer ring and two hole starts correctly', () => {
    const data = flatten(rings);
    assert.equal(data.dimensions, 2);
    assert.equal(data.vertices.length, 24);
    assert.deepEqual(data.holes, [4, 8]);
});

test('twin-wells Earcut output is the exact fourteen-piece order from the statement', () => {
    const data = flatten(rings);
    const indices = earcut(data.vertices, data.holes, data.dimensions);

    assert.equal(indices.length, 42);
    assert.equal(indices.length / 3, 14);
    assert.deepEqual(indices, canonicalIndices);
    assert.equal(deviation(data.vertices, data.holes, data.dimensions, indices), 0);
});

test('twin-wells piece areas sum to the remaining floor area 184', () => {
    const areas = pieces.map(piece => {
        const [a, b, c] = piece.coordinates;
        const twiceArea = Math.abs(
            (b[0] - a[0]) * (c[1] - a[1]) -
            (b[1] - a[1]) * (c[0] - a[0])
        );
        return twiceArea / 2;
    });

    assert.deepEqual(areas, [8, 4, 4, 18, 12, 4, 12, 8, 20, 24, 18, 8, 8, 36]);
    assert.equal(areas.reduce((sum, area) => sum + area, 0), 184);

    const outerArea = 18 * 12;
    const holeArea = 4 * 4;
    assert.equal(outerArea - 2 * holeArea, 184);
});

test('twin-wells cover every original ring edge exactly once', () => {
    const data = flatten(rings);
    const indices = earcut(data.vertices, data.holes, data.dimensions);
    const edgeCounts = new Map();

    for (let i = 0; i < indices.length; i += 3) {
        for (let k = 0; k < 3; k++) {
            const a = indices[i + k];
            const b = indices[i + (k + 1) % 3];
            const key = edgeKey(a, b);
            edgeCounts.set(key, (edgeCounts.get(key) || 0) + 1);
        }
    }

    let offset = 0;
    for (const ring of rings) {
        for (let i = 0; i < ring.length; i++) {
            const a = offset + i;
            const b = offset + (i + 1) % ring.length;
            assert.equal(edgeCounts.get(edgeKey(a, b)), 1, `boundary edge ${a}-${b} must occur once`);
        }
        offset += ring.length;
    }
});

test('twin-well centers stay in the empty holes and outside all material triangles', () => {
    const data = flatten(rings);
    const indices = earcut(data.vertices, data.holes, data.dimensions);
    const triangles = [];

    for (let i = 0; i < indices.length; i += 3) {
        triangles.push(indices.slice(i, i + 3).map(id => [
            data.vertices[id * 2],
            data.vertices[id * 2 + 1]
        ]));
    }

    for (const center of holeCenters) {
        const [x, y] = center.point;
        const [minX, minY, maxX, maxY] = center.square;
        assert.ok(x > minX && x < maxX && y > minY && y < maxY);
        assert.equal(triangles.some(triangle => pointInTriangle(center.point, triangle)), false);
    }

    assert.deepEqual(holeCenters.map(c => c.point), [[4, 4], [12, 6]]);
    assert.equal((12 - 4) ** 2 + (6 - 4) ** 2, 68);
});

test('twin-wells remain exact and zero-deviation under all quarter rotations', () => {
    for (const rotation of [0, 90, 180, 270]) {
        const data = flatten(rotatedRings(rotation));
        const indices = earcut(data.vertices, data.holes, data.dimensions);
        assert.equal(indices.length / 3, 14, `rotation ${rotation}`);
        assert.ok(deviation(data.vertices, data.holes, data.dimensions, indices) < 1e-12, `rotation ${rotation}`);
    }
});

test('twin-wells verification report has every stated check passing', () => {
    const report = buildTwinWellReport();
    const failed = report.checks.filter(check => !check.ok);
    assert.deepEqual(failed, []);
    assert.equal(report.areas.material, 184);
    assert.equal(report.earcut.exactCanonicalMatch, true);
    assert.deepEqual(report.inclusionCases.map(case_ => case_.relativeDeviation), [0.1739, 0.2609, 0.3478]);
});
