// TownLife engine library: blocky 3D avatars, environments, props, effects and the frame runtime.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { drawLogo2D } from './brandmark.js';
import { STYLE, STYLES, applyStyle } from './styles.js';
export { THREE, STYLE, STYLES };

// ---------- math helpers ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const vlerp = (a, b, t) => a.clone().lerp(b, t);

// ---------- materials / meshes ----------
const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  const { unique, ...rest } = opts;
  if (!unique && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.0, ...rest });
  if (!unique) matCache.set(key, m);
  return m;
}
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
export function box(w, h, d, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(boxGeo, material);
  m.scale.set(w, h, d); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
// rounded (bevelled) box with real dimensions; geometry cached by size
const rgeo = new Map();
export function rbox(w, h, d, material, x = 0, y = 0, z = 0, parent, r = 0.06) {
  const q = v => Math.max(0.01, Math.round(v * 50) / 50);
  w = q(w); h = q(h); d = q(d); r = Math.min(r, Math.min(w, h, d) * 0.3);
  const k = `${w},${h},${d},${r.toFixed(3)}`;
  if (!rgeo.has(k)) rgeo.set(k, new RoundedBoxGeometry(w, h, d, r > 0.12 ? 5 : 2, r));
  const m = new THREE.Mesh(rgeo.get(k), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
// glossy toy-plastic material (clearcoat), cached
const pmCache = new Map();
export function pmat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!opts.unique && pmCache.has(key)) return pmCache.get(key);
  const { unique, ...rest } = opts;
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.35, ...rest });
  if (!unique) pmCache.set(key, m);
  return m;
}
// ---------- Roblox parts (v7): studs ----------
const studGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
// real studs on top of a part: w x d = size of the top face, y = height of the face
export function studs(w, d, material, x = 0, y = 0, z = 0, parent, step = 0.5) {
  const nx = Math.max(1, Math.round(w / step)), nz = Math.max(1, Math.round(d / step)), sx = w / nx, sz = d / nz, q = Math.min(sx, sz) * 0.58, h = q * 0.3;
  const im = new THREE.InstancedMesh(studGeo, material, nx * nz), m = new THREE.Matrix4(); let n = 0;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { m.makeScale(q, h, q).setPosition((i + 0.5) * sx - w / 2, h / 2, (k + 0.5) * sz - d / 2); im.setMatrixAt(n++, m); }
  im.position.set(x, y, z); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; if (parent) parent.add(im); return im;
}
// a brick: rounded part + studs on top
export function brick(w, h, d, material, x = 0, y = 0, z = 0, parent, step = 0.5) { const g = new THREE.Group(); g.position.set(x, y, z); rbox(w, h, d, material, 0, 0, 0, g, 0.05); studs(w * 0.96, d * 0.96, material, 0, h / 2, 0, g, step); if (parent) parent.add(g); return g; }
// studded baseplate material for big flat ground (size = plane size, step = stud spacing)
export function studMat(color, size = 400, step = 0.9) {
  const t = canvasTex(128, 128, (c) => { c.fillStyle = color; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.arc(67, 69, 37, 0, 7); c.fill(); c.fillStyle = color; c.beginPath(); c.arc(63, 62, 35, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.13)'; c.fill(); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(size / step, size / step); t.anisotropy = 16;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 });
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export function textTex(text, { w = 1024, h = 256, bg = '#ffd93b', fg = '#2b1a4a', font = '900 150px "Arial Black", Arial' } = {}) {
  return canvasTex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 6); });
}
export function glowSprite(color = 'rgba(255,255,255,1)', size = 4) {
  const tex = canvasTex(256, 256, (c, w) => { const g = c.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(size, size, 1); return s;
}

// ---------- faces ----------
// expressions: smile happy talk sad teary deadpan confused surprised shock angry determined sleep
function drawFace(ctx, S, expr, o) {
  ctx.clearRect(0, 0, S, S);
  const eye = o.eye || '#2a1c15';
  const ex = [0.31 * S, 0.69 * S], ey = 0.47 * S;
  let er = 0.06 * S;
  if (expr === 'surprised' || expr === 'shock') er = 0.075 * S;
  for (const x of ex) {
    if (expr === 'wink' && x === ex[0]) { ctx.strokeStyle = eye; ctx.lineWidth = 0.035 * S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 0.07 * S, ey - 0.05 * S); ctx.lineTo(x + 0.06 * S, ey); ctx.lineTo(x - 0.07 * S, ey + 0.05 * S); ctx.stroke(); continue; }
    if (o.eyeStyle === 'smug' && !['sleep', 'shock', 'cool'].includes(expr)) {   // classic smug Roblox eyes (the hero reference): white block, black pupil, heavy lid
      const wide = expr === 'surprised', w = 0.19 * S, h = (wide ? 0.19 : 0.115) * S, x0 = x - w / 2, y0 = ey - h * 0.45;
      ctx.fillStyle = '#fff'; ctx.fillRect(x0, y0, w, h); ctx.fillStyle = eye; ctx.fillRect(x - 0.052 * S, y0, 0.104 * S, h); ctx.fillStyle = '#fff'; ctx.fillRect(x + 0.012 * S, y0 + 0.03 * S, 0.026 * S, 0.026 * S);
      if (!wide) { ctx.fillStyle = eye; ctx.fillRect(x0 - 0.012 * S, y0 - 0.03 * S, w + 0.024 * S, 0.036 * S); }
      continue; }
    if (o.eyeStyle === 'oval' && !['sleep', 'shock', 'deadpan', 'cool'].includes(expr)) {
      const rx = 0.06 * S, ry = (expr === 'surprised' ? 0.108 : expr === 'happy' ? 0.085 : 0.097) * S;
      ctx.fillStyle = eye; ctx.beginPath(); ctx.ellipse(x, ey, rx, ry, 0, 0, 7); ctx.fill();
      if (o.iris) { const gr = ctx.createLinearGradient(0, ey - ry, 0, ey + ry); gr.addColorStop(0, eye); gr.addColorStop(1, o.iris); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, ey + ry * 0.12, rx * 0.78, ry * 0.78, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.beginPath(); ctx.ellipse(x + rx * 0.3, ey - ry * 0.42, rx * 0.4, ry * 0.27, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x - rx * 0.32, ey + ry * 0.45, rx * 0.17, 0, 7); ctx.fill();
      if (o.lashes) { ctx.strokeStyle = eye; ctx.lineWidth = 0.02 * S; ctx.lineCap = 'round'; const sd = x < S / 2 ? -1 : 1; for (const k of [0, 1]) { ctx.beginPath(); ctx.moveTo(x + sd * rx * (0.55 + k * 0.3), ey - ry * (0.75 - k * 0.3)); ctx.lineTo(x + sd * rx * (1.05 + k * 0.35), ey - ry * (1.0 - k * 0.3)); ctx.stroke(); } }
      continue; }
    if (o.eyeStyle === 'block' && expr !== 'sleep' && expr !== 'shock' && expr !== 'deadpan') { const w = 0.08 * S, h = (expr === 'surprised' ? 0.2 : 0.16) * S; ctx.fillStyle = eye; ctx.fillRect(x - w / 2, ey - h / 2, w, h); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fillRect(x + w * 0.02, ey - h / 2 + 0.018 * S, 0.028 * S, 0.035 * S); continue; }
    if (expr === 'sleep') { ctx.strokeStyle = eye; ctx.lineWidth = 0.03 * S; ctx.beginPath(); ctx.arc(x, ey - 0.02 * S, er, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); continue; }
    if (expr === 'shock') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, ey, er * 1.45, 0, 7); ctx.fill(); }
    ctx.fillStyle = eye; ctx.beginPath(); ctx.arc(x, ey, er, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(x + er * 0.35, ey - er * 0.35, er * 0.3, 0, 7); ctx.fill();
    if (expr === 'deadpan') { ctx.fillStyle = o.skinLid; ctx.fillRect(x - er * 1.3, ey - er * 1.4, er * 2.6, er * 1.25); ctx.fillStyle = eye; ctx.fillRect(x - er * 1.2, ey - er * 0.2, er * 2.4, er * 0.28); }
  }
  if (expr === 'cool') { ctx.fillStyle = '#0c0c0c'; for (const x of ex) ctx.fillRect(x - 0.12 * S, ey - 0.08 * S, 0.24 * S, 0.14 * S); ctx.fillRect(ex[0], ey - 0.07 * S, ex[1] - ex[0], 0.04 * S); ctx.fillRect(0.08 * S, ey - 0.08 * S, 0.84 * S, 0.035 * S); ctx.fillStyle = '#5a5a5a'; for (const x of ex) { ctx.fillRect(x - 0.08 * S, ey - 0.05 * S, 0.035 * S, 0.035 * S); ctx.fillRect(x - 0.045 * S, ey - 0.015 * S, 0.035 * S, 0.035 * S); } }
  ctx.strokeStyle = o.brow; ctx.lineWidth = 0.045 * S; ctx.lineCap = 'round';
  const by = ey - 0.152 * S;
  const brow = (x, dy1, dy2) => { ctx.beginPath(); ctx.moveTo(x - 0.075 * S, by + dy1 * S); ctx.lineTo(x + 0.075 * S, by + dy2 * S); ctx.stroke(); };
  if (expr === 'sad' || expr === 'teary') { brow(ex[0], 0.02, -0.03); brow(ex[1], -0.03, 0.02); }
  else if (expr === 'confused') { brow(ex[0], -0.05, -0.06); brow(ex[1], 0.02, 0.02); }
  else if (expr === 'surprised' || expr === 'shock') { brow(ex[0], -0.05, -0.06); brow(ex[1], -0.06, -0.05); }
  else if (expr === 'deadpan') { brow(ex[0], 0.03, 0.03); brow(ex[1], 0.03, 0.03); }
  else if (expr === 'angry' || expr === 'determined') { brow(ex[0], -0.03, 0.03); brow(ex[1], 0.03, -0.03); }
  else if (expr === 'rage') { ctx.lineWidth = 0.065 * S; brow(ex[0], -0.03, 0.06); brow(ex[1], 0.06, -0.03); }
  else if (expr !== 'sleep') { brow(ex[0], 0, -0.01); brow(ex[1], -0.01, 0); }
  if (o.blush) { ctx.fillStyle = o.blush === true ? 'rgba(255,120,120,.28)' : o.blush; for (const x of [0.2, 0.8]) { ctx.beginPath(); ctx.ellipse(x * S, 0.62 * S, 0.07 * S, 0.04 * S, 0, 0, 7); ctx.fill(); } }
  if (o.glasses) { ctx.strokeStyle = o.glasses; ctx.lineWidth = 0.025 * S; for (const x of ex) ctx.strokeRect(x - 0.1 * S, ey - 0.08 * S, 0.2 * S, 0.16 * S); ctx.beginPath(); ctx.moveTo(ex[0] + 0.1 * S, ey); ctx.lineTo(ex[1] - 0.1 * S, ey); ctx.stroke(); }
  if (o.mustache) { ctx.fillStyle = o.mustache; ctx.beginPath(); ctx.ellipse(0.43 * S, 0.6 * S, 0.09 * S, 0.035 * S, 0.15, 0, 7); ctx.ellipse(0.57 * S, 0.6 * S, 0.09 * S, 0.035 * S, -0.15, 0, 7); ctx.fill(); }
  if (o.freckles) {
    ctx.fillStyle = '#d08a63';
    for (const [x, y] of [[.2, .6], [.25, .63], [.22, .66], [.8, .6], [.75, .63], [.78, .66]]) { ctx.beginPath(); ctx.arc(x * S, y * S, 0.012 * S, 0, 7); ctx.fill(); }
  }
  ctx.strokeStyle = eye; ctx.fillStyle = eye; ctx.lineWidth = 0.032 * S;
  const mx = 0.5 * S, my = 0.69 * S;
  if (expr === 'smile' && o.eyeStyle === 'smug') { ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(mx - 0.1 * S, my + 0.03 * S); ctx.quadraticCurveTo(mx + 0.07 * S, my + 0.06 * S, mx + 0.15 * S, my - 0.045 * S); ctx.stroke(); }
  else if (expr === 'smile' || expr === 'sleep' || expr === 'cool') {   // the classic wide smile with little cheek marks
    ctx.lineWidth = 0.036 * S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(mx, my - 0.115 * S, 0.17 * S, 0.17 * Math.PI, 0.83 * Math.PI); ctx.stroke();
    ctx.lineWidth = 0.026 * S; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(mx + sd * 0.125 * S, my - 0.035 * S); ctx.lineTo(mx + sd * 0.17 * S, my - 0.05 * S); ctx.stroke(); }
  }
  else if (expr === 'happy' || expr === 'talk' || expr === 'wink') {
    const open = expr === 'talk' ? 0.06 : 0.11;
    ctx.beginPath(); ctx.moveTo(mx - 0.13 * S, my - 0.03 * S); ctx.quadraticCurveTo(mx, my + open * 2 * S, mx + 0.13 * S, my - 0.03 * S); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(mx - 0.1 * S, my - 0.03 * S, 0.2 * S, 0.035 * S);
    ctx.fillStyle = '#e86a7a'; ctx.beginPath(); ctx.arc(mx, my + open * 0.9 * S, 0.045 * S, 0, 7); ctx.fill();
  }
  else if (expr === 'rage') { ctx.beginPath(); ctx.roundRect(mx - 0.17 * S, my - 0.05 * S, 0.34 * S, 0.2 * S, 0.05 * S); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(mx - 0.14 * S, my - 0.045 * S, 0.28 * S, 0.045 * S); ctx.fillRect(mx - 0.12 * S, my + 0.1 * S, 0.24 * S, 0.035 * S); ctx.fillStyle = '#d8404a'; ctx.fillRect(mx - 0.08 * S, my + 0.055 * S, 0.16 * S, 0.045 * S); }
  else if (expr === 'sad' || expr === 'teary') { ctx.beginPath(); ctx.arc(mx, my + 0.08 * S, 0.08 * S, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke(); }
  else if (expr === 'deadpan' || expr === 'determined') { ctx.beginPath(); ctx.moveTo(mx - 0.08 * S, my); ctx.lineTo(mx + 0.08 * S, my); ctx.stroke(); }
  else if (expr === 'angry') { ctx.beginPath(); ctx.arc(mx, my + 0.07 * S, 0.07 * S, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke(); }
  else if (expr === 'confused') { ctx.beginPath(); ctx.moveTo(mx - 0.09 * S, my + 0.01 * S); ctx.quadraticCurveTo(mx - 0.03 * S, my - 0.03 * S, mx, my); ctx.quadraticCurveTo(mx + 0.04 * S, my + 0.03 * S, mx + 0.09 * S, my - 0.02 * S); ctx.stroke(); }
  else if (expr === 'surprised') { ctx.beginPath(); ctx.ellipse(mx, my + 0.01 * S, 0.045 * S, 0.06 * S, 0, 0, 7); ctx.fill(); }
  else if (expr === 'shock') { ctx.beginPath(); ctx.ellipse(mx, my + 0.03 * S, 0.07 * S, 0.1 * S, 0, 0, 7); ctx.fill(); }
  if (expr === 'teary') {
    ctx.fillStyle = '#6ec6ff';
    for (const x of ex) { ctx.beginPath(); ctx.moveTo(x + 0.03 * S, ey + 0.07 * S); ctx.quadraticCurveTo(x + 0.06 * S, ey + 0.14 * S, x + 0.03 * S, ey + 0.15 * S); ctx.quadraticCurveTo(x, ey + 0.14 * S, x + 0.03 * S, ey + 0.07 * S); ctx.fill(); }
  }
}


// ---------- voxel hair for every style (v5): a shell of small rounded cubes, like the hero's curls ----------
// style params: c = center y, rx/rz radii, up/low = vertical radius above/below center, cyl = straight hang below center (long hair),
// st = cube size, nz = shape noise, fringe = forehead line, side/back = lowest y at the sides / back, top = where a hat sits
export const HAIR_STYLES = {
  short:  { c: 0.86, rx: 0.63, rz: 0.65, up: 0.40, low: 0.42, st: 0.13, nz: 0.10, fringe: 1.02, side: 0.72, back: 0.5, top: 1.24 },
  side:   { c: 0.86, rx: 0.64, rz: 0.65, up: 0.44, low: 0.42, st: 0.13, nz: 0.10, fringe: 0.98, side: 0.72, back: 0.5, top: 1.26, part: true },
  messy:  { c: 0.88, rx: 0.66, rz: 0.67, up: 0.52, low: 0.44, st: 0.15, nz: 0.34, fringe: 0.96, side: 0.70, back: 0.5, top: 1.36, spikes: 9 },
  spiky:  { c: 0.88, rx: 0.64, rz: 0.66, up: 0.46, low: 0.42, st: 0.14, nz: 0.22, fringe: 1.0, side: 0.72, back: 0.5, top: 1.34, spikes: 16 },
  curly:  { c: 0.95, rx: 0.74, rz: 0.75, up: 0.74, low: 0.6, st: 0.17, nz: 0.24, fringe: 1.0, side: 0.58, back: 0.42, top: 1.62 },
  long:   { c: 0.90, rx: 0.68, rz: 0.69, up: 0.44, low: 0.9, st: 0.14, nz: 0.12, fringe: 0.98, side: 0.06, back: 0.0, top: 1.3, cyl: true },
  bun:    { c: 0.88, rx: 0.64, rz: 0.66, up: 0.42, low: 0.45, st: 0.13, nz: 0.08, fringe: 1.0, side: 0.68, back: 0.45, top: 1.3, bun: [0, 1.36, -0.42, 0.3] },
  puff:   { c: 1.02, rx: 0.86, rz: 0.84, up: 0.76, low: 0.5, st: 0.17, nz: 0.18, fringe: 1.06, side: 0.62, back: 0.48, top: 1.72 },
  bob:    { c: 0.90, rx: 0.70, rz: 0.70, up: 0.44, low: 0.7, st: 0.14, nz: 0.08, fringe: 0.98, side: 0.3, back: 0.25, top: 1.3, cyl: true },
  ponytail: { c: 0.88, rx: 0.64, rz: 0.66, up: 0.42, low: 0.45, st: 0.13, nz: 0.08, fringe: 1.0, side: 0.68, back: 0.45, top: 1.3, tail: true },
};
function voxelHair(head, o, P, capY) {
  const base = new THREE.Color(o.hairColor || '#3b1e10');
  const shades = [base.clone(), base.clone().offsetHSL(0.005, 0.02, 0.05), base.clone().offsetHSL(0, 0, -0.03), base.clone().offsetHSL(0.01, 0.03, 0.09)];
  const st = P.st, cz = -0.05, seed = o.seed || 7;
  const hash = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + seed * 13.3) * 43758.5453; return v - Math.floor(v); };
  const inside = (i, j, k) => {
    const x = i * st, y = P.c + j * st, z = cz + k * st, zf = z + 0.05;
    const n = 1 + (hash(Math.floor(i / 2), Math.floor(j / 2), Math.floor(k / 2)) - 0.5) * P.nz;
    const dy = y - P.c, ry = dy >= 0 ? P.up : P.low;
    const e = (x / P.rx) ** 2 + (z / P.rz) ** 2 + (P.cyl && dy < 0 ? 0 : (dy / ry) ** 2);
    if (e > n * n) return false;
    if (P.cyl && dy < -P.low) return false;
    if (capY != null && y > capY) return false;
    const atSide = Math.abs(x) > 0.5, atBack = zf < -0.15;
    if (y < (atBack ? P.back : atSide ? P.side : 0.9)) return false;
    if (zf > 0.1 && y < P.fringe && Math.abs(x) < 0.5) return false;      // the face stays clear
    if (zf > 0.32 && y < 0.82) return false;
    if (y < 0.8 && Math.abs(x) < 0.44 && zf > -0.25) return false;          // cheeks / jaw
    if (P.part && zf > 0.1 && y < P.fringe + 0.1 && x > 0.12 && x < 0.5) return false;  // side part
    return true;
  };
  const R = Math.ceil(1.0 / st) + 1, cells = [];
  for (let i = -R; i <= R; i++) for (let j = -R - 4; j <= R; j++) for (let k = -R; k <= R; k++) {
    if (!inside(i, j, k)) continue;
    if (inside(i + 1, j, k) && inside(i - 1, j, k) && inside(i, j + 1, k) && inside(i, j - 1, k) && inside(i, j, k + 1) && inside(i, j, k - 1)) continue;
    cells.push([i, j, k]);
  }
  const extra = [];
  const hr = rng(seed * 3 + 1);
  if (P.spikes && capY == null) for (let s = 0; s < P.spikes; s++) { const x = (hr() - 0.5) * 0.9, z = (hr() - 0.6) * 0.9; for (let h = 0; h < 2 + Math.floor(hr() * 2); h++) extra.push([x + (hr() - 0.5) * 0.05, P.c + P.up * 0.85 + h * st * 0.9, z, st * (1.15 - h * 0.18)]); }
  if (P.bun && capY == null) { const [bx, by, bz, br] = P.bun; for (let a = 0; a < 26; a++) { const u = hr() * Math.PI * 2, v = Math.acos(2 * hr() - 1); extra.push([bx + br * Math.sin(v) * Math.cos(u), by + br * Math.cos(v), bz + br * Math.sin(v) * Math.sin(u), st * 1.35]); } }
  if (P.tail) for (let h = 0; h < 7; h++) extra.push([(hr() - 0.5) * 0.06, 1.0 - h * 0.13, -0.74 - Math.sin(h * 0.4) * 0.1, st * (1.5 - h * 0.08)]);
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.16);
  const im = new THREE.InstancedMesh(geo, pmat('#ffffff', { roughness: 0.55 }), cells.length + extra.length + 4);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  let n = 0;
  const put = (x, y, z, s) => { ps.set(x, y, z); sc.setScalar(s); m4.compose(ps, q, sc); im.setMatrixAt(n, m4); const h = hash(x * 9, y * 9, z * 9); im.setColorAt(n, shades[h < 0.45 ? 0 : h < 0.7 ? 1 : h < 0.9 ? 2 : 3]); n++; };
  for (const [i, j, k] of cells) { const h = hash(i, j, k); put(i * st + (h - 0.5) * 0.025, P.c + j * st + (hash(k, i, j) - 0.5) * 0.03, cz + k * st, st * (1.12 + h * 0.2)); }
  for (const [x, y, z, s] of extra) put(x, y, z, s);
  im.count = n; im.castShadow = true; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  head.add(im);
  return im;
}

