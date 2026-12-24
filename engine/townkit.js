// townkit.js: reusable sets, cast and helpers for TownLife shorts (bright reference style).
// Usage in scenes.js:
//   import * as K from './townkit.js';  const { V, THREE, lerp, ease, seg, pop } = K;
import { member, memberOpts, randomCast, crowdOf, info, ROLES, CAST } from './cast.js';
export { member, memberOpts, randomCast, crowdOf, info, ROLES, CAST };
const CROWD_ROLES = ['kid_girl', 'kid_boy', 'bff', 'nerd', 'neighbor', 'mom', 'dad', 'teen_girl', 'skater', 'gamer'];
//   const ST = K.street({ seed: 3 });   const leo = ST.add(K.ME);
//   S.push(K.shot(ST, (t, d, p) => { K.place(leo, 5.4, K.SW, -6, -1.3); K.talk(leo, t); K.look(ST.cam, V(1, 4, -5), V(5.4, 3.4, -6)); }));
//   export const scenes = K.finish(S);
// Every set registers the avatars it creates (set.add / set.extras); K.shot hides them all before each frame, so a
// shot only shows what it places. Sidewalk: right side x 4..7 (top y = K.SW), houses at x = ±13 every 10 z from -95.
// Lamp posts at x = ±6.7, z = -90, -72, -54, -36, -18, 0, 18, 36: keep people and cameras away from them.
import { THREE, V, rbox, pmat, mat, box, makeAvatar, ME, townsperson, town, lights, room, park, tree, balloon, confetti, dog,
  skyTex, textTex, canvasTex, glowSprite, studs, brick, studMat, DECOR, clamp, lerp, ease, seg, easeOutBack, rng, cam, look } from './lib.js';
export { STYLE, STYLES } from './styles.js';
import { STYLE } from './styles.js';
export { THREE, V, rbox, pmat, mat, box, makeAvatar, ME, tree, balloon, confetti, dog, skyTex, textTex, canvasTex, glowSprite, studs, brick, studMat, DECOR, clamp, lerp, ease, seg, easeOutBack, rng, cam, look };

export const SW = 0.16;
// ---------- cast presets ----------
export const GRANDMA = { roblox: false, skin: '#f6c62a', hair: 'bun', hairColor: '#ececec', brow: '#bdbdbd', eye: '#141414', eyeStyle: 'oval', glasses: '#5a3a22', blush: true, shirt: '#ef8fbb', pants: '#7d5a92', shoes: '#f4f4f4', bowler: '#f6a9cb', hatBand: '#c9497f', hatY: 1.3, seed: 9 };
export const MAYOR = { roblox: false, skin: '#eac0a0', hair: 'short', hairColor: '#8a8a8a', brow: '#555', eye: '#141414', eyeStyle: 'oval', mustache: '#7a7a7a', shirt: '#2b2d42', pants: '#1f2133', shoes: '#111', tophat: '#1b1b1b', hatBand: '#c0392b', belt: '#111', seed: 2 };
export const MOM = { roblox: false, skin: '#f6c62a', hair: 'long', hairColor: '#5b3319', brow: '#3a2010', eye: '#141414', eyeStyle: 'oval', blush: true, shirt: '#3fa37a', pants: '#2b2d42', shoes: '#f4f4f4', seed: 31 };
export const DAD = { roblox: false, skin: '#f6c62a', hair: 'short', hairColor: '#5b3319', brow: '#3a2010', eye: '#141414', eyeStyle: 'oval', mustache: '#5b3319', shirt: '#3a86ff', pants: '#2b2d42', shoes: '#222', seed: 32 };
export const SIS = { roblox: false, skin: '#f6c62a', hair: 'bun', hairColor: '#5b3319', brow: '#3a2010', eye: '#141414', eyeStyle: 'oval', blush: true, shirt: '#f15bb5', pants: '#7b61ff', shoes: '#fff', seed: 33 };
export const BFF = { roblox: false, skin: '#8d5524', hair: 'puff', hairColor: '#161210', brow: '#140c08', eye: '#141414', eyeStyle: 'oval', shirt: '#ffb400', sleeve: 'short', pants: '#2f6fd6', shoes: '#e53935', cap: '#e53935', seed: 34 };
export const TEACHER = { roblox: false, skin: '#d9a47e', hair: 'bun', hairColor: '#3b2a20', brow: '#2a1a10', eye: '#141414', eyeStyle: 'oval', glasses: '#222', shirt: '#7b61ff', pants: '#2b2d42', shoes: '#222', seed: 35 };
export const BULLY = { roblox: false, skin: '#eac0a0', hair: 'messy', hairColor: '#d9b25f', brow: '#8a6a2a', eye: '#141414', eyeStyle: 'oval', shirt: '#e71d36', sleeve: 'short', pants: '#1d3557', shoes: '#111', seed: 36 };
export const HATS = ['#ff5a5f', '#3a86ff', '#06d6a0', '#ffb400', '#f15bb5', '#2b2d42', '#ff8c42', '#8338ec', '#ffffff', '#7d4e35'];
export function folk(r, extra = {}) {
  const h = r() < 0.45 ? (r() < 0.3 ? { tophat: HATS[Math.floor(r() * HATS.length)] } : { bowler: HATS[Math.floor(r() * HATS.length)] }) : {};
  return townsperson(r, { extra: { roblox: false, eyeStyle: 'oval', eye: '#141414', decor: DECOR[Math.floor(r() * DECOR.length)], ...h, ...extra } });
}

