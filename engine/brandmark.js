// TOWNLIFE custom block wordmark: one letter set used for both the 3D logo and the 2D (canvas/SVG) logo.
// Letters are built from toy blocks on a 5-unit grid, like everything else in the town.
export const PALETTE = {
  ink: '#0E0A16',      // Night Ink (outlines, backgrounds)
  plum: '#1E1036',     // Deep Plum (backgrounds)
  purple: '#7B2FF7',   // Crown Purple (primary)
  violet: '#A970FF',   // Neon Violet (light purple, glows)
  yellow: '#FFC21A',   // Signal Yellow (crown, highlights, buttons)
  white: '#FFFFFF',    // Block White
  mint: '#3BF0C0',     // Street Mint (rare accent: success, "new")
};
export const H = 5, S = 1.35, GAP = 0.55;

const R = (x, y, w, h) => ({ t: 'rect', x, y, w, h });
// each letter: width + pieces (rect | poly | ring)
export const LETTERS = {
  T: { w: 4.3, p: [R(0, H - S, 4.3, S), R((4.3 - S) / 2, 0, S, H - S + 0.05)] },
  O: { w: 4.5, p: [{ t: 'ring', x: 0, y: 0, w: 4.5, h: H, r: 1.55, ir: 0.45 }] },
  W: { w: 5.6, p: [R(0, 0, S, H), R(5.6 - S, 0, S, H), R((5.6 - S) / 2, 0, S, 3.3), R(0, 0, 5.6, S)] },
  N: { w: 4.5, p: [R(0, 0, S, H), R(4.5 - S, 0, S, H), { t: 'poly', pts: [[0.2, H], [S + 0.55, H], [4.3, 0], [4.5 - S - 0.55, 0]] }] },
  L: { w: 3.7, p: [R(0, 0, S, H), R(0, 0, 3.7, S)] },
  I: { w: S, p: [R(0, 0, S, H)] },
  F: { w: 3.9, p: [R(0, 0, S, H), R(0, H - S, 3.9, S), R(0, 1.75, 3.25, 1.25)] },
  E: { w: 3.9, p: [R(0, 0, S, H), R(0, H - S, 3.9, S), R(0, 1.9, 3.35, 1.2), R(0, 0, 3.9, S)] },
};
// single-outline versions of the letters (for seamless 3D faces); O uses its ring piece
const a = (4.3 - S) / 2, m = (5.6 - S) / 2;
export const OUTLINE = {
  T: [[0, H], [4.3, H], [4.3, H - S], [a + S, H - S], [a + S, 0], [a, 0], [a, H - S], [0, H - S]],
  W: [[0, H], [0, 0], [5.6, 0], [5.6, H], [5.6 - S, H], [5.6 - S, S], [m + S, S], [m + S, 3.3], [m, 3.3], [m, S], [S, S], [S, H]],
  N: [[0, 0], [0, H], [S + 0.35, H], [4.5 - S, 1.85], [4.5 - S, H], [4.5, H], [4.5, 0], [4.5 - S - 0.35, 0], [S, H - 1.85], [S, 0]],
  L: [[0, 0], [0, H], [S, H], [S, S], [3.7, S], [3.7, 0]],
  I: [[0, 0], [0, H], [S, H], [S, 0]],
  F: [[0, 0], [0, H], [3.9, H], [3.9, H - S], [S, H - S], [S, 3.0], [3.25, 3.0], [3.25, 1.75], [S, 1.75], [S, 0]],
  E: [[0, 0], [0, H], [3.9, H], [3.9, H - S], [S, H - S], [S, 3.1], [3.35, 3.1], [3.35, 1.9], [S, 1.9], [S, S], [3.9, S], [3.9, 0]],
};
// playful per-letter tilt (deg) and lift, so the word "bounces"
export const JIGGLE = { T: [-3, 0.1], O: [2.5, 0.25], W: [-2, 0], N: [3, 0.2], L: [-2.5, 0.05], I: [0, 0.3], F: [3, 0.1], E: [-3, 0.2] };
export const WORD = ['T', 'O', 'W', 'N', 'L', 'I', 'F', 'E'];
export const isLife = i => i >= 4;

// layout: returns [{ch, x, y}] for 'row' (one line) or 'stack' (TOWN over LIFE, centered)
export function layout(mode = 'row') {
  const line = (chars, y) => { let x = 0; const out = chars.map(ch => { const o = { ch, x, y }; x += LETTERS[ch].w + GAP; return o; }); const w = x - GAP; out.forEach(o => o.x -= w / 2); return { out, w }; };
  if (mode === 'row') { const { out, w } = line(WORD, -H / 2); return { items: out.map((o, i) => ({ ...o, i })), w, h: H }; }
  const a = line(WORD.slice(0, 4), 0.55), b = line(WORD.slice(4), -H - 0.55);
  return { items: [...a.out, ...b.out].map((o, i) => ({ ...o, i })), w: Math.max(a.w, b.w), h: 2 * H + 1.1 };
}
// crown position: centered above the I
// row: above the I. stack: perched on the T, tilted like a hat.
export function crownAt(lay) {
  if (lay.items[0].y === lay.items[4].y) { const it = lay.items[5]; return { x: it.x + S / 2, y: it.y + H + 0.35, rot: 0 }; }
  const it = lay.items[0]; return { x: it.x + 1.35, y: it.y + H + 0.55, rot: 14 };
}
export const CROWN = [[-1.25, 0], [1.25, 0], [1.45, 1.75], [0.7, 0.95], [0, 2.15], [-0.7, 0.95], [-1.45, 1.75]];

