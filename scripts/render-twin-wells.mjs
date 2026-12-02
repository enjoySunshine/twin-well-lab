// Render the twin-well fourteen-piece cut as a standalone SVG ledger diagram.
// Usage: node scripts/render-twin-wells.mjs
// Then optionally rasterize with ImageMagick:
//   convert -background white twin-well.svg twin-well.png
import {writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pieces, rings, holeCenters} from '../verify/twin-wells.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const W = 1560;
const H = 1020;
const S = 40;
const OX = 100;
const OY = 130;
const X = x => OX + x * S;
const Y = y => OY + (12 - y) * S;

const FONT = 'DejaVu Sans';
const palette = [
    '#4e79a7', '#f28e2b', '#e15759', '#76b7b2',
    '#59a14f', '#edc948', '#b07aa1', '#ff9da7',
    '#9c755f', '#bab0ac', '#2f6b4f', '#1f77b4',
    '#d62728', '#9467bd'
];

// Manual badge anchors keep the close pieces 1 and 8 from colliding.
const badgeAnchors = {
    1: [8.6, 4.2],
    2: [10.7, 3.45],
    3: [2.75, 1.45],
    4: [8.0, 0.95],
    5: [0.78, 5.25],
    6: [1.42, 6.72],
    7: [2.75, 8.05],
    8: [6.82, 5.82],
    9: [12.75, 2.15],
    10: [16.65, 5.55],
    11: [5.25, 8.85],
    12: [8.0, 9.35],
    13: [15.35, 7.75],
    14: [10.7, 10.65]
};

const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const point = p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`;

function text(x, y, content, options = {}) {
    const {
        size = 13, fill = '#334155', anchor = 'start', weight = 400,
        halo = false, opacity = 1, style = ''
    } = options;
    const haloAttrs = halo
        ? ` stroke="#ffffff" stroke-width="4" paint-order="stroke" stroke-linejoin="round"`
        : '';
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" opacity="${opacity}"${haloAttrs}${style ? ` style="${style}"` : ''}>${esc(content)}</text>`;
}

const svg = [];
svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Twin-well floor cut into fourteen triangles">`);
svg.push(`<rect width="${W}" height="${H}" fill="#ffffff"/>`);

// Title.
svg.push(text(W / 2, 42, 'Twin-Well Floor · Fourteen-Piece Cut', {size: 28, weight: 800, fill: '#0f172a', anchor: 'middle'}));
svg.push(text(W / 2, 68, 'Outer frame 18 × 12 = 216; two 4 × 4 wells remove 32; remaining floor = 184', {size: 15, fill: '#64748b', anchor: 'middle'}));

// Grid.
const grid = [];
for (let x = 0; x <= 18; x += 2) {
    grid.push(`<line x1="${X(x)}" y1="${Y(0)}" x2="${X(x)}" y2="${Y(12)}" stroke="#eef2f7" stroke-width="1"/>`);
    grid.push(text(X(x), Y(0) + 22, String(x), {size: 11, fill: '#94a3b8', anchor: 'middle'}));
}
for (let y = 0; y <= 12; y += 2) {
    grid.push(`<line x1="${X(0)}" y1="${Y(y)}" x2="${X(18)}" y2="${Y(y)}" stroke="#eef2f7" stroke-width="1"/>`);
    grid.push(text(X(0) - 12, Y(y) + 4, String(y), {size: 11, fill: '#94a3b8', anchor: 'end'}));
}
svg.push(`<g>${grid.join('\n  ')}</g>`);

// Fourteen colored triangles in the exact canonical order.
pieces.forEach((piece, i) => {
    const color = palette[i];
    const pts = piece.coordinates.map(point).join(' ');
    svg.push(`<polygon points="${pts}" fill="${color}" fill-opacity="0.24" stroke="#334155" stroke-width="1.25" stroke-linejoin="round"/>`);
});