// ---------- pose / acting helpers ----------
export function place(av, x, y, z, ry = 0) { av.reset(); av.group.visible = true; av.group.position.set(x, av.group.position.y + y, z); av.group.rotation.y = ry; return av; }
export const face = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]); // heading from [x,z] toward [x,z]
export function talk(av, t, base = 'smile', on = true, alt = 'talk') { av.setExpr(on && Math.floor(t * 7.5) % 2 ? alt : base); if (on) { av.head.rotation.x += 0.05 * Math.sin(t * 9); av.head.rotation.z += 0.03 * Math.sin(t * 4.3); } }
export function idle(av, t, ph = 0) { av.head.rotation.y += 0.22 * Math.sin(t * 0.9 + ph); av.group.rotation.z += 0.025 * Math.sin(t * 1.3 + ph); av.arms[0].rotation.x += 0.08 * Math.sin(t * 1.1 + ph); av.arms[1].rotation.x += 0.08 * Math.sin(t * 1.2 + ph * 2); }
export const pop = (p, at, a, b, len = 0.09) => lerp(a, b, easeOutBack(seg(p, at, at + len)));
export function point(av, side = 1, up = 0) { av.arms[side].rotation.x = -1.55 - up; }
export function thumbs(av, side = 1, t = 0) { av.arms[side].rotation.x = -1.5 - 0.1 * Math.sin(t * 6); av.arms[side].rotation.z = side ? -0.25 : 0.25; }
export function hug(av) { av.arms[0].rotation.x = av.arms[1].rotation.x = -1.45; av.arms[0].rotation.z = 0.45; av.arms[1].rotation.z = -0.45; }
export function facepalm(av) { av.arms[1].rotation.x = -2.5; av.arms[1].rotation.z = -0.5; av.head.rotation.x = 0.25; }
export function shrug(av) { av.arms[0].rotation.z = -0.9; av.arms[1].rotation.z = 0.9; av.arms[0].rotation.x = av.arms[1].rotation.x = -0.6; }
export function hands(av, a = -1.3) { av.arms[0].rotation.x = av.arms[1].rotation.x = a; }
export function run(av, t) { av.walk(t * 11, 0.95); av.group.rotation.x = 0.15; }
export function jump(av, t, h = 1.2) { av.group.position.y += Math.abs(Math.sin(t * 5)) * h; av.cheer(t); }