// ---------- printed shirts (v7), like Roblox classic clothing ----------
const _decor = new Map();
export const DECOR = ['band', 'star', 'number', 'flannel', 'zip', 'pocket', 'bolt', 'heart', 'split', 'smiley'];
function decorMat(kind, shirt, seed) {
  const key = [kind, shirt, seed % 90].join(); if (_decor.has(key)) return _decor.get(key);
  const base = new THREE.Color(shirt || '#888'), hsl = base.getHSL({}), lite = hsl.l > 0.62, acc = lite ? '#' + base.clone().offsetHSL(0.5, 0.3, -0.35).getHexString() : '#ffffff', dk = '#' + base.clone().offsetHSL(0, 0, -0.13).getHexString();
  const tex = canvasTex(512, 580, (c, w, h) => {
    const X = w / 2, T = (t, x, y, px, col) => { c.font = `900 ${px}px "Arial Black", Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, x, y); };
    const poly = (pts, col) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = col; c.fill(); };
    const star = (x, y, r, col) => poly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), col);
    const buttons = (x, col, n = 4) => { for (let i = 0; i < n; i++) { c.fillStyle = col; c.beginPath(); c.arc(x, 130 + i * 110, 13, 0, 7); c.fill(); } };
    const suit = (tie) => { poly([[X - 105, 0], [X + 105, 0], [X, 300]], '#ffffff'); poly([[X - 24, 20], [X + 24, 20], [X + 15, 62], [X + 32, 230], [X, 275], [X - 32, 230], [X - 15, 62]], tie); poly([[X - 170, 0], [X - 100, 0], [X, 310], [X - 60, 250]], dk); poly([[X + 170, 0], [X + 100, 0], [X, 310], [X + 60, 250]], dk); c.fillStyle = dk; c.fillRect(X - 3, 305, 6, 275); buttons(X + 24, '#d8b04a', 0); c.fillStyle = '#d8b04a'; for (const y of [360, 450]) { c.beginPath(); c.arc(X + 26, y, 12, 0, 7); c.fill(); } };
    ({
      band() { c.fillStyle = acc; c.fillRect(0, 190, w, 110); c.fillStyle = dk; c.fillRect(0, 180, w, 14); c.fillRect(0, 296, w, 14); },
      star() { star(X, 245, 130, dk); star(X, 235, 122, acc); },
      number() { c.lineJoin = 'round'; c.font = '900 270px "Arial Black", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 26; c.strokeStyle = dk; const n = String(1 + seed % 23); c.strokeText(n, X, 265); c.fillStyle = acc; c.fillText(n, X, 265); },
      flannel() { c.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 4; i++) { c.fillRect(40 + i * 128, 0, 50, h); c.fillRect(0, 50 + i * 145, w, 55); } c.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 4; i++) { c.fillRect(105 + i * 128, 0, 7, h); c.fillRect(0, 135 + i * 145, w, 7); } c.fillStyle = dk; c.fillRect(X - 4, 0, 8, h); buttons(X, '#ffffff'); },
      zip() { c.fillStyle = dk; c.fillRect(X - 15, 0, 30, h); c.fillStyle = '#e6e6e6'; for (let y = 6; y < h; y += 18) c.fillRect(X - 8, y, 16, 8); c.fillRect(X - 13, 70, 26, 50); poly([[60, 400], [170, 350], [170, 366], [60, 416]], dk); poly([[452, 400], [342, 350], [342, 366], [452, 416]], dk); },
      pocket() { c.fillStyle = dk; c.beginPath(); c.roundRect(310, 130, 130, 145, 14); c.fill(); c.fillStyle = acc; c.fillRect(310, 130, 130, 22); },
      bolt() { const b = [[300, 70], [150, 290], [245, 290], [205, 450], [370, 215], [270, 215]]; poly(b.map(([x, y]) => [x + 9, y + 10]), dk); poly(b, '#ffd21f'); },
      heart() { c.fillStyle = acc; c.beginPath(); c.moveTo(X, 370); c.bezierCurveTo(X - 230, 220, X - 110, 90, X, 180); c.bezierCurveTo(X + 110, 90, X + 230, 220, X, 370); c.fill(); },
      split() { c.fillStyle = acc; c.fillRect(0, 0, w, 150); c.fillStyle = dk; c.fillRect(0, 146, w, 14); },
      smiley() { c.fillStyle = '#ffd21f'; c.beginPath(); c.arc(X, 245, 130, 0, 7); c.fill(); c.fillStyle = '#1b1020'; c.fillRect(X - 58, 185, 28, 56); c.fillRect(X + 30, 185, 28, 56); c.lineWidth = 18; c.lineCap = 'round'; c.strokeStyle = '#1b1020'; c.beginPath(); c.arc(X, 250, 78, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); },
      suit() { suit(['#d62839', '#2f6fd6', '#7b2ff7'][seed % 3]); },
      police() { poly([[X - 24, 0], [X + 24, 0], [X + 28, 220], [X, 262], [X - 28, 220]], '#0c1830'); star(385, 160, 62, '#ffd21f'); c.fillStyle = dk; c.fillRect(70, 130, 130, 95); c.fillStyle = '#ffffff'; c.fillRect(85, 105, 100, 20); T('POLICE', X, 400, 88, '#ffffff'); },
      medic() { c.fillStyle = '#e53935'; c.fillRect(352, 110, 36, 116); c.fillRect(312, 150, 116, 36); c.strokeStyle = '#39424e'; c.lineWidth = 15; c.beginPath(); c.moveTo(150, 0); c.bezierCurveTo(130, 230, 250, 250, 240, 330); c.stroke(); c.fillStyle = '#aeb9c4'; c.beginPath(); c.arc(240, 350, 30, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(X - 3, 0, 6, h); },
      chef() { c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(X - 120, 0, 6, h); poly([[X - 90, 0], [X + 90, 0], [X, 95]], '#e53935'); buttons(X - 65, '#2b2d42'); buttons(X + 65, '#2b2d42'); },
      fire() { for (const y of [200, 400]) { c.fillStyle = '#f7ff3c'; c.fillRect(0, y, w, 74); c.fillStyle = '#d5dde2'; c.fillRect(0, y + 22, w, 30); } c.fillStyle = '#1b1b1b'; c.fillRect(X - 9, 0, 18, h); },
      overalls() { c.fillStyle = '#2f5fa8'; c.fillRect(85, 210, 342, 370); c.fillRect(100, 0, 66, 230); c.fillRect(346, 0, 66, 230); c.fillStyle = '#244b87'; c.fillRect(165, 280, 182, 140); c.fillStyle = '#ffd21f'; for (const x of [133, 379]) { c.beginPath(); c.arc(x, 235, 20, 0, 7); c.fill(); } },
      apron() { c.fillStyle = '#fff7e6'; c.fillRect(100, 130, 312, 450); c.fillRect(130, 0, 40, 140); c.fillRect(342, 0, 40, 140); c.fillStyle = '#d9b98a'; c.fillRect(170, 340, 172, 120); },
      mail() { c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(300, 110, 150, 100, 8); c.fill(); c.strokeStyle = '#e53935'; c.lineWidth = 10; c.beginPath(); c.moveTo(302, 114); c.lineTo(375, 170); c.lineTo(448, 114); c.stroke(); buttons(X - 60, '#ffd21f'); },
    }[kind] || (() => {}))();
    const sh = c.createLinearGradient(0, h * 0.6, 0, h); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.14)'); c.fillStyle = sh; c.fillRect(0, h * 0.6, w, h * 0.4);
  });
  const m = new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: 0.5, clearcoat: 0.55, clearcoatRoughness: 0.35, polygonOffset: true, polygonOffsetFactor: -1 }); _decor.set(key, m); return m;
}

// ---------- avatar ----------
// o: skin, hair(messy|short|long|puff|curly|none), logo (chest TownLife logo), cargo, soles, cuffs, eyeStyle('block'), hairColor, brow, shirt, shirtDark, hoodie, hoodUp, sleeve(short|long),
//    pants, shorts, shoes, cap, freckles, seed, expr, eye
export function makeAvatar(o) {
  if (STYLE === 'old') o = { ...o, roblox: true, eyeStyle: undefined, iris: null, decor: null, hair: { spiky: 'messy', curly: 'messy', voxel: 'messy', bob: 'long', ponytail: 'long' }[o.hair] || o.hair, jacket: null, lashes: false, blush: false, detail: false };   // 2008 look: round head, simple face, plain clothes
  const box = (w, h, d, m, x, y, z, p) => rbox(w, h, d, m, x, y, z, p, w < 0.35 && h < 0.35 && d < 0.35 ? 0.05 : 0.075);
  const mat = (c, op = {}) => pmat(c, op);
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.userData.avatar = true;
  const skinMat = mat(o.skin, { unique: true, clearcoat: 0.25, roughness: 0.55 });
  const shirtMat = o.stripes ? stripeMat(o.stripes, 5) : mat(o.shirt), sleeveMat = o.stripes ? stripeMat(o.stripes, 3.5) : o.jacket ? mat(o.jacket) : shirtMat, pantsMat = mat(o.pants), shoeMat = mat(o.shoes || '#f2f2f2');
  const hairMat = mat(o.hairColor || '#1a1a1a');
  const legs = [], soles = [];
  for (const side of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(side * 0.31, 1.5, 0); g.add(p);
    if (o.shorts) { box(0.61, 0.66, 0.66, pantsMat, 0, -0.33, 0, p); box(0.58, 0.7, 0.62, skinMat, 0, -0.92, 0, p); }
    else box(0.61, 1.3, 0.66, pantsMat, 0, -0.65, 0, p);
    box(0.63, 0.32, 0.74, shoeMat, 0, -1.34, 0.03, p);
    const sol = o.soles ?? (o.detail === false ? null : '#f4f4f4');
    if (sol) { soles.push(box(0.65, 0.09, 0.77, mat(sol), 0, -1.465, 0.03, p), box(0.26, 0.1, 0.04, mat(sol), 0, -1.3, 0.4, p)); }
    if (o.cargo && !o.shorts) { box(0.08, 0.36, 0.36, mat(o.cargo === true ? o.pants : o.cargo), side * 0.32, -0.55, 0, p); box(0.66, 0.14, 0.68, pantsMat, 0, -1.18, 0, p); }
    legs.push(p);
  }
  const jacketMat = o.jacket ? mat(o.jacket) : null;
  const torso = box(1.26, 1.45, 0.68, jacketMat || shirtMat, 0, 2.225, 0, g);
  if (jacketMat) { box(0.46, 1.38, 0.05, shirtMat, 0, 2.24, 0.325, g); for (const sx of [-1, 1]) box(0.08, 1.38, 0.06, mat(new THREE.Color(o.jacket).offsetHSL(0, 0, -0.12).getStyle()), sx * 0.27, 2.24, 0.335, g); }
  if (!o.hoodie && !o.stripes && o.detail !== false) {
    const dk = new THREE.Color(o.shirt || '#888').offsetHSL(0, 0, -0.1).getStyle();
    box(1.27, 0.12, 0.69, mat(dk), 0, 1.56, 0, g);                                   // hem
    box(0.5, 0.07, 0.1, o.collar ? mat('#ffffff') : mat(dk), 0, 2.93, 0.3, g);          // neckline
  }
  if (o.logo) { const lg = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.65), new THREE.MeshStandardMaterial({ map: o.logo === 'script' ? scriptLogoTex() : logoTex(), transparent: true, roughness: 0.6 })); lg.position.set(0, 2.32, 0.347); g.add(lg); }
  if (o.decor && !o.logo && !o.hoodie && !o.stripes && !jacketMat) { const dm = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.36), decorMat(o.decor, o.shirt, o.seed || 1)); dm.receiveShadow = true; dm.position.set(0, 2.24, 0.3435); g.add(dm); }
  if (o.hoodie) {
    box(0.7, 0.32, 0.04, mat(o.shirtDark || o.shirt), 0, 1.86, 0.34, g);
    if (!o.hoodUp) box(1.0, 0.3, 0.3, mat(o.shirtDark || o.shirt), 0, 2.86, -0.4, g);
    if (o.strings) for (const sx of [-0.2, 0.2]) { box(0.06, 0.46, 0.05, mat(o.strings), sx, 2.62, 0.36, g); box(0.1, 0.1, 0.07, mat(o.strings), sx, 2.38, 0.37, g); }
  }
  if (o.belt && !o.hoodie) box(1.27, 0.14, 0.69, mat(o.belt), 0, 1.56, 0, g);
  if (o.glasses) { /* drawn on face */ }
  if (o.bag) { box(0.12, 1.5, 0.06, mat(o.bag), 0.35, 2.35, 0.35, g).rotation.z = 0.6; box(0.55, 0.6, 0.35, mat(o.bag), 0.85, 1.75, 0.2, g); }
  const arms = [];
  for (const side of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(side * 0.945, 2.85, 0); g.add(p);
    const sl = o.sleeve === 'short' ? 0.45 : 1.12;
    box(0.61, sl + 0.08, 0.66, sleeveMat, 0, -sl / 2 + 0.04, 0, p);      // thick block arms, as wide as the legs
    box(0.585, 1.42 - sl, 0.635, skinMat, 0, -sl - (1.42 - sl) / 2, 0, p);
    if (o.cuffs) box(0.66, 0.18, 0.71, shirtMat, 0, -sl + 0.09, 0, p);
    arms.push(p);
  }
  const head = new THREE.Group(); head.position.set(0, 2.885, 0); g.add(head);   // the head sits right on the torso, no neck
  const roblox = o.roblox ?? true;
  box(0.42, 0.14, 0.42, skinMat, 0, 0.04, 0, head);
  const S = 512;
  const fc = document.createElement('canvas'); fc.width = fc.height = S;
  let faceTex, face, sideCanvas = null;
  if (roblox) {
    // Roblox-style head: a cylinder with rounded top and bottom edges; the face is painted on its front
    const cap = new THREE.LatheGeometry([V(0.0001, 0.17), V(0.33, 0.17), V(0.42, 0.155), V(0.475, 0.11), V(0.497, 0.05), V(0.5, 0)], 40);
    const top = new THREE.Mesh(cap, skinMat); top.position.y = 0.95; top.castShadow = true; head.add(top);
    const bot = new THREE.Mesh(cap, skinMat); bot.position.y = 0.25; bot.scale.y = -1; bot.castShadow = true; head.add(bot);
    sideCanvas = document.createElement('canvas'); sideCanvas.width = 1152; sideCanvas.height = 256;
    faceTex = new THREE.CanvasTexture(sideCanvas); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 8;
    face = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.7, 48, 1, true, -Math.PI), new THREE.MeshPhysicalMaterial({ map: faceTex, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }));
    face.position.y = 0.6; face.castShadow = true; face.receiveShadow = true; head.add(face);
  } else {
    rbox(1.08, 1.06, 1.08, skinMat, 0, 0.6, 0, head, o.headR ?? 0.2);
    faceTex = new THREE.CanvasTexture(fc); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 8;
    face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.5 }));
    face.position.set(0, 0.6, 0.5425); head.add(face);
  }
  const hr = rng(o.seed || 7);
  const top = 0.6 + 0.525;
  const VS = !roblox && o.hairV !== false ? HAIR_STYLES[o.hair] : null;
  if (VS) voxelHair(head, o, VS, o.cap || o.hoodUp ? 1.12 : null);
  else if (o.hair === 'messy') {
    box(1.13, 0.24, 1.13, hairMat, 0, top + 0.06, 0, head);
    box(1.13, 0.75, 0.16, hairMat, 0, 0.85, -0.56, head);
    box(0.16, 0.42, 1.0, hairMat, -0.56, 0.95, -0.05, head); box(0.16, 0.42, 1.0, hairMat, 0.56, 0.95, -0.05, head);
    for (let i = 0; i < 14; i++) box(0.3, 0.2 + hr() * 0.22, 0.3, hairMat, -0.42 + hr() * 0.84, top + 0.2 + hr() * 0.05, -0.42 + hr() * 0.84, head);
    for (let i = 0; i < 4; i++) box(0.28, 0.24, 0.16, hairMat, -0.38 + i * 0.25, top - 0.12, 0.52, head);
  } else if (o.hair === 'short') {
    box(1.09, 0.13, 1.09, hairMat, 0, top + 0.02, 0, head);
    box(1.09, 0.5, 0.1, hairMat, 0, 0.95, -0.54, head);
    box(0.08, 0.3, 0.9, hairMat, -0.545, 1.0, -0.08, head); box(0.08, 0.3, 0.9, hairMat, 0.545, 1.0, -0.08, head);
  } else if (o.hair === 'long') {
    box(1.12, 0.18, 1.12, hairMat, 0, top + 0.04, 0, head);
    box(1.14, 1.3, 0.2, hairMat, 0, 0.55, -0.58, head);
    box(0.14, 0.95, 0.9, hairMat, -0.57, 0.68, -0.1, head); box(0.14, 0.95, 0.9, hairMat, 0.57, 0.68, -0.1, head);
  } else if (o.hair === 'curly') {
    const hm2 = mat(new THREE.Color(o.hairColor || '#4a2614').offsetHSL(0, 0, 0.06).getStyle());
    const cube = (x, y, z, s = 0.26) => box(s, s, s, hr() < 0.35 ? hm2 : hairMat, x, y, z, head);
    box(1.15, 0.3, 1.15, hairMat, 0, top + 0.08, 0, head);
    box(1.15, 0.9, 0.2, hairMat, 0, 0.78, -0.56, head);
    for (const sx of [-1, 1]) box(0.16, 0.45, 1.0, hairMat, sx * 0.565, 0.98, -0.05, head);
    for (let x = -0.55; x <= 0.56; x += 0.22) for (let z = -0.55; z <= 0.56; z += 0.22) cube(x + (hr() - 0.5) * 0.08, top + 0.3 + hr() * 0.2, z + (hr() - 0.5) * 0.08, 0.3 + hr() * 0.07);
    for (let i = 0; i < 16; i++) cube(-0.45 + hr() * 0.9, top + 0.52 + hr() * 0.14, -0.45 + hr() * 0.9, 0.27);
    for (const sx of [-1, 1]) for (let y = 0.72; y <= 1.25; y += 0.2) for (let z = -0.55; z <= 0.4; z += 0.22) cube(sx * (0.64 + hr() * 0.05), y, z, 0.26 + hr() * 0.05);
    for (let y = 0.45; y <= 1.25; y += 0.2) for (let x = -0.55; x <= 0.56; x += 0.22) cube(x, y, -0.63 - hr() * 0.04, 0.23 + hr() * 0.05);
    for (let x = -0.5; x <= 0.51; x += 0.2) cube(x + (hr() - 0.5) * 0.05, top - 0.1 - hr() * 0.1, 0.57, 0.28);
    if (!roblox) { box(0.12, 0.3, 0.3, mat(o.skin), -0.56, 0.62, 0.05, head); box(0.12, 0.3, 0.3, mat(o.skin), 0.56, 0.62, 0.05, head); }
  } else if (o.hair === 'voxel') {
    // fitted voxel curls: a dense shell of small rounded cubes hugging the head, fringe over the forehead
    const base = new THREE.Color(o.hairColor || '#3b1e10');
    const shades = [base.clone(), base.clone().offsetHSL(0.005, 0.02, 0.045), base.clone().offsetHSL(0, 0, -0.015), base.clone().offsetHSL(0.01, 0.03, 0.085)];
    const st = 0.17, cx = 0, cy = 0.95, cz = -0.05, rx = 0.72, ry = 0.8, rz = 0.73;
    const hash = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + (o.seed || 7) * 13.3) * 43758.5453; return v - Math.floor(v); };
    const inside = (i, j, k) => {
      const x = i * st, y = cy + j * st, z = cz + k * st;
      const n = 1 + (hash(Math.floor(i / 2), Math.floor(j / 2), Math.floor(k / 2)) - 0.5) * 0.22;
      const e = (x / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2;
      if (e > n * n) return false;
      const zf = z + 0.05;
      if (y < 0.55) return false;                                   // nothing below the ears
      if (zf > 0.12 && y < 1.03 && Math.abs(x) < 0.5) return false;  // keep the face clear
      if (zf > 0.3 && y < 0.8) return false;
      if (y < 0.78 && Math.abs(x) < 0.4 && zf > -0.2) return false;  // jaw / cheeks clear
      return true;
    };
    const cells = [];
    for (let i = -5; i <= 5; i++) for (let j = -3; j <= 5; j++) for (let k = -5; k <= 5; k++) {
      if (!inside(i, j, k)) continue;
      if (inside(i + 1, j, k) && inside(i - 1, j, k) && inside(i, j + 1, k) && inside(i, j - 1, k) && inside(i, j, k + 1) && inside(i, j, k - 1)) continue;
      cells.push([i, j, k]);
    }
    const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.16);
    const im = new THREE.InstancedMesh(geo, pmat('#ffffff', { roughness: 0.55 }), cells.length + 6);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
    let n = 0;
    const put = (x, y, z, s) => { ps.set(x, y, z); sc.setScalar(s); m4.compose(ps, q, sc); im.setMatrixAt(n, m4); const h = hash(x * 9, y * 9, z * 9); im.setColorAt(n, shades[h < 0.45 ? 0 : h < 0.7 ? 1 : h < 0.9 ? 2 : 3]); n++; };
    for (const [i, j, k] of cells) { const h = hash(i, j, k); put(i * st + (h - 0.5) * 0.03, cy + j * st + (hash(k, i, j) - 0.5) * 0.04, cz + k * st, st * (1.12 + h * 0.22)); }
    // a few loose curls over the forehead
    for (const [x, y] of [[-0.3, 1.0], [0.05, 0.98], [0.32, 1.02]]) put(x, y, 0.53, 0.16);
    im.count = n; im.castShadow = true; im.receiveShadow = false; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    head.add(im);
  } else if (o.hair === 'side') {
    box(1.1, 0.5, 0.14, hairMat, 0, 0.75, -0.56, head);
    for (const sx of [-1, 1]) box(0.14, 0.4, 0.75, hairMat, sx * 0.56, 0.78, -0.12, head);
  } else if (o.hair === 'bun') {
    box(1.12, 0.18, 1.12, hairMat, 0, top + 0.04, 0, head);
    box(1.14, 1.0, 0.2, hairMat, 0, 0.7, -0.58, head);
    box(0.14, 0.7, 0.9, hairMat, -0.57, 0.8, -0.1, head); box(0.14, 0.7, 0.9, hairMat, 0.57, 0.8, -0.1, head);
    box(0.55, 0.5, 0.5, hairMat, 0, top + 0.3, -0.35, head);
    for (let i = 0; i < 5; i++) box(0.24, 0.2, 0.14, hairMat, -0.44 + i * 0.22, top - 0.1, 0.54, head);
  } else if (o.hair === 'puff') {
    box(1.09, 0.14, 1.09, hairMat, 0, top + 0.02, 0, head);
    box(0.75, 0.6, 0.75, hairMat, 0, top + 0.38, -0.12, head);
  }
  let hatCrown = null, hatGroup = null;
  if (o.bowler || o.tophat) {
    // bowler (rounded crown) or top hat; av.setHat(k) scales the crown height (k=1 normal) for growing-hat gags
    const hc = o.bowler || o.tophat, hm = pmat(hc, { roughness: 0.45 }), band = pmat(o.hatBand || new THREE.Color(hc).offsetHSL(0, 0, -0.18).getStyle());
    hatGroup = new THREE.Group(); hatGroup.position.set(0, o.hatY ?? (o.hair === 'voxel' ? 1.6 : VS ? VS.top - 0.08 : 1.2), 0); hatGroup.rotation.x = -0.06; head.add(hatGroup);
    const big = o.hair === 'voxel' ? 1.1 : VS ? Math.max(1, VS.rx / 0.6) : 1, brimR = (o.bowler ? 0.92 : 0.82) * big;
    const brim = new THREE.Mesh(new THREE.LatheGeometry([V(0.0001, 0.0), V(brimR * 0.7, 0.0), V(brimR * 0.97, 0.05), V(brimR, 0.12), V(brimR * 0.96, 0.15), V(brimR * 0.7, 0.07), V(0.0001, 0.07)], 40), hm);
    brim.castShadow = true; hatGroup.add(brim);
    hatCrown = new THREE.Group(); hatGroup.add(hatCrown);
    const cr = (o.bowler ? 0.6 : 0.58) * big, ch = o.bowler ? 0.62 : 1.0;
    const prof = o.bowler ? [V(0.0001, ch), V(cr * 0.55, ch), V(cr * 0.85, ch * 0.93), V(cr * 0.98, ch * 0.75), V(cr, 0.3), V(cr * 1.02, 0)] : [V(0.0001, ch), V(cr * 0.92, ch), V(cr, ch * 0.96), V(cr * 0.97, 0.2), V(cr * 0.98, 0)];
    const crown = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), hm); crown.castShadow = true; hatCrown.add(crown);
    const top = new THREE.Mesh(new THREE.CircleGeometry(cr * 0.56, 32), hm); top.rotation.x = -Math.PI / 2; top.position.y = ch; hatCrown.add(top);
    const bd = new THREE.Mesh(new THREE.CylinderGeometry(cr * 1.03, cr * 1.04, 0.16, 40), band); bd.position.y = 0.12; hatGroup.add(bd);
  }
  if (o.cap) {
    const cm = mat(o.cap);
    const cw = VS ? Math.max(1.2, VS.rx * 2 + 0.06) : 1.13;
    rbox(cw, 0.46, cw, cm, 0, top + 0.12, 0, head, 0.17); rbox(0.2, 0.08, 0.2, cm, 0, top + 0.37, 0, head, 0.03);
    rbox(1.0, 0.09, 0.62, cm, 0, top - 0.04, o.capBack ? -0.85 : 0.85, head, 0.04); if (!o.capBack) rbox(0.42, 0.24, 0.05, pmat('#ffffff'), 0, top + 0.12, cw / 2 + 0.01, head, 0.02);
  }
  if (o.hoodUp) {
    const hm = mat(o.shirt);
    box(1.32, 0.14, 1.25, hm, 0, top + 0.1, -0.06, head);
    box(1.32, 1.3, 0.14, hm, 0, 0.55, -0.66, head);
    box(0.14, 1.25, 1.2, hm, -0.66, 0.55, -0.06, head); box(0.14, 1.25, 1.2, hm, 0.66, 0.55, -0.06, head);
  }
  const brow = o.brow || '#3a2418';
  let curExpr = null;
  const skinColor = new THREE.Color(o.skin);
  const av = {
    group: g, head, arms, legs, skinMat, torso, face, opts: o, baseY: 0,
    setExpr(e) {
      if (e === curExpr) return; curExpr = e;
      drawFace(fc.getContext('2d'), S, e, { brow, blush: o.blush, iris: o.iris, lashes: o.lashes, glasses: o.glasses, mustache: o.mustache, freckles: o.freckles, eye: o.eye, eyeStyle: o.eyeStyle, skinLid: '#' + skinColor.getHexString() });
      if (sideCanvas) { const c2 = sideCanvas.getContext('2d'); c2.fillStyle = '#' + skinColor.getHexString(); c2.fillRect(0, 0, 1152, 256); c2.drawImage(fc, 576 - 183, -55, 366, 366); }
      faceTex.needsUpdate = true;
    },
    hat: hatGroup, hatCrown,
    setHat(k = 1) { if (hatCrown) hatCrown.scale.set(1 + (k - 1) * 0.04, k, 1 + (k - 1) * 0.04); },
    setSkin(c) { skinColor.set(c); skinMat.color.set(c); const e = curExpr; curExpr = null; av.setExpr(e); },
    // call reset() first in every update, then set position / pose
    reset() {
      for (const a of arms) a.rotation.set(0, 0, 0);
      for (const l of legs) l.rotation.set(0, 0, 0);
      for (const so of soles) so.visible = true;
      head.rotation.set(0, 0, 0); g.rotation.x = 0; g.rotation.z = 0; g.position.y = av.baseY;
      arms[0].rotation.z = -0.06; arms[1].rotation.z = 0.06;
    },
    walk(phase, amt = 0.65) {
      const s = Math.sin(phase) * amt;
      legs[0].rotation.x = s; legs[1].rotation.x = -s;
      arms[0].rotation.x = -s * 0.9; arms[1].rotation.x = s * 0.9;
      g.position.y += Math.abs(Math.cos(phase)) * 0.08;
    },
    wave(t, side = 1) { arms[side].rotation.z = (side === 0 ? -1 : 1) * (2.5 + Math.sin(t * 9) * 0.35); },
    sit(drop = 0.45) { legs[0].rotation.x = legs[1].rotation.x = -Math.PI / 2; g.position.y -= drop; for (const so of soles) so.visible = false; },
    clap(t) { for (const [i, a] of arms.entries()) { a.rotation.x = -1.35; a.rotation.z = (i === 0 ? 1 : -1) * (0.35 + 0.22 * Math.abs(Math.sin(t * 10))); } },
    cheer(t) { for (const [i, a] of arms.entries()) { a.rotation.z = (i === 0 ? -1 : 1) * (2.6 + 0.2 * Math.sin(t * 8 + i)); } g.position.y += Math.abs(Math.sin(t * 6)) * 0.3; },
    // superhero flying pose; caller sets group.rotation.y as heading
    fly(t, pitch = 1.25) { g.rotation.x = pitch; arms[0].rotation.x = arms[1].rotation.x = -2.9; arms[0].rotation.z = 0.15; arms[1].rotation.z = -0.15; legs[0].rotation.x = 0.12 + 0.08 * Math.sin(t * 6); legs[1].rotation.x = 0.12 - 0.08 * Math.sin(t * 6); },
    // upright hover with dangling legs
    hover(t) { arms[0].rotation.z = -0.7 + 0.15 * Math.sin(t * 3); arms[1].rotation.z = 0.7 - 0.15 * Math.sin(t * 3); legs[0].rotation.x = 0.2 * Math.sin(t * 2.5); legs[1].rotation.x = -0.2 * Math.sin(t * 2.5); g.position.y += 0.25 * Math.sin(t * 2.2); },
    climb(t) { const s = Math.sin(t * 6); arms[0].rotation.x = -2.6 + 0.45 * s; arms[1].rotation.x = -2.6 - 0.45 * s; legs[0].rotation.x = -0.5 - 0.4 * s; legs[1].rotation.x = -0.5 + 0.4 * s; },
    tumble(t, speed = 4) { g.rotation.x = t * speed; g.rotation.z = Math.sin(t * 3) * 0.6; arms[0].rotation.z = -2.2; arms[1].rotation.z = 2.2; legs[0].rotation.x = 0.6; legs[1].rotation.x = -0.6; },
    pull(t) { arms[0].rotation.x = arms[1].rotation.x = -2.2 + 0.25 * Math.sin(t * 5); legs[0].rotation.x = 0.45; legs[1].rotation.x = -0.35; g.rotation.x = -0.25; },
  };
  av.setExpr(o.expr || 'smile');
  av.reset();
  return av;
}

// horizontal stripe material for shirts: cols = [a, b], n = stripe pairs per face
const _stripe = new Map();
export function stripeMat(cols, n = 5) {
  const k = cols.join() + n; if (_stripe.has(k)) return _stripe.get(k);
  const t = canvasTex(64, 256, (c, w, h) => { const sh = h / (n * 2); for (let i = 0; i < n * 2 + 1; i++) { c.fillStyle = cols[i % 2]; c.fillRect(0, h - (i + 1) * sh, w, sh + 1); } });
  const m = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.6, clearcoat: 0.2, clearcoatRoughness: 0.5 }); _stripe.set(k, m); return m;
}
// yellow script "townLife" with a purple crown (the user's character shirt)
let _slogo = null;
function scriptLogoTex() {
  if (_slogo) return _slogo;
  _slogo = canvasTex(512, 288, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2 + 30); c.rotate(-0.08);
    c.font = 'italic 900 112px "Arial Black", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = 22; c.strokeStyle = '#1b1020'; c.strokeText('townLife', 0, 0); c.fillStyle = '#ffd21f'; c.fillText('townLife', 0, 0);
    c.restore();
    // crown
    c.save(); c.translate(w / 2 - 20, 62); c.lineJoin = 'round'; c.beginPath();
    c.moveTo(-46, 30); c.lineTo(-52, -18); c.lineTo(-22, 6); c.lineTo(0, -30); c.lineTo(22, 6); c.lineTo(52, -18); c.lineTo(46, 30); c.closePath();
    c.lineWidth = 14; c.strokeStyle = '#1b1020'; c.stroke(); c.fillStyle = '#b06bff'; c.fill(); c.restore();
  });
  return _slogo;
}
// TOWNLIFE chest logo: the brand's stacked block wordmark with the gold crown (see brandmark.js)
let _logo = null;
function logoTex() {
  if (_logo) return _logo;
  _logo = canvasTex(512, 288, (c, w, h) => { c.clearRect(0, 0, w, h); const u = Math.min(w / 23, h / 16.4); drawLogo2D(c, w / 2, h / 2 + 1.0 * u, u, { mode: 'stack' }); });
  return _logo;
}

// ---------- character presets ----------
// ME = the channel's main character (TownLife hero, reference: ../assets/townlife_hero_ref.webp)
// ME = the channel's hero since 2026-12-08 (the user's own character, reference: ../assets/townlife_hero_ref_v3.webp):
// classic yellow Roblox skin, square head, brown voxel curls, purple bowler hat, purple/black striped long-sleeve shirt
// with the yellow script "townLife" logo and purple crown, dark plum pants. Smug smile, oval eyes.
export const ME = { roblox: false, hair: 'voxel', hairColor: '#5b3319', skin: '#f6c62a', brow: '#2a1a0c', eye: '#141414', eyeStyle: 'smug', headR: 0.13, blush: false,
  stripes: ['#9b45ff', '#1d1426'], shirt: '#9b45ff', logo: 'script', pants: '#2a1f38', shoes: '#231a30', bowler: '#8a3df2', hatBand: '#6a24c9', seed: 11, expr: 'smile' };
// the previous hero (black TOWNLIFE hoodie, tan skin)
export const ME_HOODIE = { roblox: false, hair: 'voxel', blush: true, strings: false, skin: '#f2b27a', hairColor: '#3b1e10', brow: '#1a120c', eye: '#111111', eyeStyle: 'oval', shirt: '#151515', shirtDark: '#0b0b0b', hoodie: true, logo: true, cuffs: true, pants: '#171717', cargo: '#0e0e0e', shoes: '#141414', soles: '#f4f4f4', seed: 11 };
// the older main character (orange hair, freckles, light-blue hoodie)
export const ME_CLASSIC = { skin: '#f6d5bf', hair: 'messy', hairColor: '#e8833a', brow: '#c0602a', shirt: '#8ec5e8', shirtDark: '#79b2d8', hoodie: true, pants: '#2f5d9b', shoes: '#ffffff', freckles: true, seed: 11 };
export const JAY = { skin: '#6b4226', hair: 'short', hairColor: '#151515', brow: '#140c08', shirt: '#f7d038', sleeve: 'short', pants: '#2f6fd6', shorts: true, shoes: '#e53935', cap: '#e53935', seed: 5 };
export const SKIN_RANGE = ['#f6d5bf', '#eac0a0', '#d9a47e', '#c68e5a', '#a86b3c', '#8d5524', '#6b4226', '#4a2c1d'];
export const SHIRTS = ['#ff5a5f', '#ffb400', '#00a699', '#7b61ff', '#ff8c42', '#2ec4b6', '#e71d36', '#3a86ff', '#8338ec', '#06d6a0', '#f15bb5', '#ffd166'];
export const PANTS = ['#2b2d42', '#3a5a40', '#6c584c', '#1d3557', '#495057', '#9c6644', '#264653'];
// random townsperson; o.skins overrides the skin palette, o.extra merges into avatar opts
export function townsperson(r, o = {}) {
  const skins = o.skins || SKIN_RANGE;
  const h = ['short', 'long', 'puff', 'short', 'none', 'messy'][Math.floor(r() * 6)];
  const hairCols = o.hairColors || ['#161210', '#3b2a20', '#e8833a', '#d9b25f', '#161210'];
  return makeAvatar({
    skin: skins[Math.floor(r() * skins.length)], hair: h, hairColor: hairCols[Math.floor(r() * hairCols.length)], brow: '#2a1a10',
    shirt: SHIRTS[Math.floor(r() * SHIRTS.length)], sleeve: r() < 0.6 ? 'short' : 'long', pants: PANTS[Math.floor(r() * PANTS.length)],
    shorts: r() < 0.25, shoes: ['#ffffff', '#222222', '#e53935', '#3a86ff'][Math.floor(r() * 4)],
    cap: r() < 0.18 ? SHIRTS[Math.floor(r() * SHIRTS.length)] : null, seed: Math.floor(r() * 1000), expr: r() < 0.5 ? 'smile' : 'happy',
    ...(o.extra || {}),
  });
}

// ---------- environments ----------
export function skyTex(top, bottom) {
  return canvasTex(4, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bottom); c.fillStyle = g; c.fillRect(0, 0, w, h); });
}
// mood: day | night | storm | sunset
export function lights(scene, o = {}) {
  const mood = o.mood || 'day';
  const H = { day: ['#dff1ff', '#9ccf7c', 1.5], night: ['#8a9cf0', '#2a3058', 1.0], storm: ['#8e98b0', '#3a4250', 1.0], sunset: ['#ffd1a8', '#7a5a8a', 1.2], golden: ['#ffe2bf', '#8a6a7a', 0.85], snow: ['#9fb3ff', '#cfd8f0', 0.9] }[mood];
  const hemi = new THREE.HemisphereLight(H[0], H[1], H[2]); scene.add(hemi);
  const sc = { day: ['#fff3dc', 2.6], night: ['#9fb0ff', 0.7], storm: ['#c8d0e0', 0.9], sunset: ['#ffb37a', 2.2], golden: ['#ffbe78', 2.1], snow: ['#b8c8ff', 0.6] }[mood];
  const sun = new THREE.DirectionalLight(sc[0], o.sun || sc[1]);
  sun.position.set(o.sx ?? 18, o.sy ?? 30, o.sz ?? 14);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const s = o.shadowSize || 26; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 140 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const tgt = o.target || V(0, 0, 0);
  sun.position.add(tgt); sun.target.position.copy(tgt);
  scene.add(sun); scene.add(sun.target);
  // rim / back light so characters pop from the background
  const rc = { day: ['#ffffff', 0.9], night: ['#7f9bff', 1.2], storm: ['#a8b8d8', 0.8], sunset: ['#ff9f6a', 1.4], golden: ['#ffb070', 1.5], snow: ['#9fc0ff', 1.3] }[mood];
  const rim = new THREE.DirectionalLight(rc[0], o.rim ?? rc[1]); rim.position.set(-10, 8, -16).add(tgt); rim.target.position.copy(tgt); scene.add(rim); scene.add(rim.target);
  return { hemi, sun, rim };
}
export const PASTELS = ['#ffd6e0', '#c8f0d8', '#fff1b8', '#cfe3ff', '#e6d4ff', '#ffe0c2', '#d7f5f2', '#ffc9b9', '#f7e1c8', '#d9ecff'];
export const ROOFS = ['#d9534f', '#3f6fc9', '#7d4e35', '#3a9a70', '#d9822b', '#5b5f8f'];
const SKIES = { day: ['#4fa8ff', '#d4ecff'], night: ['#0b1236', '#36397f'], storm: ['#2b3140', '#6b7488'], sunset: ['#ff7f50', '#ffd9a0'], golden: ['#6fa0e8', '#ffcf9a'], snow: ['#0d1638', '#4b5a92'] };
// Street along z (road x in [-4,4], sidewalks at |x| 4..7, houses at |x|=13).
// o: seed, mood (day|night|storm|sunset|golden|snow), snow (bool), zmin, zmax, roofDoors, tall
export function town(scene, o = {}) {
  const r = rng(o.seed || 3), mood = o.mood || 'day', dark = ['night', 'storm', 'snow'].includes(mood), snowy = o.snow || mood === 'snow';
  const SK = SKIES[mood];
  scene.background = skyTex(SK[0], SK[1]);
  scene.fog = new THREE.Fog(SK[1], 40, 125);
  const grass = snowy ? '#e9eef8' : dark ? '#3d6b45' : '#79c768';
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), studMat(grass));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const roadTex = canvasTex(256, 256, (c, w) => { c.fillStyle = snowy ? '#7a8090' : dark ? '#363b46' : '#555d69'; c.fillRect(0, 0, w, w); const rr = rng(4); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${rr() < .5 ? '255,255,255' : '0,0,0'},${0.04 + rr() * 0.05})`; c.fillRect(rr() * w, rr() * w, 2, 2); } });
  roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(2, 60);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 260), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85 }));
  road.rotation.x = -Math.PI / 2; road.position.y = 0.01; road.receiveShadow = true; scene.add(road);
  const zmin = o.zmin ?? -95, zmax = o.zmax ?? 45;
  for (let z = zmin; z < zmax; z += 5) box(0.25, 0.02, 2.2, mat('#f4f1e6'), 0, 0.02, z, scene);
  const walkC = snowy ? '#dfe5f2' : dark ? '#8a8790' : '#e4ddd2';
  for (const sx of [-1, 1]) {
    box(3, 0.16, zmax - zmin + 20, mat(walkC, { roughness: 0.8 }), sx * 5.5, 0.08, (zmin + zmax) / 2, scene);
    box(0.22, 0.22, zmax - zmin + 20, mat(snowy ? '#f2f5fb' : '#bdb5aa'), sx * 4.1, 0.11, (zmin + zmax) / 2, scene);
    for (let z = zmin; z < zmax; z += 1.5) box(0.02, 0.005, 2.95, mat('#c9c1b5'), sx * 5.5, 0.165, z, scene).rotation.y = Math.PI / 2;
  }
  // crosswalk
  for (let x = -3.2; x <= 3.2; x += 1.1) box(0.7, 0.02, 3, mat('#f7f5ee'), x, 0.025, o.cross ?? 10, scene);
  const night = dark;
  const winMat = night ? mat('#ffd27a', { emissive: '#ffb347', emissiveIntensity: 2.2 }) : mat('#a9dbff', { roughness: 0.08, metalness: 0.1 });
  const trim = mat('#fbfaf6'), doorCols = ['#8b5a3c', '#c0392b', '#2e6f9e', '#3a8a5c', '#6c4a8e'];
  const houses = [];
  for (const sx of [-1, 1]) {
    for (let z = zmin; z < zmax; z += 10) {
      const h = (o.tall ? 8 : 5.4) + r() * (o.tall ? 8 : 2.6), w = 7.5, d = 7.5, x = sx * 13;
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      const c = PASTELS[Math.floor(r() * PASTELS.length)];
      rbox(w, h, d, mat(c, { roughness: 0.75 }), 0, h / 2, 0, g, 0.12);
      rbox(w + 0.3, 0.5, d + 0.3, mat('#b9b0a3'), 0, 0.25, 0, g, 0.08); // foundation
      const roofC = ROOFS[Math.floor(r() * ROOFS.length)];
      const fx = -sx * (w / 2 + 0.02);
      if (!o.roofDoors && r() < 0.75) {
        const roof = new THREE.Mesh(new THREE.ConeGeometry(6.1, 3.4, 4), mat(roofC, { roughness: 0.6 })); roof.rotation.y = Math.PI / 4; roof.position.set(0, h + 1.7, 0); roof.castShadow = true; g.add(roof);
        if (snowy) { const sn = new THREE.Mesh(new THREE.ConeGeometry(5.0, 1.8, 4), mat('#ffffff', { roughness: 0.9 })); sn.rotation.y = Math.PI / 4; sn.position.set(0, h + 2.75, 0); g.add(sn); }
        rbox(0.9, 2.2, 0.9, mat('#9a5a44'), sx * 1.6, h + 2.2, 1.6, g, 0.06); // chimney
      } else { brick(w + 0.5, 0.5, d + 0.5, mat(snowy ? '#ffffff' : roofC), 0, h + 0.25, 0, g, 1); }
      for (let wy = 2.6; wy < h - 0.9; wy += 2.6) for (const wz of [-2.1, 2.1]) {
        rbox(0.12, 1.55, 1.55, trim, fx, wy, wz, g, 0.04);
        box(0.08, 1.25, 1.25, winMat, fx - sx * 0.06, wy, wz, g);
        box(0.06, 1.25, 0.08, trim, fx - sx * 0.1, wy, wz, g); box(0.06, 0.08, 1.25, trim, fx - sx * 0.1, wy, wz, g);
        rbox(0.3, 0.12, 1.75, trim, fx - sx * 0.12, wy - 0.85, wz, g, 0.04);
      }
      // door with frame, step and porch light
      rbox(0.14, 2.75, 1.7, trim, fx, 1.85, 0, g, 0.04);
      rbox(0.12, 2.4, 1.35, mat(doorCols[Math.floor(r() * doorCols.length)]), fx - sx * 0.05, 1.7, 0, g, 0.04);
      box(0.06, 0.12, 0.12, mat('#f2c14e', { metalness: 0.6, roughness: 0.3 }), fx - sx * 0.12, 1.6, 0.45, g);
      rbox(1.2, 0.3, 2.4, mat('#c9c0b2'), fx - sx * 0.6, 0.15, 0, g, 0.05);
      box(0.25, 0.3, 0.25, mat('#fff6d0', { emissive: '#ffcf70', emissiveIntensity: night ? 3 : 0 }), fx - sx * 0.15, 3.35, 1.1, g);
      // front yard: fence, bushes, mailbox
      const yx = -sx * 5.1;
      for (let fz = -3.6; fz <= 3.6; fz += 0.6) if (Math.abs(fz) > 1.0) rbox(0.12, 0.9, 0.16, trim, yx, 0.45, fz, g, 0.03);
      for (const fz of [-2.4, 2.4]) box(0.08, 0.1, 2.5, trim, yx, 0.7, fz, g);
      for (const fz of [-2.6, 2.6]) { brick(1.1, 0.8, 1.6, mat(snowy ? '#e6edf5' : '#3d9a49', { roughness: 0.8 }), -sx * 4.3, 0.4, fz, g, 0.55); if (!snowy && r() < 0.7) for (let k = 0; k < 3; k++) box(0.16, 0.16, 0.16, mat(['#ff6b8b', '#ffd23f', '#ffffff', '#b07cff'][Math.floor(r() * 4)]), -sx * (4.0 + r() * 0.6), 0.82, fz - 0.5 + r()); }
      if (r() < 0.6) { box(0.1, 1.1, 0.1, mat('#5a4636'), yx - sx * 0.3, 0.55, 1.4, g); rbox(0.5, 0.4, 0.7, mat(['#3a6fd8', '#d84a3a', '#2b2b2b'][Math.floor(r() * 3)]), yx - sx * 0.3, 1.25, 1.4, g, 0.08); }
      houses.push({ x, z, h, g });
      if (r() < 0.55) tree(scene, sx * 8.4, z + 5, 0.9 + r() * 0.3, { snow: snowy, seed: Math.floor(r() * 99) });
    }
  }
  // distant hills
  for (let i = 0; i < 6; i++) { const hh = new THREE.Mesh(new THREE.SphereGeometry(30 + i * 4, 16, 8), mat(snowy ? '#dfe6f4' : dark ? '#2e4f3a' : '#6fb860', { roughness: 1 })); hh.scale.y = 0.35; hh.position.set((i - 2.5) * 45, -4, zmin - 50 - (i % 2) * 15); scene.add(hh); }
  const lamps = [];
  for (const sx of [-1, 1]) for (let z = zmin + 5; z < zmax; z += 18) {
    rbox(0.24, 5.2, 0.24, mat('#3a3f4a', { metalness: 0.4, roughness: 0.4 }), sx * 6.7, 2.6, z, scene, 0.05);
    rbox(1.3, 0.16, 0.2, mat('#3a3f4a', { metalness: 0.4, roughness: 0.4 }), sx * 6.15, 5.1, z, scene, 0.05);
    const lm = mat('#fff6d0', { emissive: '#ffd27a', emissiveIntensity: night || mood === 'golden' || mood === 'sunset' ? 3 : 0, unique: true });
    lamps.push(rbox(0.65, 0.32, 0.65, lm, sx * 5.65, 4.92, z, scene, 0.06));
    if (night) { const gl = glowSprite('rgba(255,210,130,0.55)', 4); gl.position.set(sx * 5.65, 4.8, z); scene.add(gl); }
  }
  return { lamps, houses };
}
// layered round-ish tree (blocky but soft); o.snow, o.seed
export function tree(scene, x, z, s = 1, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const r = rng(o.seed || Math.floor(Math.abs(x * 7 + z * 13)));
  // stacked studded bricks, like a classic Roblox tree
  const tr = [mat('#8a5a34', { roughness: 0.8 }), mat('#7a4d2b', { roughness: 0.8 })]; for (let i = 0; i < 4; i++) rbox(0.72 * s, 0.62 * s, 0.72 * s, tr[i % 2], 0, (0.31 + i * 0.62) * s, 0, g, 0.04);
  const leaf = (o.snow ? ['#f4f7fc', '#dfe7f3', '#ffffff'] : ['#2f9a3f', '#43b84d', '#5fd163']).map(c => mat(c, { roughness: 0.6 })), tw = r() * 0.3;
  [[3.3, 1.15, 2.95], [2.7, 1.0, 4.0], [1.9, 0.9, 4.95], [1.0, 0.7, 5.75]].forEach(([w, h, y], i) => { const b = brick(w * s, h * s, w * s, leaf[Math.min(i, 2)], 0, y * s, 0, g, 0.5 * s); b.rotation.y = i % 2 ? tw : 0; });
  return g;
}
// pine tree for forests
export function pine(scene, x, z, s = 1, snowy = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  rbox(0.5 * s, 2 * s, 0.5 * s, mat('#5e3d24'), 0, 1 * s, 0, g, 0.06);
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry((2.4 - i * 0.5) * s, 2.2 * s, 6), mat(i % 2 ? '#24603a' : '#2d7244', { roughness: 0.8 })); c.position.y = (2.2 + i * 1.3) * s; c.castShadow = true; g.add(c);
    if (snowy) { const sn = new THREE.Mesh(new THREE.ConeGeometry((1.9 - i * 0.45) * s, 1.0 * s, 6), mat('#f6f9ff', { roughness: 0.9 })); sn.position.y = (2.75 + i * 1.3) * s; g.add(sn); }
  }
  return g;
}
// blocky dog; returns { group, head, tail, legs, pose(t, walking, wag) }
export function dog(scene, color = '#d39a4a', o = {}) {
  const g = new THREE.Group(); scene.add(g);
  const m = pmat(color), dk = pmat(new THREE.Color(color).offsetHSL(0, 0, -0.12).getStyle()), wh = pmat('#fff3e2');
  rbox(0.9, 0.75, 1.7, m, 0, 1.0, 0, g, 0.12);
  rbox(0.7, 0.3, 1.2, wh, 0, 0.7, 0.1, g, 0.1);
  const head = new THREE.Group(); head.position.set(0, 1.55, 0.95); g.add(head);
  rbox(0.85, 0.8, 0.8, m, 0, 0, 0, head, 0.12);
  rbox(0.5, 0.36, 0.45, wh, 0, -0.16, 0.5, head, 0.08);
  rbox(0.2, 0.15, 0.12, pmat('#1b1210'), 0, -0.02, 0.74, head, 0.05);
  for (const sx of [-1, 1]) { rbox(0.13, 0.17, 0.05, pmat('#111111'), sx * 0.2, 0.12, 0.41, head, 0.03); rbox(0.24, 0.5, 0.16, dk, sx * 0.47, 0.05, -0.05, head, 0.06).rotation.z = sx * 0.15; }
  const tongue = rbox(0.18, 0.05, 0.22, pmat('#ff7f93'), 0, -0.36, 0.62, head, 0.02);
  if (o.collar) rbox(0.95, 0.16, 0.85, pmat(o.collar), 0, 1.38, 0.72, g, 0.06);
  const tail = new THREE.Group(); tail.position.set(0, 1.25, -0.85); g.add(tail); rbox(0.16, 0.16, 0.6, dk, 0, 0.18, -0.25, tail, 0.06); tail.rotation.x = -0.7;
  const legs = [];
  for (const [lx, lz] of [[-0.3, 0.6], [0.3, 0.6], [-0.3, -0.6], [0.3, -0.6]]) { const l = new THREE.Group(); l.position.set(lx, 0.75, lz); g.add(l); rbox(0.26, 0.75, 0.26, m, 0, -0.37, 0, l, 0.06); rbox(0.3, 0.14, 0.34, wh, 0, -0.72, 0.03, l, 0.05); legs.push(l); }
  return {
    group: g, head, tail, legs, tongue,
    pose(t, walking = 0, wag = 1) {
      tail.rotation.y = Math.sin(t * 16) * 0.7 * wag;
      const s = Math.sin(t * 11) * 0.55 * walking;
      legs[0].rotation.x = s; legs[3].rotation.x = s; legs[1].rotation.x = -s; legs[2].rotation.x = -s;
      head.rotation.x = Math.sin(t * 3) * 0.05; tongue.visible = wag > 0.3;
    },
  };
}
// glowing footprint trail. pts: [[x,z],...] path. returns { prints, set(reveal 0..1, opacity, fadeTail) }
const _printTex = {};
function printTex() {
  if (_printTex.t) return _printTex.t;
  _printTex.t = canvasTex(128, 256, (c) => {
    c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 10;
    c.beginPath(); c.ellipse(64, 92, 34, 58, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(64, 196, 27, 36, 0, 0, 7); c.fill();
  });
  return _printTex.t;
}
export function trail(scene, color, pts, o = {}) {
  const stride = o.stride || 0.75, gap = o.gap ?? 0.2, size = o.size || 0.32;
  const steps = [];
  let acc = 0, side = 1;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L;
    for (; acc < L; acc += stride) { steps.push({ x: x0 + dx * acc + (-dz) * gap * side, z: z0 + dz * acc + dx * gap * side, a: Math.atan2(dx, dz) }); side = -side; }
    acc -= L;
  }
  const mt = new THREE.MeshBasicMaterial({ map: printTex(), color: new THREE.Color(color).multiplyScalar(o.boost ?? 1.35), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const geo = new THREE.PlaneGeometry(size, size * 2);
  const prints = steps.map(s => { const m = new THREE.Mesh(geo, mt.clone()); m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, s.a, 0); m.position.set(s.x, o.yf ? o.yf(s.x, s.z) : (o.y ?? 0.03), s.z); scene.add(m); return m; });
  return {
    prints, steps,
    set(reveal = 1, opacity = 1, tail = 0) {
      const n = prints.length, head = reveal * n;
      prints.forEach((m, i) => { const k = clamp(head - i); const tk = tail > 0 ? clamp((i - (head - tail * n)) / (tail * n * 0.5 + 0.001)) : 1; m.visible = k > 0; m.material.opacity = opacity * k * tk; m.scale.setScalar(0.6 + 0.4 * k); });
    },
    // world position of the n-th step (for walkers)
    at(f) { const i = Math.min(steps.length - 1, Math.max(0, Math.floor(f * steps.length))); return steps[i]; },
  };
}
// gentle falling snow; returns update(t, cx, cz)
export function snow(scene, n = 700, area = 34, h = 18) {
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 });
  const geo = new THREE.BoxGeometry(0.09, 0.09, 0.09); const r = rng(77); const fl = [];
  for (let i = 0; i < n; i++) { const d = new THREE.Mesh(geo, m); d.userData = { x: (r() - 0.5) * area, z: (r() - 0.5) * area, y0: r() * h, sp: 1.6 + r() * 1.8, ph: r() * 6 }; scene.add(d); fl.push(d); }
  return (t, cx = 0, cz = 0, wind = 0.8) => { for (const d of fl) { const u = d.userData; const y = h - ((u.y0 + t * u.sp) % h); d.position.set(cx + u.x + Math.sin(t + u.ph) * 0.5 + (h - y) * wind * 0.3, y, cz + u.z); } };
}
// interior room: o: floor, wall, w, d, h, floorTex ('tiles'|'wood'|null)
export function room(scene, o = {}) {
  const W = o.w || 30, D = o.d || 20, Hh = o.h || 12;
  scene.background = new THREE.Color(o.wall || '#fbe3ea');
  let fm = mat(o.floor || '#f3e6da');
  if (o.floorTex === 'wood' || o.floorTex === 'tiles') {
    const t = canvasTex(512, 512, (c, w) => {
      c.fillStyle = o.floor || (o.floorTex === 'wood' ? '#dba46a' : '#f3e6da'); c.fillRect(0, 0, w, w);
      c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 5;
      for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); if (o.floorTex === 'tiles') { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, w); c.stroke(); } }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); fm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 });
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D + 20), fm); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  box(W, Hh, 0.3, mat(o.wall || '#fbe3ea'), 0, Hh / 2, -4.2, scene);
  box(0.3, Hh, D, mat(o.side || o.wall || '#fbe3ea'), -W / 3, Hh / 2, 4, scene); box(0.3, Hh, D, mat(o.side || o.wall || '#fbe3ea'), W / 3, Hh / 2, 4, scene);
  box(W, 0.3, D, mat(o.ceiling || '#fff7f9'), 0, Hh - 1.5, 4, scene);
  scene.add(new THREE.HemisphereLight('#ffffff', o.floor || '#f6d7c8', o.ambient || 1.7));
  const d = new THREE.DirectionalLight(o.lightColor || '#ffffff', o.light || 1.6); d.position.set(4, 9, 8); d.castShadow = true; d.shadow.mapSize.set(2048, 2048);
  Object.assign(d.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); d.shadow.bias = -0.0004; scene.add(d);
  return { light: d };
}
export function park(scene, o = {}) {
  scene.background = skyTex('#4aa8ff', '#d9f0ff'); scene.fog = new THREE.Fog('#d9f0ff', 40, 120);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), studMat('#7fd16c', 300)); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  const r = rng(o.seed || 55);
  for (let i = 0; i < 10; i++) { const x = (i % 2 ? 1 : -1) * (9 + r() * 12), z = -6 - r() * 30; tree(scene, x, z, 1.6); }
  for (let i = 0; i < 8; i++) { const x = (i % 2 ? 1 : -1) * (16 + r() * 8), z = -34 - r() * 30; box(7, 6, 7, mat(PASTELS[i % PASTELS.length]), x, 3, z, scene); }
}
// crowd walking along z lanes; o: lanes, zmin, zmax, skins, fly (array of heights => flying crowd)
export function crowd(scene, n, seed, o = {}) {
  const r = rng(seed), people = [];
  const zmin = o.zmin ?? -45, zmax = o.zmax ?? 25, span = zmax - zmin;
  for (let i = 0; i < n; i++) {
    const av = townsperson(r, o);
    const side = r() < 0.5 ? -1 : 1;
    const lane = o.lanes ? o.lanes[Math.floor(r() * o.lanes.length)] : side * (4.6 + r() * 1.6);
    const p = { av, x: lane + (o.fly ? (r() - 0.5) * 10 : 0), y: o.fly ? o.fly[0] + r() * (o.fly[1] - o.fly[0]) : 0, z0: zmin + r() * span, dir: r() < 0.5 ? -1 : 1, speed: (o.fly ? 3 : 1.2) + r() * (o.fly ? 3 : 0.9), ph: r() * 6 };
    scene.add(av.group); people.push(p);
  }
  return t => {
    for (const p of people) {
      let z = p.z0 + p.dir * p.speed * t; z = zmin + ((((z - zmin) % span) + span) % span);
      p.av.reset();
      p.av.group.position.set(p.x, p.y, z); p.av.group.rotation.y = p.dir > 0 ? 0 : Math.PI;
      if (o.fly) { p.av.fly(t + p.ph); p.av.group.position.y = p.y + 0.4 * Math.sin(t * 1.5 + p.ph); }
      else p.av.walk(p.ph + t * p.speed * 3.2);
    }
    return people;
  };
}