// ---------- 2D drawing (canvas) ----------
function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function piecePath(c, pc, pad) {
  if (pc.t === 'rect') rr(c, pc.x - pad, pc.y - pad, pc.w + 2 * pad, pc.h + 2 * pad, 0.32 + pad);
  else if (pc.t === 'poly') { pc.pts.forEach(([x, y], k) => { const ox = (k === 0 || k === 3 ? -1 : 1) * pad, oy = (y > 1 ? 1 : -1) * pad; k ? c.lineTo(x + ox, y + oy) : c.moveTo(x + ox, y + oy); }); c.closePath(); }
  else if (pc.t === 'ring') rr(c, pc.x - pad, pc.y - pad, pc.w + 2 * pad, pc.h + 2 * pad, pc.r + pad);
}
// draws the wordmark into ctx; unit = px per grid unit; cx, cy = center. opts: { mode, outline, shadow, town, life, crown, ink }
export function drawLogo2D(c, cx, cy, unit, o = {}) {
  const P = PALETTE, lay = layout(o.mode || 'row');
  const town = o.town || P.white, life = o.life || P.purple, ink = o.ink || P.ink, crownC = o.crown || P.yellow;
  const pad = o.outline ?? 0.42, depth = o.depth ?? 0.55;
  const toPx = (x, y) => [cx + x * unit, cy - y * unit];
  const each = (fn) => lay.items.forEach(it => { const [jr, jy] = o.flat ? [0, 0] : JIGGLE[it.ch]; c.save(); const [px, py] = toPx(it.x + LETTERS[it.ch].w / 2, it.y + H / 2 + jy); c.translate(px, py); c.rotate(-jr * Math.PI / 180); c.scale(unit, -unit); c.translate(-LETTERS[it.ch].w / 2, -H / 2); fn(it); c.restore(); });
  const fillPieces = (ch, padv, color, holes = true) => { const L = LETTERS[ch]; c.fillStyle = color; for (const pc of L.p) { c.beginPath(); piecePath(c, pc, padv); c.fill(); if (pc.t === 'ring' && holes) { c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); rr(c, pc.x + S - padv, pc.y + S - padv, pc.w - 2 * S + 2 * padv, pc.h - 2 * S + 2 * padv, pc.ir); c.fill(); c.restore(); } } };
  const crownPt = (x, y) => { const cr = crownAt(lay), a = -cr.rot * Math.PI / 180; return toPx(cr.x + x * Math.cos(a) - y * Math.sin(a), cr.y + x * Math.sin(a) + y * Math.cos(a)); };
  const crownPath = (padv) => { c.beginPath(); CROWN.forEach(([x, y], k) => { const [px, py] = crownPt(x * (1 + padv * 0.35), y * (1 + padv * 0.3) - padv * 0.2); k ? c.lineTo(px, py) : c.moveTo(px, py); }); c.closePath(); };
  if (o.crownOn !== false) { c.lineJoin = 'round'; c.fillStyle = ink; crownPath(pad + depth * 0.4); c.lineWidth = unit * (pad + 0.25) * 2; c.strokeStyle = ink; c.stroke(); c.fill(); }
  // outline + extrusion (drawn as offset dark copies)
  each(it => { c.save(); c.translate(0.0, -depth); fillPieces(it.ch, pad, ink, false); c.restore(); fillPieces(it.ch, pad, ink, false); });
  // side shade
  each(it => { c.save(); c.translate(0, -depth * 0.55); fillPieces(it.ch, 0, isLife(it.i) ? (o.lifeSide || '#4A15A8') : (o.townSide || '#B9A6E8')); c.restore(); });
  // faces
  each(it => fillPieces(it.ch, 0, isLife(it.i) ? life : town));
  // gloss strip
  each(it => { c.save(); c.globalAlpha = 0.22; for (const pc of LETTERS[it.ch].p) if (pc.t === 'rect' && pc.h > 1) { c.fillStyle = '#fff'; c.beginPath(); rr(c, pc.x + 0.18, pc.y + pc.h - 0.55, Math.max(0.2, Math.min(pc.w, 1.2) - 0.36), 0.28, 0.14); c.fill(); } c.restore(); });
  if (o.crownOn !== false) {
    c.lineJoin = 'round'; crownPath(0); c.fillStyle = crownC; c.fill();
    for (const k of [2, 4, 6]) { const [x, y] = CROWN[k]; const [px, py] = crownPt(x, y); c.beginPath(); c.arc(px, py, unit * 0.36, 0, 7); c.fillStyle = ink; c.fill(); c.beginPath(); c.arc(px, py, unit * 0.24, 0, 7); c.fillStyle = crownC; c.fill(); }
    c.strokeStyle = 'rgba(14,10,22,0.85)'; c.lineWidth = unit * 0.18; c.beginPath(); c.moveTo(...crownPt(-1.2, 0.5)); c.lineTo(...crownPt(1.2, 0.5)); c.stroke();
  }
  return lay;
}