// Empty wells are opaque white so the grid and any backing color cannot read as floor.
const wells = rings.slice(1);
for (const ring of wells) {
    const xs = ring.map(p => p[0]);
    const ys = ring.map(p => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    svg.push(`<rect x="${X(minX)}" y="${Y(maxY)}" width="${(maxX - minX) * S}" height="${(maxY - minY) * S}" fill="#ffffff" stroke="#0f172a" stroke-width="2.6"/>`);
}

// Outer frame.
svg.push(`<rect x="${X(0)}" y="${Y(12)}" width="${18 * S}" height="${12 * S}" fill="none" stroke="#0f172a" stroke-width="3.2"/>`);

// Vertex dots.
const allPoints = rings.flat();
for (const [x, y] of allPoints) {
    svg.push(`<circle cx="${X(x)}" cy="${Y(y)}" r="4.2" fill="#0f172a" stroke="#ffffff" stroke-width="1.6"/>`);
}

// Outer corner coordinate labels.
svg.push(text(X(0) - 10, Y(0) - 8, '(0,0)', {size: 13, weight: 700, fill: '#0f172a', anchor: 'end'}));
svg.push(text(X(18) + 10, Y(0) - 8, '(18,0)', {size: 13, weight: 700, fill: '#0f172a', anchor: 'start'}));
svg.push(text(X(18) + 10, Y(12) - 10, '(18,12)', {size: 13, weight: 700, fill: '#0f172a', anchor: 'start'}));
svg.push(text(X(0) - 10, Y(12) - 10, '(0,12)', {size: 13, weight: 700, fill: '#0f172a', anchor: 'end'}));

// Hole centers and empty-well annotations.
for (const center of holeCenters) {
    const [cx, cy] = center.point;
    const sx = X(cx), sy = Y(cy);
    svg.push(`<line x1="${sx - 13}" y1="${sy}" x2="${sx + 13}" y2="${sy}" stroke="#dc2626" stroke-width="2.4"/>`);
    svg.push(`<line x1="${sx}" y1="${sy - 13}" x2="${sx}" y2="${sy + 13}" stroke="#dc2626" stroke-width="2.4"/>`);
    svg.push(`<circle cx="${sx}" cy="${sy}" r="4.5" fill="#dc2626" stroke="#ffffff" stroke-width="1.5"/>`);
    const label = center.name === 'left' ? 'C_L = (4,4)' : 'C_R = (12,6)';
    svg.push(text(sx, sy - 24, label, {size: 14, weight: 800, fill: '#b91c1c', anchor: 'middle'}));
    svg.push(text(sx, sy + 27, 'empty 4 × 4', {size: 12, weight: 700, fill: '#64748b', anchor: 'middle'}));
}

// Piece number badges.
pieces.forEach((piece, i) => {
    const [bx, by] = badgeAnchors[piece.number];
    const cx = X(bx), cy = Y(by);
    const color = palette[i];
    svg.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="16" fill="${color}" stroke="#ffffff" stroke-width="2.5"/>`);
    svg.push(text(cx, cy + 0.5, String(piece.number), {size: 15, weight: 800, fill: '#ffffff', anchor: 'middle'}));
});

// Right ledger panel.
svg.push(`<rect x="900" y="92" width="600" height="894" rx="18" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1.5"/>`);
svg.push(text(928, 132, 'PIECE LEDGER', {size: 21, weight: 800, fill: '#0f172a'}));
svg.push(text(928, 158, 'Numbers are the statement order; areas are triangle areas.', {size: 13, fill: '#64748b'}));
svg.push(text(928, 190, '#', {size: 12, weight: 800, fill: '#94a3b8'}));
svg.push(text(970, 190, 'AREA', {size: 12, weight: 800, fill: '#94a3b8'}));
svg.push(text(1040, 190, 'COORDINATE TRIPLE', {size: 12, weight: 800, fill: '#94a3b8'}));
svg.push(`<line x1="928" y1="202" x2="1472" y2="202" stroke="#e2e8f0" stroke-width="1.5"/>`);

pieces.forEach((piece, i) => {
    const y = 226 + i * 38;
    const color = palette[i];
    svg.push(`<rect x="928" y="${y - 15}" width="22" height="22" rx="6" fill="${color}"/>`);
    svg.push(text(962, y + 1, String(piece.number).padStart(2, '0'), {size: 14, weight: 800, fill: '#0f172a'}));
    svg.push(text(998, y + 1, String(piece.area), {size: 14, weight: 700, fill: '#0f172a'}));
    const coords = piece.coordinates.map(p => `(${p[0]},${p[1]})`).join(' ');
    svg.push(text(1040, y + 1, coords, {size: 12.2, fill: '#334155'}));
});

svg.push(`<line x1="928" y1="760" x2="1472" y2="760" stroke="#e2e8f0" stroke-width="1.5"/>`);
const panelLines = [
    'Canonical Earcut indices:',
    '5,8,11 | 9,8,5 | 5,4,0 | 5,0,1 | 3,0,4 | 3,4,7',
    '3,7,6 | 6,5,11 | 9,5,1 | 9,1,2 | 3,6,11 | 3,11,10',
    '10,9,2 | 10,2,3',
    '',
    'Verification: exact index sequence = true; deviation = 0.',
    'All twelve ring edges occur once; both well centers stay empty.'
];
panelLines.forEach((line, i) => {
    svg.push(text(928, 790 + i * 27, line, {size: i === 0 ? 13 : 12.2, weight: i === 0 ? 800 : 400, fill: i === 0 ? '#0f172a' : '#475569'}));
});

// Bottom-left summary panel.
svg.push(`<rect x="96" y="680" width="756" height="306" rx="18" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1.5"/>`);
svg.push(text(120, 718, 'AREA CHECKS', {size: 19, weight: 800, fill: '#0f172a'}));

const stats = [
    {value: '216', label: 'outer frame', color: '#2563eb'},
    {value: '32', label: 'two wells removed', color: '#dc2626'},
    {value: '184', label: 'floor remaining', color: '#059669'},
    {value: '0', label: 'deviation', color: '#7c3aed'}
];
stats.forEach((stat, i) => {
    const x = 120 + i * 180;
    svg.push(`<rect x="${x}" y="738" width="164" height="88" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.4"/>`);
    svg.push(text(x + 82, 778, stat.value, {size: 34, weight: 800, fill: stat.color, anchor: 'middle'}));
    svg.push(text(x + 82, 807, stat.label, {size: 12.5, weight: 700, fill: '#64748b', anchor: 'middle'}));
});

const notes = [
    '14 piece areas: 8+4+4+18+12+4+12+8+20+24+18+8+8+36 = 184.',
    'Counting excluded wells as added pieces gives sums 216 / 232 / 248;',
    'relative errors versus 184 are 0.1739 / 0.2609 / 0.3478, so holes must be subtracted.',
    'Centers differ by (8,2); squared distance = 64+4 = 68.',
    'Each well has four sides of squared length 16; both wells sum to 8×16 = 128.'
];
notes.forEach((line, i) => {
    svg.push(text(120, 862 + i * 25, line, {size: 13.2, fill: '#334155'}));
});

svg.push('</svg>');

const svgText = svg.join('\n');
writeFileSync(join(root, 'twin-well.svg'), svgText, 'utf8');
console.log(`wrote twin-well.svg (${svgText.length} bytes, ${pieces.length} pieces)`);