// ---------- props & effects ----------
export function cloud(scene, x, y, z, s = 1, color = '#ffffff') {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const m = mat(color, { roughness: 0.9 });
  for (const [dx, dy, dz, w, h, d] of [[0, 0, 0, 6, 1.6, 4], [-2.2, 0.8, 0, 3, 2, 3], [1.6, 1.0, 0.3, 3.4, 2.4, 3.2], [0, 1.6, -0.4, 2.6, 1.8, 2.6]]) box(w * s, h * s, d * s, m, dx * s, dy * s, dz * s, g);
  return g;
}
export function balloon(parent, x, y, z, color) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), mat(color, { roughness: 0.2 })); b.scale.y = 1.2; b.position.set(x, y, z); parent.add(b);
  box(0.02, 1.6, 0.02, mat('#ffffff'), x, y - 1.3, z, parent); return b;
}
export function ladder(scene, x, z, h, color = '#c68e5a') {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  box(0.15, h, 0.15, mat(color), -0.6, h / 2, 0, g); box(0.15, h, 0.15, mat(color), 0.6, h / 2, 0, g);
  for (let y = 0.5; y < h; y += 0.6) box(1.2, 0.1, 0.12, mat(color), 0, y, 0, g);
  return g;
}
export function hoop(scene, x, z, color = '#ff6b2c') {
  box(0.25, 7, 0.25, mat('#555'), x, 3.5, z - 0.9, scene);
  box(3, 2, 0.15, mat('#ffffff'), x, 7.4, z - 0.75, scene);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 8, 24), mat(color)); rim.rotation.x = Math.PI / 2; rim.position.set(x, 6.6, z); scene.add(rim);
  return rim;
}
export function ball(scene, color = '#ff7b22', r = 0.42) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(color)); b.castShadow = true; scene.add(b); return b; }
// rain streaks; returns update(t)
export function rain(scene, n = 500, area = 30, wind = 0.35) {
  const m = new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.55 });
  const geo = new THREE.BoxGeometry(0.03, 0.9, 0.03); const r = rng(99); const drops = [];
  for (let i = 0; i < n; i++) { const d = new THREE.Mesh(geo, m); d.userData = { x: (r() - 0.5) * area, z: (r() - 0.5) * area, y0: r() * 20, sp: 18 + r() * 8 }; d.rotation.z = wind; scene.add(d); drops.push(d); }
  return (t, cx = 0, cz = 0) => { for (const d of drops) { const u = d.userData; const y = 20 - ((u.y0 + t * u.sp) % 20); d.position.set(cx + u.x + (20 - y) * wind, y, cz + u.z); } };
}
export function confetti(scene, n = 160, seed = 88, area = [12, 6]) {
  const r = rng(seed), cols = ['#ff5a5f', '#ffd93b', '#3a86ff', '#06d6a0', '#f15bb5', '#ff8c42', '#ffffff'], geo = new THREE.PlaneGeometry(0.16, 0.26), list = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide })); m.userData = { x: (r() - 0.5) * area[0], z: (r() - 0.5) * area[1], y0: 9 + r() * 6, sp: 1.6 + r() * 1.6, rs: r() * 6, ph: r() * 6 }; scene.add(m); list.push(m); }
  return (ct, cx = 0, cy = 0, cz = 0) => list.forEach(m => { const u = m.userData; m.visible = ct > 0; m.position.set(cx + u.x + Math.sin(ct * 2 + u.ph) * 0.4, cy + u.y0 - ct * u.sp * 2.2, cz + u.z); m.rotation.set(ct * u.rs, ct * u.rs * 0.7, u.ph); });
}
export function cam(fov = 50) { return new THREE.PerspectiveCamera(fov, 540 / 960, 0.1, 500); }
export function look(c, pos, tgt) { c.position.copy(pos); c.lookAt(tgt); }