// ---------- labels and effects ----------
export function sprite(text, color = '#fff', w = 3, stroke = '#000') {
  const t = canvasTex(1024, 256, (c, W, H) => { c.font = '900 120px "Arial Black", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 22; c.strokeStyle = stroke; c.strokeText(text, W / 2, H / 2); c.fillStyle = color; c.fillText(text, W / 2, H / 2); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(w, w / 4, 1); s.renderOrder = 10; return s;
}
// a sprite whose text can change every frame (counters, timers, battery %)
export function liveSprite(w = 3, aspect = 4) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 / aspect); const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(w, w / aspect, 1); s.renderOrder = 11;
  let last = null;
  s.set = (text, color = '#fff', bg = null) => { const k = text + color + bg; if (k === last) return; last = k; g.clearRect(0, 0, c.width, c.height);
    if (bg) { g.fillStyle = bg; const r = c.height * 0.3; g.beginPath(); g.roundRect(20, 10, c.width - 40, c.height - 20, r); g.fill(); }
    g.font = `900 ${Math.round(c.height * 0.62)}px "Arial Black", Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = c.height * 0.1; g.strokeStyle = '#000'; g.strokeText(text, c.width / 2, c.height / 2 + 4); g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2 + 4); tex.needsUpdate = true; };
  return s;
}
export function signPlane(text, w, h, o = {}) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTex(text, { w: 1024, h: Math.round(1024 * h / w), ...o }), roughness: 0.7 })); }
export function phone(av, side = 1) { const p = rbox(0.46, 0.78, 0.1, pmat('#222'), 0, -1.55, 0.3, av.arms[side], 0.05); rbox(0.38, 0.62, 0.02, new THREE.MeshBasicMaterial({ color: '#6fd0ff' }), 0, 0.02, 0.055, p, 0.01); return p; }
export function emoji(text, size = 1.4) { // emoji-like icon sprite (✨ ♪ ❤ ? ! z)
  const t = canvasTex(256, 256, (c, W) => { c.font = '200px "Segoe UI Emoji", "Arial Black"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 14; c.strokeStyle = '#000'; c.strokeText(text, W / 2, W / 2 + 10); c.fillStyle = '#fff'; c.fillText(text, W / 2, W / 2 + 10); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(size, size, 1); s.renderOrder = 10; return s;
}
// a little rain cloud that follows someone: returns { group, update(t, x, y, z, on) }
export function rainCloud(scene) {
  const g = new THREE.Group(); scene.add(g); const m = mat('#7d8596', { roughness: 0.9 });
  for (const [x, y, w, h] of [[0, 0, 2.6, 0.9], [-0.8, 0.4, 1.3, 1.1], [0.6, 0.5, 1.5, 1.2]]) rbox(w, h, 1.4, m, x, y, 0, g, 0.3);
  const dm = new THREE.MeshBasicMaterial({ color: '#9fc4ff', transparent: true, opacity: 0.8 }), geo = new THREE.BoxGeometry(0.05, 0.45, 0.05), r = rng(9), drops = [];
  for (let i = 0; i < 40; i++) { const d = new THREE.Mesh(geo, dm); d.userData = { x: (r() - 0.5) * 2.2, z: (r() - 0.5) * 1.1, o: r() }; g.add(d); drops.push(d); }
  return { group: g, update(t, x, y, z, on = true) { g.visible = on; g.position.set(x, y, z); for (const d of drops) { const u = d.userData; d.position.set(u.x, -((u.o + t * 2.2) % 1) * 3.2, u.z); } } };
}

// ---------- sets ----------
export function makeSet(scene, c, extra = {}) {
  const set = { scene, cam: c, avatars: [], props: [], fov: c.fov, ...extra };
  set.add = (o) => { const a = makeAvatar(o); scene.add(a.group); set.avatars.push(a); return a; };
  set.cast = (role, seed = 1, ex = {}) => { const a = member(role, seed, ex); scene.add(a.group); set.avatars.push(a); return a; };   // random-look NPC from cast.json
  set.crowd = (seed, n = 6, roles) => Array.from({ length: n }, (_, i) => set.cast((roles || CROWD_ROLES)[(seed * 7 + i * 5) % (roles || CROWD_ROLES).length], seed * 100 + i));
  set.addFolk = (r, ex) => { const a = folk(r, ex); scene.add(a.group); set.avatars.push(a); return a; };
  set.prop = (obj) => { scene.add(obj); set.props.push(obj); return obj; };
  set.reset = () => { c.fov = set.fov; c.updateProjectionMatrix(); for (const a of set.avatars) { a.reset(); a.group.visible = false; a.setHat(1); a.group.scale.setScalar(a.baseScale || 1); } for (const p of set.props) p.visible = false; if (c.fov !== set.fov) { c.fov = set.fov; c.updateProjectionMatrix(); } };
  return set;
}
// sunny street. o: seed, mood, shop: { text, color, z } replaces the left house at that z with a shop
export function street(o = {}) {
  const scene = new THREE.Scene(), c = cam(o.fov || 40);
  const tw = town(scene, { mood: o.mood || 'day', seed: o.seed || 3, cross: o.cross ?? 12 });
  lights(scene, { mood: o.mood || 'day', target: V(5, 0, -10), sx: -16, sy: 30, sz: 18, shadowSize: 30 });
  for (const sh of o.shops || []) {
    const hs = tw.houses.find(h => h.x < 0 && Math.abs(h.z - sh.z) < 1); if (hs) hs.g.visible = false;
    const bk = new THREE.Group(); bk.position.set(-13, 0, sh.z); scene.add(bk);
    rbox(7.5, 6.2, 7.5, mat(sh.wall || '#ffc2d4', { roughness: 0.8 }), 0, 3.1, 0, bk, 0.1); rbox(8, 0.5, 8, mat(sh.color || '#d9577f'), 0, 6.35, 0, bk, 0.08);
    const aw = canvasTex(256, 64, (cx, w, h) => { for (let i = 0; i < 8; i++) { cx.fillStyle = i % 2 ? '#ffffff' : (sh.color || '#e8416f'); cx.fillRect(i * w / 8, 0, w / 8 + 1, h); } });
    const awn = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 6.6), new THREE.MeshStandardMaterial({ map: aw })); awn.position.set(4.4, 3.9, 0); awn.rotation.z = -0.35; bk.add(awn);
    const sg = signPlane(sh.text, 5.5, 1.3, { bg: '#fff3c4', fg: sh.color || '#c2185b' }); sg.position.set(3.79, 5.0, 0); sg.rotation.y = Math.PI / 2; bk.add(sg);
    box(0.1, 2.2, 3.2, mat('#a9dbff', { roughness: 0.1 }), 3.78, 1.9, -1.5, bk); rbox(0.14, 2.6, 1.4, mat('#8b5a3c'), 3.78, 1.4, 2.2, bk, 0.04);
  }
  const set = makeSet(scene, c, { houses: tw.houses }); if (STYLE === 'mario') { for (const z of [-24, -46, -70]) platforms(set, 0, 6.2, z); for (const z of [-15, -35, -55, 5]) pipe(scene, -8.6, 0, z, 2.4); }
  const r = rng((o.seed || 3) * 7 + 1); set.extras = []; for (let i = 0; i < (o.extras ?? 8); i++) set.extras.push(set.addFolk(r));
  // walkers along the sidewalks around z0
  set.walkers = (t, n = 6, z0 = 0) => set.extras.slice(0, n).forEach((f, i) => { const dir = i % 2 ? -1 : 1, x = i % 2 ? 4.7 : 6.3; const z = z0 - 14 + ((i * 5.3 + dir * t * 1.6) % 28 + 28) % 28; place(f, x, SW, z, dir > 0 ? 0 : Math.PI); f.walk(t * 5 + i, 0.55); });
  return set;
}
// interior room. o: kind 'home' | 'class' | 'shop', wall, floor, h
export function interior(o = {}) {
  const scene = new THREE.Scene(), c = cam(o.fov || 44), kind = o.kind || 'home';
  room(scene, { wall: o.wall || (kind === 'class' ? '#cfe6ff' : '#fff0d4'), side: o.side || (kind === 'class' ? '#bcdcff' : '#ffe6bd'), floor: o.floor || '#d99a5b', floorTex: 'wood', ceiling: '#fffaf0', h: o.h || 9, ambient: 1.8, light: 1.5, lightColor: '#fff3df' });
  box(30, 12, 0.3, mat(o.wall || '#fff0d4'), 0, 6, 15, scene); // front wall (behind wide cameras)
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ color: '#8fd0ff' })); sky.position.set(-4.5, 4.4, -4.0); scene.add(sky);
  for (const [w, h, x, y] of [[4.4, 0.25, -4.5, 5.95], [4.4, 0.25, -4.5, 2.85], [0.25, 3.3, -6.6, 4.4], [0.25, 3.3, -2.4, 4.4], [0.15, 3, -4.5, 4.4]]) rbox(w, h, 0.3, pmat('#ffffff'), x, y, -3.95, scene, 0.04);
  const set = makeSet(scene, c, { kind });
  if (kind === 'home') {
    rbox(6, 2.6, 1.6, pmat('#8fd3c3'), 5.5, 1.3, -3.2, scene, 0.06); rbox(6.2, 0.2, 1.8, pmat('#ffffff'), 5.5, 2.7, -3.2, scene, 0.04); rbox(2.2, 5.8, 1.8, pmat('#f4f4f4'), 9.4, 2.9, -3.1, scene, 0.15);
    rbox(4.4, 0.25, 2.8, pmat('#c98b55'), 0, 2.2, 1.2, scene, 0.05); for (const x of [-1.8, 1.8]) for (const z of [0.1, 2.3]) rbox(0.25, 2.1, 0.25, pmat('#a8743f'), x, 1.05, z, scene, 0.04);
    rbox(5.5, 1.6, 2.2, pmat('#6c8ef5'), -6.5, 0.8, 4, scene, 0.3); rbox(5.5, 1.8, 0.7, pmat('#5b7be0'), -6.5, 1.9, 3.1, scene, 0.3); // sofa
    rbox(3.4, 2.0, 0.2, pmat('#1b1b1b'), -6.5, 3.4, 9.0, scene, 0.05); // tv on a back stand
    set.table = V(0, 2.33, 1.2); set.sofa = V(-6.5, 1.6, 4.0);
  } else if (kind === 'class') {
    box(10, 3.6, 0.15, mat('#2f5d46', { roughness: 0.9 }), 0, 5.0, -3.95, scene); box(10.4, 0.25, 0.3, mat('#a8743f'), 0, 3.15, -3.85, scene);
    set.board = (text) => { const bt = canvasTex(1024, 368, (cx, w, h) => { cx.clearRect(0, 0, w, h); cx.fillStyle = '#f4f4f4'; cx.font = 'bold 84px "Comic Sans MS", Arial'; cx.textAlign = 'center'; text.split('\n').forEach((l, i, a) => cx.fillText(l, w / 2, h / 2 + (i - (a.length - 1) / 2) * 110 + 28)); }); const bp = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 3.45), new THREE.MeshBasicMaterial({ map: bt, transparent: true })); bp.position.set(0, 5.0, -3.86); scene.add(bp); };
    set.desks = [];
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) { const x = (col - 1) * 4.2, z = 1.5 + row * 3.6; rbox(2.4, 0.15, 1.5, pmat('#f2d6a2'), x, 1.9, z - 1.25, scene, 0.04); rbox(1.3, 0.14, 1.2, pmat('#3a86ff'), x, 1.05, z + 0.1, scene, 0.04); set.desks.push({ x, z }); }
  }
  const r = rng(o.seed || 41); set.extras = []; for (let i = 0; i < (o.extras ?? 9); i++) { const k = set.addFolk(r, kind === 'class' ? {} : {}); if (kind === 'class') { k.group.scale.setScalar(0.85); k.baseScale = 0.85; } set.extras.push(k); }
  return set;
}
// park. o: golden (sunset light), party: { banner } adds tables, cake, balloons, banner
export function parkSet(o = {}) {
  const scene = new THREE.Scene(), c = cam(o.fov || 40);
  park(scene, { seed: o.seed || 55 });
  if (o.golden) { scene.background = skyTex('#7fb0f0', '#ffd09a'); scene.fog = new THREE.Fog('#ffd09a', 45, 130); }
  lights(scene, { mood: o.golden ? 'golden' : 'day', target: V(0, 0, -3), sx: o.golden ? -18 : 14, sy: o.golden ? 14 : 28, sz: o.golden ? 10 : 20, shadowSize: 28 });
  box(3.2, 0.04, 40, mat('#e8d9b5', { roughness: 0.9 }), 0, 0.02, 14, scene);
  const set = makeSet(scene, c); if (STYLE === 'mario') { platforms(set, 0, 6.6, -14); pipe(scene, -9, 0, -11, 2.6); pipe(scene, 9.5, 0, -13, 3.4); }
  // playground bits
  rbox(3.4, 0.3, 1.2, pmat('#a8743f'), 7, 1.0, 6, scene, 0.05); for (const dx of [-1.4, 1.4]) rbox(0.2, 1.0, 0.2, pmat('#6b4a2a'), 7 + dx, 0.5, 6, scene, 0.04); // bench
  for (const dx of [-1.6, 1.6]) rbox(0.25, 5, 0.25, pmat('#e53935'), -8 + dx, 2.5, 4, scene, 0.05); rbox(3.6, 0.25, 0.25, pmat('#e53935'), -8, 5, 4, scene, 0.05); // swing frame
  if (o.party) {
    for (const x of [-6.5, 6.5]) rbox(0.3, 7, 0.3, pmat('#ffffff'), x, 3.5, -8, scene, 0.05);
    const bn = signPlane(o.party.banner || 'PARTY!', 12, 1.6, { bg: '#ff8fb8', fg: '#ffffff', font: '900 120px "Arial Black", Arial' }); bn.position.set(0, 6.2, -8); scene.add(bn);
    for (const x of [-4.2, 0, 4.2]) { rbox(x ? 4.6 : 2.4, 0.2, 2.2, pmat('#ffffff'), x, 2.0, -4.5, scene, 0.05); }
    const cake = new THREE.Group(); cake.position.set(0, 2.1, -4.5); scene.add(cake); rbox(1.9, 0.75, 1.6, pmat('#fff4e8'), 0, 0.38, 0, cake, 0.12); rbox(1.4, 0.6, 1.1, pmat('#ff8fb8'), 0, 1.05, 0, cake, 0.12);
    const bals = new THREE.Group(); scene.add(bals); ['#ff5a5f', '#ffd23f', '#3a86ff', '#06d6a0', '#f15bb5', '#8338ec'].forEach((cl, i) => balloon(bals, (i < 3 ? -6 : 6) + (i % 3 - 1) * 0.7, 4.0 + (i % 2) * 0.5, -4.6, cl));
    set.conf = confetti(scene, 200, 5, [18, 8]);
  }
  const r = rng(o.seed || 55); set.extras = []; for (let i = 0; i < (o.extras ?? 14); i++) set.extras.push(set.addFolk(r));
  set.crowdSpots = set.extras.map((f, i) => ({ x: -9 + (i % 7) * 3 + (r() - 0.5) * 0.6, z: -5 - Math.floor(i / 7) * 2.2 + (r() - 0.5) * 0.6, ph: r() * 6 }));
  return set;
}
// school yard / plaza with a building front (school, city hall, mall). o: text, color
export function plaza(o = {}) {
  const scene = new THREE.Scene(), c = cam(o.fov || 40);
  scene.background = skyTex('#4fa8ff', '#d4ecff'); scene.fog = new THREE.Fog('#d4ecff', 50, 140);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), studMat('#79c768', 300)); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  box(28, 0.1, 24, mat(o.ground || '#d8d2c6', { roughness: 0.8 }), 0, 0.05, 2, scene); { const f = new THREE.Mesh(new THREE.PlaneGeometry(28, 24), studMat(o.ground || '#d8d2c6', 24, 1)); f.rotation.x = -Math.PI / 2; f.position.set(0, 0.105, 2); f.receiveShadow = true; scene.add(f); }
  lights(scene, { mood: 'day', target: V(0, 0, -2), sx: 14, sy: 26, sz: 22, shadowSize: 28 });
  const W = mat(o.wall || '#f6f1e7', { roughness: 0.7 });
  rbox(24, o.h || 10, 7, W, 0, (o.h || 10) / 2, -10, scene, 0.1);
  for (let i = 0; i < 2; i++) for (const x of [-8, -4, 4, 8]) { rbox(2.2, 1.8, 0.2, mat('#a9dbff', { roughness: 0.1 }), x, 3 + i * 3.4, -6.45, scene, 0.05); }
  const sg = signPlane(o.text || 'SCHOOL', 9, 1.3, { bg: o.color || '#3a86ff', fg: '#ffffff' }); sg.position.set(0, (o.h || 10) - 1.4, -6.44); scene.add(sg);
  rbox(3.4, 4.6, 0.3, mat('#8b5a3c'), 0, 2.4, -6.45, scene, 0.04); box(2.6, 4.0, 0.2, mat('#2b1a10'), 0, 2.1, -6.35, scene);
  for (const x of [-13, 13]) tree(scene, x, -2, 1.2);
  const set = makeSet(scene, c); if (STYLE === 'mario') { platforms(set, 0, 6.6, -5); pipe(scene, -9.5, 0, -4, 2.4); pipe(scene, 9.5, 0, -4, 3); }
  const r = rng(o.seed || 77); set.extras = []; for (let i = 0; i < (o.extras ?? 14); i++) set.extras.push(set.addFolk(r));
  set.crowdSpots = set.extras.map((f, i) => ({ x: -8 + (i % 7) * 2.6 + (r() - 0.5) * 0.6, z: 2.5 + Math.floor(i / 7) * 2.6 + r() * 0.5, ph: r() * 6 }));
  return set;
}

// ---------- shots ----------
// shot(set, fn): hides the set's avatars/props, then fn(t, dur, p, set) places what this shot shows
export function shot(set, fn, o = {}) { return { scene: set.scene, camera: set.cam, ...o, update(t, d) { set.reset(); set.spin?.forEach((c, i) => { c.rotation.y = t * 3.2 + i * 0.4; }); fn(t, d, t / d, set); } }; }
// wide lens for one shot: call inside fn
export function lens(set, fov) { set.cam.fov = fov; set.cam.updateProjectionMatrix(); }
// finish(S): adds the gentle push-in every reference shot has (sc.push, default 0.06)
export function finish(S) {
  // a slow zoom (fov) rather than a dolly, so close-ups never end up inside a face
  for (const sc of S) { const up = sc.update; sc.update = (t, d) => { up(t, d); const c = sc.camera; c.fov = c.fov * (1 - (sc.push ?? 0.07) * (t / d)); c.updateProjectionMatrix(); }; }
  return S;
}
// orbit(cam, target, dist, yawDeg, up): camera at `dist` from target; yaw 0 = camera on +z side, 90 = on +x side,
// -90 = on -x side (the road, for right-sidewalk scenes); `up` raises the camera above the target.
// Safe distances at fov 40: close-up 5–6, medium 7–9, wide 11+.
export function orbit(c, target, dist, yawDeg = 0, up = 0.6) { const a = yawDeg * Math.PI / 180; c.position.set(target.x + Math.sin(a) * dist, target.y + up, target.z + Math.cos(a) * dist); c.lookAt(target); }

// ---------- crowd chant (speaker "chant" in story.json): fists pump on every shout ----------
// beat = story.json chantBeat (default 0.6); the shout lands at t = k * beat from the line start (+ lead)
export function pump(av, t, beat = 0.6, ph = 0, lead = 0.08) {
  const u = ((t - lead) / beat + ph) % 1, hit = Math.exp(-Math.max(0, u) * 7);
  av.arms[1].rotation.z = 2.3 + 0.5 * hit; av.arms[0].rotation.z = -(0.3 + 0.2 * hit); av.arms[0].rotation.x = -0.5;
  av.group.position.y += 0.25 * hit; av.head.rotation.x -= 0.12 * hit; av.setExpr(hit > 0.4 ? 'happy' : 'talk');
}
// the whole set's crowd (crowdSpots) chanting; returns the avatars used
export function chantCrowd(set, t, beat = 0.6, faceTo = [0, 20]) {
  (set.extras || []).forEach((f, i) => { const sp = set.crowdSpots?.[i]; if (!sp) return; place(f, sp.x, 0, sp.z, face([sp.x, sp.z], faceTo)); pump(f, t, beat, (i % 3) * 0.02); });
  return set.extras || [];
}
// a big name that slams in on every shout: const big = K.chantText(set); in a shot: big.show(t, 'MAX!', x, y, z, beat)
export function chantText(set, w = 6) {
  const s = liveSprite(w, 3.2); set.prop(s);
  s.show = (t, text, x, y, z, beat = 0.6, lead = 0.08) => { const u = ((t - lead) / beat) % 1, k = 1 + 0.35 * Math.exp(-Math.max(0, u) * 9); s.visible = t > lead; s.set(text, '#FFC21A'); s.position.set(x, y, z); s.scale.set(w * k, w / 3.2 * k, 1); };
  return s;
}

// ---------- HUSS! HUSS! HUSS! (speaker "huss"): fast triples of shouts, a basketball bounce on every one ----------
// Same timing as huss.py: shout times of assets/sounds/fx/huss.wav (huss.json).
export const HUSS = { off: [0, 0.213, 0.402], group: 0.969, lead: 0.1 };
export const hussTimes = (n = 6) => Array.from({ length: n }, (_, k) => HUSS.lead + Math.floor(k / 3) * HUSS.group + HUSS.off[k % 3]);
// state at shot time t for n shouts: i = index of the last shout (-1 before the first), hit = 1 on the shout then fades, on = a triple is running
export function hussHit(t, n = 6) { const T = hussTimes(n); let i = -1; T.forEach((x, k) => { if (t >= x) i = k; }); const u = i < 0 ? 9 : t - T[i]; return { i, hit: i < 0 ? 0 : Math.exp(-u * 14), on: u < 0.24, u, next: T[i + 1] !== undefined ? T[i + 1] - t : 9 }; }
export function basketball(set, r = 0.48) {
  const g = new THREE.Group(), line = mat('#3a2010'); const b = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat('#e8792a', { roughness: 0.7 })); b.castShadow = true; g.add(b);
  for (const [x, y] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) { const q = new THREE.Mesh(new THREE.TorusGeometry(r * 1.003, 0.018, 6, 40), line); q.rotation.set(x, y, 0); g.add(q); }
  g.radius = r; return set.prop(g);
}
// av slams the ball on every shout and holds it in the pause. Call after place(av, ...). ball = K.basketball(set)
export function hussDribble(av, ball, t, n = 6) {
  const h = hussHit(t, n), top = 2.0, low = 1.05; let y;                  // ball height above the ground
  if (h.i < 0 || (!h.on && h.next > 0.13)) y = h.i < 0 ? top : lerp(low, top, ease(clamp((h.u - 0.1) / 0.2))); else if (h.next < 0.13) y = lerp(0, h.on ? low : top, h.next / 0.13); else y = lerp(0, low, clamp(h.u / 0.06));
  if (h.i < 0 && h.next < 0.08) y = lerp(0, top, h.next / 0.08);
  const s = av.group.scale.x, a = av.group.rotation.y, lx = -0.95 * s, lz = 1.0 * s, base = av.group.position.y;
  ball.visible = true; ball.position.set(av.group.position.x + lx * Math.cos(a) + lz * Math.sin(a), base + ball.radius + y * s, av.group.position.z - lx * Math.sin(a) + lz * Math.cos(a)); ball.rotation.set(t * 5, 0.4, 0); ball.scale.set(1 + 0.18 * h.hit * (y < 0.4), 1 - 0.18 * h.hit * (y < 0.4), 1 + 0.18 * h.hit * (y < 0.4));
  av.arms[0].rotation.x = lerp(-0.62, -1.15, clamp(y / top)); av.arms[1].rotation.x = -0.45; av.arms[1].rotation.z = 0.35;
  av.group.rotation.x = 0.1 + 0.06 * h.hit; av.head.rotation.x = -0.1 + 0.2 * h.hit; av.setExpr(h.on ? 'happy' : 'determined'); return h;
}
// the people around jump a little on every shout
export function hussPump(av, t, n = 6, ph = 0) { const h = hussHit(t - ph, n); av.arms[1].rotation.x = -2.5 - 0.45 * h.hit; av.arms[0].rotation.x = -0.6; av.group.position.y += 0.22 * h.hit; av.head.rotation.x += 0.12 * h.hit; av.setExpr(h.on ? 'happy' : 'determined'); }


// ---------- Roblox-style props (v7) ----------
// const cup = K.item('trophy'); set.prop(cup); cup.visible = true in the shot; or K.hold(av, 'sword') -> in the hand (shown/hidden with .visible)
const _cyl = (r, h, m, x, y, z, p, r2 = r, n = 20) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, n), m); q.position.set(x, y, z); q.castShadow = true; p.add(q); return q; };
const ITEMS = {
  coin(g) { const a = pmat('#ffc61a', { roughness: 0.25 }), b = pmat('#ffe06b', { roughness: 0.25 }); _cyl(0.42, 0.14, a, 0, 0.42, 0, g).rotation.x = Math.PI / 2; _cyl(0.31, 0.18, b, 0, 0.42, 0, g).rotation.x = Math.PI / 2; rbox(0.18, 0.18, 0.22, a, 0, 0.42, 0, g, 0.02).rotation.z = Math.PI / 4; },
  cash(g) { for (let i = 0; i < 4; i++) { const b = rbox(0.95, 0.13, 0.5, pmat(i % 2 ? '#4fc06a' : '#3aa856'), 0, 0.07 + i * 0.14, 0, g, 0.02); b.rotation.y = (i % 2 ? 1 : -1) * 0.05; } rbox(0.2, 0.6, 0.54, pmat('#fff3c4'), 0, 0.29, 0, g, 0.02); },
  gem(g) { const m = pmat('#35d6ff', { roughness: 0.1, flatShading: true }); _cyl(0.4, 0.2, m, 0, 0.62, 0, g, 0.26, 6); _cyl(0.01, 0.52, m, 0, 0.26, 0, g, 0.4, 6); },
  trophy(g) { const m = pmat('#ffc61a', { roughness: 0.25 }); rbox(0.6, 0.2, 0.6, pmat('#3a2a22'), 0, 0.1, 0, g, 0.03); rbox(0.16, 0.3, 0.16, m, 0, 0.34, 0, g, 0.03); rbox(0.62, 0.5, 0.5, m, 0, 0.72, 0, g, 0.08); for (const s of [-1, 1]) { rbox(0.2, 0.08, 0.1, m, s * 0.4, 0.86, 0, g, 0.02); rbox(0.08, 0.3, 0.1, m, s * 0.47, 0.72, 0, g, 0.02); rbox(0.2, 0.08, 0.1, m, s * 0.4, 0.58, 0, g, 0.02); } },
  gift(g, c = '#e53935') { brickBox(g, 0.9, 0.7, 0.9, c, 0.35); rbox(0.98, 0.18, 0.98, pmat(c), 0, 0.74, 0, g, 0.03); const r = pmat('#ffd23f'); rbox(0.18, 0.86, 1.0, r, 0, 0.42, 0, g, 0.02); rbox(1.0, 0.86, 0.18, r, 0, 0.42, 0, g, 0.02); for (const s of [-1, 1]) rbox(0.32, 0.2, 0.16, r, s * 0.18, 0.95, 0, g, 0.05).rotation.z = s * 0.45; },
  soda(g, c = '#2f6fd6') { _cyl(0.22, 0.62, pmat(c), 0, 0.35, 0, g); _cyl(0.19, 0.05, pmat('#dfe5ea'), 0, 0.68, 0, g); _cyl(0.19, 0.05, pmat('#dfe5ea'), 0, 0.03, 0, g); _cyl(0.225, 0.14, pmat('#ffffff'), 0, 0.38, 0, g); },
  burger(g) { rbox(0.8, 0.18, 0.8, pmat('#d9964a'), 0, 0.09, 0, g, 0.06); rbox(0.84, 0.14, 0.84, pmat('#6b3a20'), 0, 0.25, 0, g, 0.05); rbox(0.9, 0.05, 0.9, pmat('#ffc61a'), 0, 0.34, 0, g, 0.02); rbox(0.92, 0.07, 0.92, pmat('#57c04f'), 0, 0.4, 0, g, 0.03); rbox(0.8, 0.3, 0.8, pmat('#e0a050'), 0, 0.57, 0, g, 0.09); for (const [x, z] of [[-0.2, 0.15], [0.15, 0.2], [0.05, -0.15], [-0.15, -0.2], [0.25, -0.05]]) rbox(0.07, 0.04, 0.07, pmat('#fff3d6'), x, 0.73, z, g, 0.01); },
  pizza(g) { rbox(1.3, 0.1, 1.3, pmat('#d9964a'), 0, 0.05, 0, g, 0.04); rbox(1.14, 0.08, 1.14, pmat('#ffcf4a'), 0, 0.1, 0, g, 0.03); for (const [x, z] of [[-0.32, -0.3], [0.3, -0.32], [0, 0.02], [-0.33, 0.32], [0.33, 0.3]]) _cyl(0.13, 0.05, pmat('#d63a2a'), x, 0.16, z, g); },
  sword(g) { rbox(0.16, 0.42, 0.16, pmat('#5a3a22'), 0, 0.21, 0, g, 0.03); rbox(0.62, 0.14, 0.2, pmat('#ffc61a'), 0, 0.48, 0, g, 0.03); rbox(0.2, 1.4, 0.08, pmat('#dce8f5', { roughness: 0.2 }), 0, 1.22, 0, g, 0.02); rbox(0.05, 1.3, 0.1, pmat('#a9bfd6'), 0, 1.18, 0, g, 0.01); },
  key(g) { const m = pmat('#ffc61a', { roughness: 0.25 }); const t = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 10, 20), m); t.position.y = 0.85; t.castShadow = true; g.add(t); rbox(0.12, 0.62, 0.12, m, 0, 0.35, 0, g, 0.02); rbox(0.24, 0.1, 0.12, m, 0.14, 0.1, 0, g, 0.02); rbox(0.18, 0.1, 0.12, m, 0.12, 0.27, 0, g, 0.02); },
  book(g, c = '#7b2ff7') { rbox(0.8, 0.07, 1.0, pmat(c), 0, 0.04, 0, g, 0.02); rbox(0.74, 0.18, 0.94, pmat('#fff8e6'), 0.01, 0.16, 0, g, 0.01); rbox(0.8, 0.07, 1.0, pmat(c), 0, 0.28, 0, g, 0.02); rbox(0.08, 0.3, 1.0, pmat(c), -0.38, 0.16, 0, g, 0.02); rbox(0.4, 0.02, 0.3, pmat('#ffd23f'), 0.05, 0.32, 0, g, 0.01); },
  chest(g) { rbox(1.3, 0.6, 0.85, pmat('#8b5a34'), 0, 0.3, 0, g, 0.04); rbox(1.36, 0.36, 0.9, pmat('#a06a3e'), 0, 0.78, 0, g, 0.1); const m = pmat('#ffc61a', { roughness: 0.25 }); for (const x of [-0.5, 0.5]) rbox(0.14, 1.0, 0.94, m, x, 0.49, 0, g, 0.03); rbox(0.26, 0.3, 0.12, m, 0, 0.6, 0.45, g, 0.03); },
  crate(g) { rbox(1, 1, 1, pmat('#c98d52'), 0, 0.5, 0, g, 0.03); const m = pmat('#a36c39'); for (const s of [-1, 1]) { for (const y of [0.08, 0.92]) { rbox(1.06, 0.16, 0.08, m, 0, y, s * 0.5, g, 0.02); rbox(0.08, 0.16, 1.06, m, s * 0.5, y, 0, g, 0.02); } for (const z of [-0.5, 0.5]) rbox(0.16, 1, 0.08, m, s * 0.45, 0.5, z, g, 0.02); } rbox(0.14, 1.05, 0.06, m, 0, 0.5, 0.5, g, 0.02).rotation.z = 0.78; },
  brick(g, c = '#e53935') { brickBox(g, 1.2, 0.5, 0.6, c, 0.3); },
};
function brickBox(g, w, h, d, c, step) { brick(w, h, d, pmat(c), 0, h / 2, 0, g, step); }
export const ITEM_KINDS = Object.keys(ITEMS);
export function item(kind, color, size = 1) { if (!ITEMS[kind]) throw new Error('unknown item ' + kind + ' (have: ' + ITEM_KINDS.join(', ') + ')'); const g = new THREE.Group(); ITEMS[kind](g, color); g.scale.setScalar(size); return g; }
export function hold(av, kind, side = 1, o = {}) { const g = item(kind, o.color, o.size || 0.8); g.position.set(0, -1.38, 0.34); g.rotation.x = o.tilt ?? 1.2; av.arms[side].add(g); return g; }

// ---------- platform world (style 'mario'): our own blocks, pipes, coins and flag; never Nintendo characters, logos, names or music ----------
export function pipe(scene, x, y, z, h = 2.4, color = '#35b84a') { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); const m = pmat(color); _cyl(0.95, h, m, 0, h / 2, 0, g, 0.95, 28); _cyl(1.2, 0.75, m, 0, h + 0.1, 0, g, 1.2, 28); _cyl(0.92, 0.02, pmat('#0c2c14'), 0, h + 0.49, 0, g, 0.92, 28); return g; }
let _bonus = null;
export function block(parent, kind, x, y, z, s = 1.3) {
  if (kind === 'bonus') { _bonus ||= new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTex(128, 128, c => { c.fillStyle = '#ffb81f'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#b86a10'; c.lineWidth = 10; c.strokeRect(5, 5, 118, 118); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 17 : 38; c.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r); } c.fill(); }) }); return box(s, s, s, _bonus, x, y, z, parent); }
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); const a = pmat('#c4622d'), b = pmat('#a94e20'); for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) rbox(s * (r % 2 ? [0.28, 0.68][k] : 0.48), s * 0.31, s * 0.98, (r + k) % 2 ? a : b, r % 2 ? [-0.35, 0.15][k] * s : (k - 0.5) * 0.5 * s, (r - 1) * s / 3, 0, g, 0.03); return g;
}
export function platforms(set, x, y, z) { ['brick', 'bonus', 'brick', 'bonus', 'brick'].forEach((k, i) => block(set.scene, k, x + (i - 2) * 1.32, y, z)); set.spin ||= []; for (const i of [-2, 0, 2]) { const c = item('coin', null, 1.3); c.position.set(x + i * 1.32, y + 0.75, z); set.scene.add(c); set.spin.push(c); } }
// a whole side-scroller level: characters walk along x at y = 0, z = 0; camera on +z. o: seed, extras
export function platformSet(o = {}) {
  const scene = new THREE.Scene(), c = cam(o.fov || 42), r = rng(o.seed || 5); scene.background = skyTex('#4aa6ff', '#bfe6ff'); scene.fog = new THREE.Fog('#bfe6ff', 45, 130);
  lights(scene, { mood: 'day', target: V(0, 0, 0), sx: 12, sy: 24, sz: 20, shadowSize: 28 });
  const G = [pmat('#58c74a'), pmat('#4ab63d')], D = [pmat('#b9703a'), pmat('#a86230')]; for (let i = -14; i <= 14; i++) { const q = Math.abs(i) % 2; rbox(1.98, 0.7, 7, G[q], i * 2, -0.35, 0, scene, 0.05); for (let k = 0; k < 3; k++) rbox(1.98, 1.4, 6.8, D[(q + k) % 2], i * 2, -1.4 - k * 1.4, 0, scene, 0.05); }
  for (let i = 0; i < 6; i++) { const w = 7 + r() * 5, x = (i - 2.5) * 12, g = mat(i % 2 ? '#6fd067' : '#8bdc7c'); for (let k = 0; k < 4; k++) rbox(w * (1 - k * 0.22), 2.2, 5, g, x, -1 + k * 2.1, -16 - (i % 2) * 5, scene, 0.2); }
  for (let i = 0; i < 7; i++) { const g = new THREE.Group(); g.position.set((i - 3) * 8 + r() * 3, 10 + r() * 5, -20 - r() * 8); scene.add(g); const m = mat('#ffffff', { roughness: 0.9 }); rbox(4.5, 1.2, 2, m, 0, 0, 0, g, 0.3); rbox(2.4, 1.4, 2, m, 0.3, 0.9, 0, g, 0.3); }
  const set = makeSet(scene, c); platforms(set, 0, 6.0, -2); platforms(set, -11, 6.0, -2); pipe(scene, 6.6, 0, -1.6, 1.8); pipe(scene, -6.4, 0, -1.6, 2.6);
  for (let i = 0; i < 4; i++) for (let k = 0; k <= i; k++) block(scene, 'brick', 11 + i * 1.32, 0.65 + k * 1.32, -1.6);
  rbox(0.2, 9, 0.2, pmat('#f2f2f2'), 19, 4.5, -1.6, scene, 0.03); const fl = signPlane('TOWN', 2.4, 1.5, { bg: '#8a3df2', fg: '#ffd21f', font: '900 260px "Arial Black", Arial' }); fl.position.set(17.7, 8.1, -1.55); scene.add(fl);
  set.extras = Array.from({ length: o.extras ?? 6 }, () => set.addFolk(r)); return set;
}