// ---------- runtime ----------
// scenes: array of { scene, camera, update(t, dur), dom?(t, dur) -> {flash, photo, shake, tint} }
export async function run(scenes) {
  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const STY = await (await fetch('story.json')).json();
  const BRIGHT = (STY.look || 'bright') === 'bright';
  // 'bright' = the look of the top "In this town" channels: flat sunny colours, no bloom, no vignette, matte plastic
  renderer.toneMapping = BRIGHT ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = BRIGHT ? 1.0 : 0.92;
  if (BRIGHT) { document.getElementById('vig').style.display = 'none'; for (const S of scenes) S.scene.traverse(m => { if (m.isMesh && m.material && m.material.clearcoat) { m.material.clearcoat = 0.3; } }); }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  for (const S of scenes) { if (!S.scene.environment) { S.scene.environment = envTex; S.scene.environmentIntensity = S.env ?? 0.35; } }
  const rt = new THREE.WebGLRenderTarget(1080, 1920, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt); composer.setPixelRatio(1); composer.setSize(1080, 1920);
  const rp = new RenderPass(scenes[0].scene, scenes[0].camera); composer.addPass(rp);
  const bloom = new UnrealBloomPass(new THREE.Vector2(540, 960), 0.4, 0.55, 0.82); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const FX = applyStyle(renderer, scenes, ShaderPass, composer);
  const TL = await (await fetch('timeline.json')).json();
  const ST = await (await fetch('story.json')).json();
  const HL = ST.highlights || [];
  const wordMode = (ST.captions || 'word') === 'word';
  const STOP = new Set(['the','and','for','his','her','was','you','she','him','with','that','this','one','are','but','not','all','our','out','its','get','got','has','had','who','can','back','from','into','your','they','them','what','when','just']);
  const hlWords = new Set(HL.join(' ').toLowerCase().split(/\s+/).map(w => w.replace(/[^a-z0-9']/g, '')).filter(w => w.length > 2 && !STOP.has(w)));
  const subEl = document.getElementById('sub'), flashEl = document.getElementById('flash'), tintEl = document.getElementById('tint'), stage = document.getElementById('stage');
  function setSub(t) {
    const s = TL.subs.find(s => t >= s.start && t < s.end);
    if (!s) { subEl.innerHTML = ''; return; }
    let html = s.text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    if (wordMode) { subEl.classList.add('word'); if ((ST.captionStyle || 'small') === 'small') subEl.classList.add('small'); if (hlWords.has(s.text.toLowerCase().replace(/[^a-z0-9']/g, ''))) html = `<span class="hl">${html}</span>`; }
    else for (const h of HL) html = html.replace(h, `<span class="hl">${h}</span>`);
    subEl.innerHTML = html;
    const k = clamp((t - s.start) / 0.16);
    subEl.style.transform = subEl.classList.contains('small') ? `scale(${0.9 + 0.1 * easeOutBack(k)})` : `scale(${0.78 + 0.22 * easeOutBack(k)})`;
  }
  window.renderAt = (t) => {
    let i = TL.scenes.findIndex(s => t >= s.start && t < s.start + s.dur);
    if (i < 0) i = TL.scenes.length - 1;
    const sc = TL.scenes[i], lt = Math.min(t - sc.start, sc.dur - 0.001);
    const S = scenes[i];
    S.update(FX ? FX.step(lt) : lt, sc.dur);
    const CAM = FX ? FX.camera(S.scene, S.camera) : S.camera;
    if (FX) FX.before(S.scene, CAM, t);
    rp.scene = S.scene; rp.camera = CAM;
    bloom.strength = (S.bloom ?? (FX?.bloom ?? (BRIGHT ? 0 : 0.4))) * 0.55; bloom.threshold = S.bloomThreshold ?? 0.92;
    composer.render();
    const dom = Object.assign({ flash: 0, photo: 0, shake: 0, tint: null }, S.dom ? S.dom(lt, sc.dur) : {});
    flashEl.style.opacity = dom.flash;
    tintEl.style.background = dom.tint || 'transparent';
    let tf = '';
    if (dom.photo) { stage.classList.add('photo'); tf = `scale(${dom.photo}) rotate(-3deg)`; } else stage.classList.remove('photo');
    if (dom.shake) tf += ` translate(${(Math.sin(t * 91) * dom.shake).toFixed(1)}px, ${(Math.cos(t * 73) * dom.shake).toFixed(1)}px)`;
    if (dom.shake) tf += ` scale(${(1 + dom.shake * 2.4 / 540).toFixed(4)})`; // no black edges while shaking
    canvas.style.transform = tf;
    setSub(t);
    return i;
  };
  window.TOTAL = TL.total;
  window.ready = true;
}
