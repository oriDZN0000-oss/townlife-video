// LAVA TOWN: "In this town, everyone has a volcano on their head. It erupts when you're angry."
import * as K from './townkit.js';
import { HAIR_STYLES, lights } from './lib.js';
const { THREE, V, lerp, ease, seg, clamp, place, talk, idle, SW, rbox, pmat, mat, rng } = K;
const PI = Math.PI, BEAT = 0.6, S = [];

// ---------- the new hero: Blaze ----------
const SKIN = '#f2b27a';
const BLAZE = { roblox: false, hair: 'spiky', hairColor: '#e2451c', skin: SKIN, brow: '#8a2410', eye: '#141414', eyeStyle: "smug", headR: 0.13, freckles: true,
  stripes: ['#ff7a1a', '#2a1720'], shirt: '#ff7a1a', logo: 'script', pants: '#2a2230', shoes: '#ff7a1a', cuffs: false, seed: 21, expr: 'smile' };
const NOHAT = { bowler: null, tophat: null, cap: null };

// ---------- volcano hats ----------
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
const cubeG = new THREE.BoxGeometry(1, 1, 1), puffG = rbox(0.86, 0.86, 0.86, null, 0, 0, 0, null, 0.17).geometry;
const ROCK = ['#7a4a36', '#6b4038', '#84553c', '#5f3f3a', '#8f5f45'];
const TIER = [1.44, 1.18, 0.92, 0.68], TH = 0.205;   // the volcano hat is a stack of Roblox bricks
function volcano(av, i = 0, o = {}) {
  const g = new THREE.Group(), top = av.opts.hair === 'voxel' ? 1.6 : HAIR_STYLES[av.opts.hair]?.top ?? 1.12;
  g.position.set(0, top - 0.17, -0.03); av.head.add(g);
  const add = (geo, m, x, y, z, p = g) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; p.add(q); return q; };
  const rock = new THREE.MeshStandardMaterial({ color: o.color || ROCK[i % ROCK.length], roughness: 0.6 }), rock2 = rock.clone(); rock2.color.offsetHSL(0, 0, 0.045);
  TIER.forEach((w, k) => rbox(w, TH + 0.01, w, k % 2 ? rock2 : rock, 0, TH * (k + 0.5), 0, g, 0.03));
  for (const [x, z, w, d] of [[0, 0.28, 0.68, 0.12], [0, -0.28, 0.68, 0.12], [0.28, 0, 0.12, 0.68], [-0.28, 0, 0.12, 0.68]]) rbox(w, 0.09, d, rock, x, 0.86, z, g, 0.02);
  const lavaM = new THREE.MeshBasicMaterial({ color: '#ff7a1a' });
  rbox(0.46, 0.05, 0.46, lavaM, 0, 0.84, 0, g, 0.01);
  const streaks = [0, 0, 1, -1, 2].flatMap((a, k) => { const h = new THREE.Group(); h.rotation.y = a * PI / 2; g.add(h); const x = [-0.16, 0.2, 0.08, -0.1, 0.05][k], w = [0.2, 0.13, 0.18, 0.18, 0.2][k]; return [3, 2, 1, 0].map((n, j) => { const b = rbox(w, TH + 0.03, 0.17, lavaM, x, TH * (n + 0.5) + 0.03, TIER[n] / 2 - 0.045, h, 0.01); b.castShadow = false; b.userData.j = j + (k % 2) * 0.8; return b; }); });
  const snow = new THREE.Group(); g.add(snow); const sm = mat('#ffffff', { roughness: 0.8 });
  rbox(0.78, 0.26, 0.78, sm, 0, 0.8, 0, snow, 0.05); rbox(1.0, 0.16, 1.0, sm, 0, 0.62, 0, snow, 0.05); K.studs(0.72, 0.72, sm, 0, 0.93, 0, snow, 0.36); for (const [x, z, h] of [[-0.3, 0.5, 0.26], [0.12, 0.5, 0.4], [0.5, 0.2, 0.3], [-0.5, -0.1, 0.36], [0.5, -0.3, 0.22], [0.1, -0.5, 0.34]]) rbox(0.24, h, 0.24, sm, x, 0.62 - h / 2, z, snow, 0.04);
  const flower = new THREE.Group(); g.add(flower); flower.position.set(0, 0.8, 0);
  rbox(0.07, 0.6, 0.07, pmat('#3d9a49'), 0, 0.3, 0, flower, 0.02); const lf = rbox(0.3, 0.07, 0.15, pmat('#4cbc55'), 0.16, 0.25, 0, flower, 0.02); lf.rotation.z = 0.5;
  for (let k = 0; k < 6; k++) rbox(0.24, 0.24, 0.13, pmat('#ffd23f'), Math.cos(k * PI / 3) * 0.25, 0.72 + Math.sin(k * PI / 3) * 0.25, 0.02, flower, 0.04).rotation.z = k * PI / 3; rbox(0.27, 0.27, 0.2, pmat('#ff7a1a'), 0, 0.72, 0.05, flower, 0.05);
  // particles: lava (or water) fountain, smoke, slow drips
  const r = rng(i * 17 + 5), N = 70, mk = (geo, m, n) => { const q = new THREE.InstancedMesh(geo, m, n); q.frustumCulled = false; g.add(q); return q; };
  const bits = mk(cubeG, new THREE.MeshBasicMaterial({ color: '#ffffff' }), N), smoke = mk(puffG, new THREE.MeshStandardMaterial({ color: o.smoke || '#a89f9c', roughness: 1, transparent: true, opacity: 0.75 }), 12), drips = mk(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: '#4ab8ff' }), 5);
  const u = Array.from({ length: N }, () => ({ a: r() * 6.283, v: 0.5 + r(), h: 0.6 + r() * 0.6, o: r(), s: 0.7 + r() * 0.7 }));
  const LAVA = ['#ff5a14', '#ff8a1a', '#ffc21a', '#ff3b0a'].map(c => new THREE.Color(c)), WATER = ['#3aa8ff', '#6ec8ff', '#a8e2ff', '#2f8df0'].map(c => new THREE.Color(c));
  const put = (im, k, x, y, z, sx, sy = sx) => { P3.set(x, y, z); S3.set(sx, sy, sx); M4.compose(P3, Q, S3); im.setMatrixAt(k, M4); };
  let kind = null; const cold = new THREE.Color('#5a3a34'), hot = new THREE.Color('#ff7a1a'), white = new THREE.Color('#ffe04a'), blue = new THREE.Color('#4ab8ff');
  // heat 0..1, te = seconds since the eruption started (<0: none), dur = how long it spouts, pw = power
  av.vol = { g, set({ t = 0, heat = 0.3, te = -1, dur = 9, pw = 1, water = false, snow: sn = 0, flower: fl = 0, drip = false, smoke: sk = true } = {}) {
    const on = te >= 0, h = on ? 1 : heat;
    if (water) lavaM.color.copy(blue); else { lavaM.color.copy(cold).lerp(hot, clamp(h * 1.6)); if (h > 0.6) lavaM.color.lerp(white, (h - 0.6) * (0.9 + 0.5 * Math.sin(t * 18))); }
    streaks.forEach(s => { s.visible = s.userData.j < h * 5 - 0.6; });
    snow.visible = sn > 0.02; snow.scale.set(0.9 + 0.1 * sn, Math.max(sn, 0.02), 0.9 + 0.1 * sn); snow.position.y = (1 - sn) * 0.62;
    flower.visible = fl > 0.02; flower.scale.setScalar(Math.max(fl, 0.02)); flower.rotation.z = 0.08 * Math.sin(t * 2);
    g.scale.set(1 + (h > 0.6 ? 0.05 * Math.sin(t * 40) : 0), 1 + (h > 0.6 ? 0.07 * Math.sin(t * 33) : 0), 1);
    if (kind !== water) { kind = water; u.forEach((q, k) => bits.setColorAt(k, (water ? WATER : LAVA)[k % 4])); bits.instanceColor.needsUpdate = true; }
    bits.visible = on; const life = 1.15;
    if (on) { u.forEach((q, k) => { const tau = ((te / life + q.o) % 1) * life, b = te - tau; if (b < 0 || b > dur) return put(bits, k, 0, 0.6, 0, 0.0001);
      const vy = 6.2 * q.h * Math.sqrt(pw), w = 1.15 * q.v * Math.sqrt(pw); put(bits, k, Math.cos(q.a) * (0.12 + w * tau), 0.85 + vy * tau - 6.2 * tau * tau, Math.sin(q.a) * (0.12 + w * tau), 0.21 * q.s * Math.pow(pw, 0.3) * (1 - 0.5 * tau / life)); }); bits.instanceMatrix.needsUpdate = true; }
    smoke.visible = sk && h > 0.15 && !water; if (smoke.visible) { const R = 0.35 + h * 0.75; for (let k = 0; k < 12; k++) { const f = (t * (0.35 + h * 0.4) + k / 12) % 1; put(smoke, k, Math.sin(k * 2.4) * 0.16 * (1 + f * 2), 0.95 + f * (0.8 + h * 1.2), Math.cos(k * 1.7) * 0.16 * (1 + f * 2), R * Math.sin(PI * Math.min(1, f * 1.15 + 0.05)) * 0.75 + 0.001); } smoke.instanceMatrix.needsUpdate = true; }
    drips.visible = drip; if (drip) { for (let k = 0; k < 5; k++) { const f = (t * 0.55 + k * 0.2) % 1, a = [0.75, -0.7, 0.95, -0.95, 0.6][k]; const s = Math.min(1, f / 0.45), rr = lerp(0.34, 0.8, s), y = f < 0.45 ? lerp(0.84, 0.0, s) : -4.2 * ((f - 0.45) / 0.55) ** 2; put(drips, k, Math.sin(a) * rr, y, Math.cos(a) * rr, 0.17, 0.23); } drips.instanceMatrix.needsUpdate = true; }
  } };
  return av;
}
// red with anger (cached, so the face is only redrawn when the step changes)
const CA = new THREE.Color(), CB = new THREE.Color('#ff3d22');
function redden(av, k) { const q = Math.round(clamp(k) * 8) / 8; if (av._red === q) return; av._red = q; av.setSkin('#' + CA.set(av.opts.skin).lerp(CB, q * 0.8).getHexString()); }
// the whistle on its cord
function whistleMesh() { const g = new THREE.Group(), gold = pmat('#ffcc2b', { roughness: 0.25 }); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.17, 18), gold); c.rotation.x = PI / 2; g.add(c); rbox(0.36, 0.13, 0.17, gold, 0.23, 0.1, 0, g, 0.02); rbox(0.09, 0.07, 0.19, pmat('#3a2410'), 0.12, 0.15, 0, g, 0.01); const rg = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 14), gold); rg.position.set(-0.18, 0.12, 0); g.add(rg); return g; }
function wearWhistle(av) {
  const g = new THREE.Group(); av.group.add(g); const red = pmat('#d81f3a');
  for (const s of [-1, 1]) { const c = rbox(0.055, 0.5, 0.04, red, s * 0.17, 2.74, 0.36, g, 0.01); c.rotation.z = -s * 0.7; }
  const w = whistleMesh(); w.position.set(-0.03, 2.5, 0.45); w.scale.setScalar(1.05); g.add(w); av.whistle = g;
  const lg = av.opts.logo && av.group.children.find(m => m.geometry?.type === 'PlaneGeometry'); if (lg) { lg.position.y = 2.0; lg.scale.setScalar(0.86); }
  return av;
}

// ---------- set helpers ----------
let vi = 0;
function hero(set, ex = {}) { const a = set.add({ ...BLAZE, ...ex }); volcano(a, 3, { color: '#7d8494' }); wearWhistle(a); a.hero = true; return a; }
const person = (set, role, seed, ex = {}) => volcano(set.cast(role, seed, { ...NOHAT, ...ex }), vi++);
const folk = (set, seed, n) => ['kid_girl', 'neighbor', 'kid_boy', 'mom', 'nerd', 'dad', 'teen_girl', 'gamer', 'kid_girl', 'skater', 'kid_boy', 'mom'].slice(0, n).map((r, i) => person(set, r, seed + i * 7, { shirt: ['#3a86ff', '#f15bb5', '#ffd23f', '#06b88a', '#ff5a5f', '#8f5bff', '#ffffff', '#2ec4d6', '#ff9f45', '#7bc950'][i % 10], skin: ['#f6d5bf', '#8d5524', '#f6c62a', '#c68e5a', '#eac0a0', '#6b4226', '#f6c62a', '#d9a47e', '#a86b3c', '#f6d5bf'][(i * 3 + 1) % 10], hairColor: ['#3b2a20', '#161210', '#d9b25f', '#5b3319', '#161210'][i % 5], jacket: null }));
const UP = [140, 75, 130, 130, 125, 125, 95, 0, 110, 130, 75, 105, 130, 145, 0, 215, 155, 250, 175, 220, 75, 150, 0, 125, 0, 125, 100];
const COLD = { heat: 0, snow: 1, smoke: false };
function shot(set, fn, o = {}) {
  const up = UP[S.length] || 0;
  S.push(K.shot(set, (t, d, p) => { set.avatars.forEach((a, i) => { redden(a, 0); a.vol?.set({ t: t + i * 0.37, heat: 0.3, ...(a.hero ? COLD : {}) }); if (a.whistle) a.whistle.visible = true; }); set.pre?.(t, d, p); fn(t, d, p); set.cam.setViewOffset(540, 960, 0, up, 540, 960);
    if (set === SQ && big.visible) { const c = set.cam, k = big.scale.x / 6.2; c.updateMatrixWorld(); const dir = V(0, 0.77, 0.5).unproject(c).sub(c.position).normalize(), w = 1.55 * Math.tan(c.fov * PI / 360) * 0.5625 * 6 * k; big.position.copy(c.position).addScaledVector(dir, 6); big.scale.set(w, w / 3.2, 1); } }, o));
}
// angry fist pump on every HUSS
function rage(av, t, ph = 0) { const h = K.hussHit(t - ph); for (const q of [0, 1]) { av.arms[q].rotation.x = -2.2 - 0.6 * h.hit; av.arms[q].rotation.z = (q ? -1 : 1) * 0.12; } av.group.position.y += 0.26 * h.hit; av.head.rotation.x += 0.16 * h.hit; av.setExpr(h.on ? 'rage' : 'angry'); }
const shakeAt = (t, k) => k * K.hussHit(t).hit; 

// lava river: glowing plane that can turn into stone
const lavaTex = K.canvasTex(512, 512, (c, w) => {
  c.fillStyle = '#ff7a14'; c.fillRect(0, 0, w, w); const r = rng(31);
  for (let i = 0; i < 60; i++) { c.fillStyle = ['#ff9a1f', '#ffbe2e', '#ff5a0c'][i % 3]; const x = r() * w, y = r() * w, s = 20 + r() * 50; for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { c.beginPath(); c.ellipse(x + ox, y + oy, s, s * 0.45, 0, 0, 7); c.fill(); } }
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * w, s = 14 + r() * 30, k = 5 + Math.floor(r() * 3), a0 = r() * 6; for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { c.beginPath(); for (let j = 0; j < k; j++) { const a = a0 + j / k * 6.283; c.lineTo(x + ox + Math.cos(a) * s, y + oy + Math.sin(a) * s * 0.6); } c.closePath(); c.fillStyle = '#7a2412'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#ffd23f'; c.stroke(); } }
});
const stoneTex = K.canvasTex(512, 512, (c, w) => { c.fillStyle = '#5b6070'; c.fillRect(0, 0, w, w); const r = rng(8); for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * w, s = 24 + r() * 36, a0 = r() * 6; c.beginPath(); for (let j = 0; j < 6; j++) c.lineTo(x + Math.cos(a0 + j * 1.05) * s, y + Math.sin(a0 + j * 1.05) * s * 0.75); c.closePath(); c.fillStyle = ['#6a7082', '#4e5362', '#747b8f'][i % 3]; c.fill(); c.lineWidth = 3; c.strokeStyle = '#3c4050'; c.stroke(); } });
function river(scene, w, l, x, y, z, along) { // along: 'x' or 'z' = flow direction
  const mk = (tex, M, op = {}) => { const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 6, l / 6); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new M({ map: t, ...op })); m.rotation.set(-PI / 2, 0, along === 'x' ? PI / 2 : 0); m.position.set(x, y, z); scene.add(m); return m; };
  const lava = mk(lavaTex, THREE.MeshBasicMaterial), stone = mk(stoneTex, THREE.MeshStandardMaterial, { roughness: 0.8, transparent: true }); stone.position.y += 0.02;
  return { set(t, cool = 0) { lava.material.map.offset.y = t * 0.07; stone.visible = cool > 0.01; stone.material.opacity = cool; } };
}
// the giant volcano behind the town
function bigVolcano(scene, x, z, h) {
  const g = new THREE.Group(); g.position.set(x, -1, z); scene.add(g); const m = new THREE.MeshStandardMaterial({ color: '#8a5a50', roughness: 0.95, flatShading: true, fog: false });
  const N = 10, W = k => h * lerp(1.75, 0.36, k / (N - 1)), m2 = m.clone(); m2.color.set('#95645a'); for (let k = 0; k < N; k++) { const c = new THREE.Mesh(cubeG, k % 2 ? m2 : m); c.scale.set(W(k), h / N, W(k)); c.position.y = h * (k + 0.5) / N; g.add(c); }
  const lm = new THREE.MeshBasicMaterial({ color: '#ff7a1a', fog: false }), d = new THREE.Mesh(cubeG, lm); d.scale.set(h * 0.3, h * 0.03, h * 0.3); d.position.y = h; g.add(d);
  [[-0.09, 5], [0.05, 8], [0.13, 3]].forEach(([x, n], i) => { for (let k = N - 1; k >= N - n; k--) { const q = new THREE.Mesh(cubeG, lm); q.scale.set(h * (0.055 + (i % 2) * 0.03), h / N * 1.05, h * 0.09); q.position.set(h * x, h * (k + 0.55) / N, W(k) / 2 - h * 0.03); g.add(q); } });
  const sm = new THREE.MeshStandardMaterial({ color: '#f3e4df', roughness: 1 }), puffs = Array.from({ length: 6 }, (_, i) => { const q = new THREE.Mesh(puffG, sm); g.add(q); return q; });
  return t => puffs.forEach((q, i) => { const f = (t * 0.05 + i / 6) % 1; q.position.set(f * h * 0.45 + Math.sin(i * 3) * h * 0.05, h * (1.03 + f * 0.45), 0); q.scale.setScalar(h * (0.16 + f * 0.3) * Math.min(1, (1 - f) * 4)); });
}

// ---------- set 1: Lava Square ----------
const sqScene = new THREE.Scene(), SQ = K.makeSet(sqScene, K.cam(46));
sqScene.background = K.skyTex('#4ba6ff', '#ffe3c8'); sqScene.fog = new THREE.Fog('#ffe3c8', 70, 230);
{ const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), K.studMat('#c08a6c')); g.rotation.x = -PI / 2; g.receiveShadow = true; sqScene.add(g);
  K.box(40, 0.1, 20, mat('#ead2b4', { roughness: 0.85 }), 0, 0.02, 5.2, sqScene); { const f = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), K.studMat('#ead2b4', 40, 1)); f.material.map.repeat.set(40, 20); f.rotation.x = -PI / 2; f.position.set(0, 0.073, 5.2); f.receiveShadow = true; sqScene.add(f); }
  for (const z of [-4.9, -11.1]) for (let i = -10; i <= 10; i++) K.brick(1.74, 0.5, 0.6, pmat(i % 2 ? '#6d5a5e' : '#84707a'), i * 1.8, 0.22, z, sqScene, 0.58);
  lights(sqScene, { mood: 'day', target: V(0, 0, -2), sx: 14, sy: 26, sz: 22, shadowSize: 26 });
  ['#ffc2d4', '#ffe08a', '#a7e3d0', '#c9b6ff', '#ffb48a', '#a9d8ff'].forEach((c, i) => { const x = (i - 2.5) * 8.4, h = 6 + (i * 37 % 3); rbox(6.6, h, 6, mat(c, { roughness: 0.8 }), x, h / 2, -19, sqScene, 0.12); [7.6, 6.0, 4.4, 2.9].forEach((q, k) => rbox(q, 0.92, q, mat(new THREE.Color(ROCK[i % 5]).offsetHSL(0, 0, k % 2 * 0.04).getStyle(), { roughness: 0.7 }), x, h + 0.45 + k * 0.9, -19, sqScene, 0.06)); const lv = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 2.1), new THREE.MeshBasicMaterial({ color: '#ff8a1a' })); lv.position.set(x, h + 3.65, -19); sqScene.add(lv);
    for (const wx of [-1.7, 1.7]) rbox(1.4, 1.5, 0.15, mat('#fff6d8'), x + wx, h - 2, -15.95, sqScene, 0.04); rbox(1.6, 2.8, 0.15, mat('#8b5a3c'), x, 1.4, -15.95, sqScene, 0.04); });
  for (const x of [-5.3, 5.3]) rbox(0.6, 9.4, 0.6, pmat('#5f3f3a'), x, 4.7, -12.2, sqScene, 0.08); const sg = K.signPlane('LAVA TOWN', 10.4, 1.9, { bg: '#ff6a1a', fg: '#fff6d8', font: '900 128px "Arial Black", Arial' }); sg.position.set(0, 9.2, -11.85); sqScene.add(sg); rbox(11, 2.3, 0.3, pmat('#5f3f3a'), 0, 9.2, -12.1, sqScene, 0.08); }
const sqRiver = river(sqScene, 5.8, 60, 0, 0.12, -8, 'x'), sqBig = bigVolcano(sqScene, 0, -75, 40);
// rain made of the hero's water, and steam over the river
const rainM = new THREE.InstancedMesh(cubeG, new THREE.MeshBasicMaterial({ color: '#8fd4ff', transparent: true, opacity: 0.7 }), 320); rainM.frustumCulled = false; SQ.prop(rainM);
const rr = rng(77), RD = Array.from({ length: 320 }, () => [(rr() - 0.5) * 20, rr() * 18, -10 + rr() * 19, 13 + rr() * 6]);
const rainAt = (t, k = 1) => { rainM.visible = k > 0; RD.forEach(([x, y, z, s], i) => { P3.set(x, i / 320 < k ? 18 - ((y + t * s) % 18) : -5, z); S3.set(0.045, 0.6, 0.045); M4.compose(P3, Q, S3); rainM.setMatrixAt(i, M4); }); rainM.instanceMatrix.needsUpdate = true; };
const steam = new THREE.InstancedMesh(puffG, new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, roughness: 1 }), 30); steam.frustumCulled = false; SQ.prop(steam);
const steamAt = (t, k) => { steam.visible = k > 0.01; for (let i = 0; i < 30; i++) { const f = (t * 0.5 + i * 0.37) % 1; P3.set((i % 10 - 4.5) * 1.5, 0.3 + f * 4, -6 - (i % 3) * 1.8); S3.setScalar(Math.max(0.001, 1.5 * Math.sin(PI * f) * k)); M4.compose(P3, Q, S3); steam.setMatrixAt(i, M4); } steam.instanceMatrix.needsUpdate = true; };
const column = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.24, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#5cc0ff', transparent: true, opacity: 0.85, side: THREE.DoubleSide })); SQ.prop(column);
SQ.cool = 0; SQ.pre = t => { sqRiver.set(t, 0); sqBig(t); };
const bz = hero(SQ), rex = person(SQ, 'bully', 3449, { hair: 'messy', hairColor: '#d9b25f', shirt: '#6a3fd0', skin: '#eac0a0' }), chef = person(SQ, 'chef', 812, { mustache: '#3b2a20' }), gp = person(SQ, 'grandpa', 5120, { glasses: '#333', shirt: '#3a5a40', hair: 'short', skin: SKIN, hairColor: '#ffffff', mustache: '#ffffff' }), ghost = person(SQ, 'grandpa', 5120, { glasses: '#333', shirt: '#3a5a40', hair: 'short', skin: SKIN, hairColor: '#ffffff', mustache: '#ffffff' }), crowd = folk(SQ, 4100, 10);
wearWhistle(gp); ghost.group.traverse(m => { if (m.material && !m.isInstancedMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.93; m.castShadow = false; } });
const halo = K.glowSprite('rgba(255,225,130,0.95)', 9); SQ.prop(halo);
const flyW = whistleMesh(); SQ.prop(flyW); const glint = K.emoji('✨', 1.2); SQ.prop(glint);
const SPOT = crowd.map((_, i) => i < 5 ? [(i - 2) * 1.9 + (i === 2 ? 0.7 : 0), -1.6 - (i % 2) * 0.5] : [(i - 7) * 1.9 + 0.95, -3.7]);
const stand = (t, expr, fn) => crowd.forEach((f, i) => { const [x, z] = SPOT[i]; place(f, x, 0.07, z, K.face([x, z], [0, 9])); f.setExpr(expr); idle(f, t, i); fn?.(f, i); });
const big = K.chantText(SQ, 6.2);
const huss = t => { const h = K.hussHit(t), w = 6.2 * (1 + 0.35 * h.hit); big.visible = h.i >= 0 && h.u < 0.34; big.set('HUSS!', '#ff4a1c'); big.scale.set(w, w / 3.2, 1); };
const bball = K.basketball(SQ);

// ---------- set 2: the lava street ----------
const ST = K.street({ seed: 63, extras: 0 }); const stRiver = river(ST.scene, 7.7, 250, 0, 0.1, -30, 'z'), stBig = bigVolcano(ST.scene, 0, -130, 60); ST.pre = t => { stRiver.set(t); stBig(t); };
ST.scene.traverse(m => { if (m.isMesh && m.geometry.type === 'PlaneGeometry' && m.geometry.parameters.width === 400) m.material = K.studMat('#c08a6c'); }); // warm ash ground, not grass
const bs = hero(ST), mail = person(ST, 'mailman', 3952), rexS = person(ST, 'bully', 3449, { hair: 'messy', hairColor: '#d9b25f', shirt: '#6a3fd0', skin: '#eac0a0' }), walk = folk(ST, 900, 4);
const brick = new THREE.Group(); rbox(0.6, 0.28, 0.36, pmat('#e53935'), 0, 0.14, 0, brick, 0.03); for (const x of [-0.15, 0.15]) for (const z of [-0.08, 0.08]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.1, 10), pmat('#e53935')); c.position.set(x, 0.33, z); brick.add(c); } ST.prop(brick);
const wheel = () => { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 8, 26), pmat('#222222')); g.add(t); for (let i = 0; i < 4; i++) { const s = rbox(0.04, 1.2, 0.04, pmat('#dddddd'), 0, 0, 0, g, 0.01); s.rotation.z = i * PI / 4; } return g; };
const bike = new THREE.Group(); { const tube = (x0, y0, x1, y1, c = '#17a8e0') => { const L = Math.hypot(x1 - x0, y1 - y0), b = rbox(0.11, L, 0.11, pmat(c), (x0 + x1) / 2, (y0 + y1) / 2, 0, bike, 0.03); b.rotation.z = -Math.atan2(x1 - x0, y1 - y0); }; tube(-0.9, 0.62, -0.3, 1.35); tube(-0.9, 0.62, 0.05, 0.6); tube(0.05, 0.6, -0.35, 1.5); tube(-0.3, 1.3, 0.7, 1.3); tube(0.05, 0.6, 0.7, 1.3); tube(0.62, 1.6, 0.95, 0.5, '#cccccc'); rbox(0.5, 0.12, 0.26, pmat('#222'), -0.38, 1.55, 0, bike, 0.04); rbox(0.12, 0.1, 0.9, pmat('#222'), 0.62, 1.68, 0, bike, 0.03); const w = wheel(); w.position.set(-0.9, 0.62, 0); bike.add(w); } ST.prop(bike);
const loose = wheel(); ST.prop(loose);

// ---------- set 3: classroom ----------
const CL = K.interior({ kind: 'class', extras: 0, seed: 12 }); CL.board('HOMEWORK'); const teach = person(CL, 'teacher', 6134, { hair: 'bun', glasses: '#222', shirt: '#7b61ff', jacket: null }), bc = hero(CL);
CL.scene.children.forEach(m => { if (m.isMesh && m.position.z > 0 && m.position.z < 12 && (Math.abs(m.position.y - 1.9) < 0.01 || Math.abs(m.position.y - 1.05) < 0.01)) m.visible = false; });
const paper = K.signPlane('2+2=FISH', 1.25, 1.5, { bg: '#ffffff', fg: '#e53935', font: '900 190px "Arial Black", Arial' }); CL.prop(paper);

// ---------- set 4: home ----------
const HM = K.interior({ kind: 'home', extras: 0, seed: 4 }); const bh = hero(HM), sis = person(HM, 'little_sis', 2784, { hair: 'ponytail', hairColor: '#e2451c', shirt: '#f15bb5', skin: SKIN, freckles: true }), mom = person(HM, 'mom', 5372, { hair: 'long', hairColor: '#b8401f', shirt: '#3fa37a', skin: SKIN, jacket: null });
const plates = [-1.45, -0.5, 0.5, 1.45].map((x, i) => { const g = new THREE.Group(); const m = pmat(i === 3 ? '#ffcc2b' : '#ffffff'); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.08, 24), m); g.add(c); const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 24), pmat(i === 3 ? '#ffe28a' : '#dfe9f5')); c2.position.y = 0.05; g.add(c2); g.position.set(x, 2.38, 1.6); HM.scene.add(g); HM.props.push(g); return g; });
const cake = new THREE.Group(); { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.05, 0.08, 30), pmat('#ffffff')); cake.add(c); rbox(0.5, 0.45, 0.4, pmat('#ff8fb8'), -0.35, 0.26, 0.1, cake, 0.08); for (let i = 0; i < 12; i++) rbox(0.1, 0.08, 0.1, pmat(i % 2 ? '#fff4e8' : '#c97a4a'), Math.cos(i * 2.4) * (0.3 + i * 0.045), 0.08, Math.sin(i * 2.4) * (0.3 + i * 0.045), cake, 0.02); const cd = rbox(0.07, 0.4, 0.07, pmat('#3a86ff'), -0.35, 0.66, 0.1, cake, 0.02); cd.rotation.z = 0.35; cake.position.set(0, 2.38, 1.3); } HM.prop(cake);
const cream = [[-0.2, 0.36], [0.22, 0.4], [0.02, 0.24], [0.3, 0.28]].map(([x, y]) => { const s = new THREE.Mesh(puffG, pmat('#ffd9e8')); s.scale.set(0.24, 0.17, 0.12); s.position.set(x, y, 0.56); sis.head.add(s); return s; });
const chairM = new THREE.Group(); [[1.4, 0.16, 1.3, 0, 1.35, 0], [0.16, 2.6, 0.16, -0.6, 2.2, -0.6], [0.16, 2.6, 0.16, 0.6, 2.2, -0.6], [1.3, 0.5, 0.14, 0, 3.2, -0.6], [1.2, 0.3, 0.12, 0, 2.5, -0.6]].forEach(q => rbox(q[0], q[1], q[2], pmat('#8b5a3c'), q[3], q[4], q[5], chairM, 0.05)); HM.prop(chairM);
const q4 = K.sprite('?', '#FFC21A', 5); HM.prop(q4);

// ---------- set 5: bedroom at night ----------
const BD = K.interior({ kind: 'bed', extras: 0, seed: 9, wall: '#8fa2e8', side: '#7f92da', floor: '#9a7a6a' }); const bb = hero(BD); bb.whistle.visible = true;
rbox(4.4, 1.0, 5.4, pmat('#6b4636'), 0, 0.5, -1.2, BD.scene, 0.1); rbox(4.2, 0.5, 5.2, pmat('#f4f1ff'), 0, 1.2, -1.2, BD.scene, 0.15); rbox(4.6, 3.0, 0.35, pmat('#6b4636'), 0, 1.8, -3.75, BD.scene, 0.1); rbox(4.45, 0.35, 3.0, pmat('#ff7a1a'), 0, 1.5, 0.05, BD.scene, 0.14); rbox(2.6, 1.3, 0.5, pmat('#ffffff'), 0, 2.2, -3.2, BD.scene, 0.2);
const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 0.8, 18), pmat('#9fb4c8')); bucket.position.set(1.6, 2.05, 0.5); BD.scene.add(bucket); const bw = new THREE.Mesh(new THREE.CircleGeometry(0.5, 18), new THREE.MeshBasicMaterial({ color: '#4ab8ff' })); bw.rotation.x = -PI / 2; bw.position.set(1.6, 2.46, 0.5); BD.scene.add(bw);
{ const pic = K.canvasTex(256, 256, (c, w) => { c.fillStyle = '#ffe3a8'; c.fillRect(0, 0, w, w); const f = (x, y, s, sk, h) => { c.fillStyle = h; c.fillRect(x - s * 0.56, y - s * 0.68, s * 1.12, s * 0.5); c.fillStyle = sk; c.fillRect(x - s / 2, y - s / 2, s, s); c.fillStyle = '#141414'; c.fillRect(x - s * 0.25, y - s * 0.12, s * 0.12, s * 0.16); c.fillRect(x + s * 0.13, y - s * 0.12, s * 0.12, s * 0.16); c.fillRect(x - s * 0.18, y + s * 0.2, s * 0.36, s * 0.07); }; f(95, 110, 92, '#eac0a0', '#d8d8d8'); f(180, 160, 66, SKIN, '#e2451c'); }); const pf = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: pic })); pf.position.set(3.4, 5.0, -3.9); BD.scene.add(pf); rbox(1.75, 1.75, 0.1, pmat('#8b5a3c'), 3.4, 5.0, -3.98, BD.scene, 0.04); }
const zz = [0, 1, 2].map(() => BD.prop(K.sprite('z', '#ffffff', 2.4)));

// ================= SHOTS =================
// 1 hook
shot(SQ, (t, d, p) => {
  stand(t, 'smile', (f, i) => { if (i === 1 || i === 3 || i === 8) { const te = t - d * 0.68 - (i % 3) * 0.12; f.vol.set({ t, heat: 0.3 + 0.7 * seg(p, 0.5, 0.68), te, pw: 1.1 }); if (p > 0.5) f.setExpr('rage'); redden(f, seg(p, 0.45, 0.68)); if (te > 0) K.hands(f, -0.6); } });
  place(bz, 0, 0.07, 2.4, 0); talk(bz, t, p > 0.72 ? 'deadpan' : 'smile', p < 0.95); K.hands(bz, -0.35);
  K.lens(SQ, 50); K.orbit(SQ.cam, V(0, 4.0, 0), lerp(13.4, 11.6, p), -5, 0.5);
}, { dom: (t, d) => ({ shake: 5 * seg(t / d, 0.68, 0.7) * (1 - seg(t / d, 0.8, 1)) }) });
// 2 mailman
shot(ST, (t, d, p) => {
  const h = p > 0.5, z = h ? -7 : lerp(-9.2, -7, p / 0.5); place(mail, 5.3, SW, z, h ? -0.25 : 0); brick.visible = true; brick.position.set(5.55, SW, -6.2); brick.rotation.y = 0.4;
  if (!h) { mail.walk(t * 9, 0.6); mail.setExpr('smile'); } else { mail.group.position.y += 0.5 * Math.abs(Math.sin(t * 9)); mail.legs[0].rotation.x = -1.3; K.hands(mail, -1.1); mail.setExpr('rage'); }
  redden(mail, seg(p, 0.48, 0.6)); mail.vol.set({ t, heat: 0.3 + 0.7 * seg(p, 0.48, 0.6), te: t - d * 0.62, pw: 1.3 });
  K.lens(ST, 48); K.orbit(ST.cam, V(5.0, 3.7, -7), 10.4, -20, 0.5);
}, { dom: (t, d) => ({ shake: 6 * seg(t / d, 0.62, 0.64) * (1 - seg(t / d, 0.8, 1)) }) });
// 3 teacher
shot(CL, (t, d, p) => {
  place(teach, -0.85, 0, -1.8, 0.1); const b = p > 0.52; teach.setExpr(b ? 'rage' : p > 0.25 ? 'confused' : 'smile'); K.hands(teach, -1.35); teach.head.rotation.x = b ? -0.1 : 0.2; redden(teach, seg(p, 0.4, 0.62));
  teach.vol.set({ t, heat: 0.3 + 0.7 * seg(p, 0.35, 0.6), te: t - d * 0.62, pw: 1.3 }); paper.visible = true; paper.position.set(-0.8, 2.25, -0.25); paper.rotation.set(-0.12, 0, 0.04 * Math.sin(t * (b ? 40 : 3)));
  place(bc, 1.45, 0, -1.4, -0.25); bc.setExpr(b ? 'shock' : 'smile'); if (b) bc.group.rotation.z = -0.12;
  K.lens(CL, 48); K.orbit(CL.cam, V(0.25, 3.9, -1.8), 10.2, 3, 0.2);
}, { dom: (t, d) => ({ shake: 6 * seg(t / d, 0.62, 0.64) * (1 - seg(t / d, 0.85, 1)) }) });
// 4 chef about to blow
shot(SQ, (t, d, p) => {
  stand(t, p > 0.45 ? 'surprised' : 'smile', (f, i) => { f.group.rotation.y = K.face(SPOT[i], [0, 1.4]); });
  place(chef, 0, 0.07, 1.4, 0); chef.setExpr(p > 0.35 ? 'rage' : 'angry'); redden(chef, seg(p, 0, 0.8)); chef.group.rotation.z = 0.03 * Math.sin(t * 45) * p; chef.arms[0].rotation.x = chef.arms[1].rotation.x = -0.5; chef.arms[0].rotation.z = -0.5; chef.arms[1].rotation.z = 0.5;
  chef.vol.set({ t, heat: lerp(0.4, 1, p) });
  K.lens(SQ, 48); K.orbit(SQ.cam, V(0, 3.8, 1), lerp(11.5, 8.2, p), 8, 0.3);
}, { dom: (t, d) => ({ shake: 4 * t / d }) });
// 5 HUSS
shot(SQ, (t, d, p) => {
  stand(t, 'angry', (f, i) => rage(f, t, (i % 3) * 0.02)); place(chef, 0, 0.07, 1.6, 0); { const h = K.hussDribble(chef, bball, t); chef.setExpr(h.on ? 'rage' : 'angry'); } redden(chef, 1); const te = t - d * 0.86; chef.vol.set({ t, heat: 1, te, pw: 1.9 });
  huss(t); K.lens(SQ, 54); K.orbit(SQ.cam, V(0, 4.3, -0.5), 13, -4, -0.9);
}, { dom: t => ({ shake: 9 * K.hussHit(t).hit }) });
// 6 let it out
shot(SQ, (t, d, p) => {
  stand(t, 'happy', f => f.clap(t)); place(chef, 0, 0.07, 1.6, 0); chef.setExpr('happy'); chef.arms[0].rotation.z = -1.4; chef.arms[1].rotation.z = 1.4; chef.head.rotation.x = -0.15; chef.vol.set({ t, heat: 0.6 * (1 - p) });
  K.lens(SQ, 48); K.orbit(SQ.cam, V(0, 3.8, 1), 10, 6, 0.4);
});
// 7 I'm Blaze
shot(ST, (t, d, p) => {
  const c = p > 0.72; place(bs, 5.3, SW, -7, -0.2); talk(bs, t, c ? 'deadpan' : 'smile', p < 0.94); if (!c) K.thumbs(bs, 1, t); else K.shrug(bs);
  K.lens(ST, 44); K.orbit(ST.cam, V(5.2, 3.75, -7), lerp(8.6, 7.4, p), -16, 0.2);
});
// 8 snow on top
shot(ST, (t, d, p) => {
  place(bs, 5.3, SW, -7, -0.2); bs.setExpr(p > 0.55 ? 'deadpan' : 'smile'); bs.head.rotation.x = -0.06; bs.arms[1].rotation.x = -2.9; bs.arms[1].rotation.z = 0.35; bs.group.rotation.z = 0.02 * Math.sin(t * 30);
  K.lens(ST, 40); K.orbit(ST.cam, V(5.25, 4.35, -7), lerp(6.8, 6.0, p), -14, 0.5);
}, { dom: () => ({ tint: 'rgba(150,200,255,.10)' }) });
// 9 bike
shot(ST, (t, d, p) => {
  bike.visible = loose.visible = true; bike.position.set(5.7, SW, -5.5); bike.rotation.set(0, 0.15, -0.22); loose.position.set(4.35, SW + 0.12, -4.9); loose.rotation.set(-PI / 2 + 0.1, 0, t * 0.6);
  place(bs, 4.75, SW, -7.2, -0.1); const f = p > 0.6; bs.setExpr(f ? (Math.floor(t * 7) % 2 && p < 0.9 ? 'talk' : 'smile') : 'sad'); bs.head.rotation.x = f ? 0 : 0.25; if (f) K.thumbs(bs, 1, t);
  place(rexS, 6.75, SW, -7.6, -0.4); rexS.setExpr('happy'); rexS.group.position.y += 0.08 * Math.abs(Math.sin(t * 11)); rexS.arms[0].rotation.z = -0.4;
  K.lens(ST, 48); K.orbit(ST.cam, V(5.5, 3.2, -6.8), 10.4, -14, 0.9);
});
// 10 cake
shot(HM, (t, d, p) => {
  cake.visible = true; cream.forEach(c => { c.visible = true; }); const f = p > 0.72;
  place(sis, 1.05, 0.45, -0.7, -0.05); sis.setExpr(Math.floor(t * 6) % 2 ? 'happy' : 'smile'); sis.arms[0].rotation.x = -1.2 - 0.3 * Math.sin(t * 9);
  place(bh, -1.05, 0, -0.7, 0.05); bh.setExpr(f ? (Math.floor(t * 7) % 2 && p < 0.92 ? 'talk' : 'smile') : 'shock'); if (f) K.thumbs(bh, 0, t); else { bh.head.rotation.x = 0.2; }
  K.lens(HM, 46); K.orbit(HM.cam, V(0, 3.75, 0), 9.4, 0, 1.3);
});
// 11 night drip
shot(BD, (t, d, p) => {
  place(bb, 0, 1.75, -1.9, 0); bb.sit(0.45); bb.legs[0].visible = bb.legs[1].visible = false; bb.setExpr('sleep'); bb.head.rotation.z = 0.09 + 0.03 * Math.sin(t * 1.6); bb.head.rotation.x = 0.06; bb.vol.set({ t, ...COLD, drip: true });
  zz.forEach((z, i) => { const f = (t * 0.4 + i / 3) % 1; z.visible = true; z.position.set(-1.1 - f * 0.9, 5.4 + f * 1.5, -1.4); z.material.opacity = 1 - f; const s = 1.6 + f * 1.4; z.scale.set(s, s / 4, 1); });
  K.lens(BD, 46); K.orbit(BD.cam, V(0.35, 4.5, -1.6), lerp(10.4, 8.8, p), 6, 0.7);
}, { dom: () => ({ tint: 'rgba(14,18,84,.40)' }) });
// 12 table for four
shot(HM, (t, d, p) => {
  cream.forEach(c => { c.visible = false; }); plates.forEach((g, i) => { const k = K.pop(p, 0.05 + i * 0.1, 0, 1, 0.1); g.visible = k > 0.02; g.scale.setScalar(Math.max(0.02, k)); });
  place(mom, -1.75, 0, -0.95, 0.15); mom.setExpr(p > 0.6 ? 'sad' : 'smile'); mom.head.rotation.y = p > 0.6 ? 0.5 : 0; place(sis, -0.55, 0.3, -0.35, 0); sis.setExpr(p > 0.6 ? 'sad' : 'smile'); sis.head.rotation.y = p > 0.6 ? 0.6 : 0; place(bh, 0.5, 0, -0.95, 0.05); bh.setExpr(p > 0.55 ? 'sad' : 'smile'); bh.head.rotation.y = 0.55 * seg(p, 0.5, 0.62); K.hands(bh, -0.9);
  chairM.visible = true; chairM.position.set(1.85, 0, -0.5); q4.visible = p > 0.62; q4.position.set(1.85, 5.2, -0.4); q4.scale.set(9, 2.25, 1);
  K.lens(HM, 52); K.orbit(HM.cam, V(0.05, 3.5, 0), lerp(10.8, 9.8, p), 0, 2.2);
});
// 13 whistle pulled off
const duo = (yB = 0.55, yR = -0.55) => { place(bz, -1.05, 0.07, 1.2, yB); place(rex, 1.25, 0.07, 1.2, yR); };
const held = () => { flyW.visible = true; flyW.scale.setScalar(1.7); };
shot(SQ, (t, d, p) => {
  stand(t, 'surprised', (f, i) => { if (i === 2 || i === 7) f.group.visible = false; }); duo(); const g = p > 0.55; rex.setExpr(g ? 'happy' : 'determined'); bz.setExpr(g ? 'shock' : 'surprised'); rex.arms[0].rotation.x = -1.5; rex.arms[0].rotation.z = g ? 0.1 : 0.45; bz.whistle.visible = !g;
  if (g) { held(); const k = ease(seg(p, 0.55, 0.75)); flyW.position.set(lerp(-0.9, 0.2, k), lerp(2.6, 3.0, k), 2.4); K.point(bz, 1, 0); }
  K.lens(SQ, 46); K.orbit(SQ.cam, V(0.1, 3.7, 1.2), 9.4, 0, 0.3);
}, { push: 0.1 });
// 14 trash?
shot(SQ, (t, d, p) => {
  stand(t, 'surprised', (f, i) => { if (i === 2 || i === 7) f.group.visible = false; }); duo(0.7, -0.15); bz.whistle.visible = false; bz.setExpr('teary'); K.point(bz, 1, 0.1); talk(rex, t, 'happy', p < 0.85); rex.arms[0].rotation.x = -2.0; held(); flyW.position.set(0.55, 3.75, 2.35); flyW.rotation.z = 0.25 * Math.sin(t * 10);
  K.lens(SQ, 40); K.orbit(SQ.cam, V(0.75, 3.75, 1.2), 7.8, 6, 0.1);
});
// 15 into the lava
shot(SQ, (t, d, p) => {
  const k = seg(p, 0.3, 0.8); place(rex, 1.5, 0.07, -2.6, PI - 0.2); rex.arms[0].rotation.x = p < 0.3 ? -3.4 : -1.4; place(bz, -1.4, 0.07, -2.2, PI + 0.1); bz.whistle.visible = false; bz.arms[0].rotation.x = bz.arms[1].rotation.x = p > 0.3 ? -1.8 : -0.4;
  held(); flyW.position.set(lerp(1.2, 0.1, k), lerp(4.3, 0.3, k) + Math.sin(PI * k) * 2.2, lerp(-2.4, -7.6, k)); flyW.rotation.set(t * 9, 0, t * 11); if (k >= 1) flyW.visible = false; steamAt(t, seg(p, 0.8, 0.9) * 0.55);
  K.lens(SQ, 52); K.orbit(SQ.cam, V(0, 2.7, -5), 11.5, 0, 4.4);
});
// 16 shaking, snow melts
shot(SQ, (t, d, p) => {
  stand(t, 'shock'); place(bz, 0, 0.07, 1.8, 0); bz.whistle.visible = false; bz.setExpr(p > 0.35 ? 'angry' : 'teary'); redden(bz, seg(p, 0.3, 1)); bz.head.rotation.x = 0.18 * (1 - p); bz.arms[0].rotation.z = -0.25; bz.arms[1].rotation.z = 0.25; bz.vol.set({ t, heat: seg(p, 0.4, 1) * 0.75, snow: 1 - ease(seg(p, 0.35, 0.95)), smoke: p > 0.5, drip: p > 0.4 });
  K.lens(SQ, 42); K.orbit(SQ.cam, V(0, 4.1, 1.8), lerp(9, 7, p), 0, 0.1);
}, { dom: (t, d) => ({ shake: 3 + 9 * t / d, tint: `rgba(120,10,0,${(0.16 * t / d).toFixed(3)})` }) });
// 17 HUSS (angry)
shot(SQ, (t, d, p) => {
  const hh = K.hussHit(t), b = hh.i < 3 ? 0 : hh.i < 5 ? 1 : 2; stand(t, 'angry', (f, i) => { rage(f, t, (i % 3) * 0.02); redden(f, 0.35); f.vol.set({ t: t + i, heat: 0.85 }); }); place(bz, 0, 0.07, 2.0, 0); bz.whistle.visible = false; K.hussDribble(bz, bball, t); bz.setExpr(hh.on ? 'rage' : 'angry'); redden(bz, 1); bz.vol.set({ t, heat: 0.85 + b * 0.07 });
  huss(t); K.lens(SQ, 54); K.orbit(SQ.cam, V(0, 4.3, -0.3), [13.2, 11.6, 10.2][b], [-8, 8, 0][b], [-1.2, -1.2, -0.6][b]);
}, { dom: t => ({ shake: 5 + 14 * K.hussHit(t).hit, tint: 'rgba(150,10,0,.15)' }) });
// 18 I am NOT fine
shot(SQ, (t, d, p) => {
  stand(t, 'shock'); place(bz, 0, 0.07, 2.0, 0); bz.whistle.visible = false; bz.setExpr(Math.floor(t * 9) % 4 === 3 ? 'angry' : 'rage'); redden(bz, 1); bz.head.rotation.x = -0.1; bz.group.rotation.z = 0.03 * Math.sin(t * 50); bz.arms[0].rotation.z = -0.65; bz.arms[1].rotation.z = 0.65; bz.vol.set({ t, heat: 1 });
  K.lens(SQ, 40); K.orbit(SQ.cam, V(0, 4.15, 2), lerp(7.2, 5.8, p), 0, -0.4);
}, { dom: () => ({ shake: 13, tint: 'rgba(170,10,0,.18)' }) });
// 19 water!
shot(SQ, (t, d, p) => {
  stand(t, p > 0.4 ? 'surprised' : 'shock', f => { f.head.rotation.x = -0.3; if (p > 0.4) f.vol.set({ t, heat: 0 }); }); place(bz, 0, 0.07, 2.0, 0); bz.whistle.visible = false; bz.setExpr(p < 0.4 ? 'rage' : 'shock'); redden(bz, 1 - seg(p, 0.2, 0.6)); bz.arms[0].rotation.z = -1.3; bz.arms[1].rotation.z = 1.3; bz.head.rotation.x = -0.12;
  bz.vol.set({ t, heat: 0, te: t, pw: 2.2, water: true }); const h = 13 * ease(seg(t, 0, 0.55)) + 0.01; column.visible = true; column.scale.set(1 + 0.12 * Math.sin(t * 31), h, 1 + 0.12 * Math.sin(t * 27)); column.position.set(0, 5.0 + h / 2, 1.97); rainAt(t, seg(t, 0.5, 1.6)); steamAt(t, seg(p, 0.45, 0.9));
  const k = ease(seg(p, 0.02, 0.4)); K.lens(SQ, 54); K.orbit(SQ.cam, V(0, lerp(4.2, 4.9, k), 1), lerp(7.5, 13.5, k), lerp(0, 7, p), -0.8);
}, { dom: (t, d) => ({ shake: 12 * (1 - seg(t, 0.3, 1.8)), flash: 0.85 * (1 - seg(t, 0, 0.22)), tint: 'rgba(40,120,255,.08)' }) });
// 20 I was sad
shot(SQ, (t, d, p) => {
  stand(t, 'sad', f => f.vol.set({ t, heat: 0 })); place(bz, 0, 0.07, 2.2, 0); bz.whistle.visible = false; bz.setExpr('teary'); bz.head.rotation.x = 0.1; bz.vol.set({ t, heat: 0, te: t + 3, pw: 0.35, water: true }); rainAt(t + 4, 0.7);
  K.lens(SQ, 40); K.orbit(SQ.cam, V(0, 4.0, 2.2), lerp(7.4, 6.2, p), -4, 0.1);
}, { dom: () => ({ tint: 'rgba(40,90,200,.16)' }) });
// 21 the fourth plate
shot(HM, (t, d, p) => {
  cream.forEach(c => { c.visible = false; }); plates.forEach((g, i) => { g.visible = i > 1; g.scale.setScalar(1); }); chairM.visible = true; chairM.position.set(1.6, 0, -0.5);
  place(bh, 0.05, 0, -0.95, 0.35); bh.whistle.visible = false; bh.setExpr('teary'); bh.head.rotation.y = 0.35; bh.head.rotation.x = 0.12; bh.vol.set({ t, heat: 0, smoke: false, drip: true }); K.hands(bh, -0.7);
  K.lens(HM, 44); K.orbit(HM.cam, V(0.85, 3.45, 0.2), lerp(9.0, 7.6, p), 4, 1.6);
}, { dom: () => ({ tint: 'rgba(255,170,70,.14)' }) });
// 22 Grandpa's HUSS (memory)
shot(SQ, (t, d, p) => {
  const shout = p > 0.52; stand(t, 'happy', (f, i) => { if (shout) { rage(f, (t - d * 0.52) % 1.9); f.setExpr('happy'); } }); place(gp, 0.75, 0.07, 1.6, -0.1); if (!shout) { gp.arms[0].rotation.x = -1.85; gp.arms[0].rotation.z = 0.55; gp.setExpr('surprised'); gp.whistle.visible = false; flyW.visible = true; flyW.scale.setScalar(1.2); flyW.position.set(0.7, 3.27, 2.75); } else { rage(gp, (t - d * 0.52) % 1.9); gp.setExpr(Math.floor(t * 7) % 2 ? 'talk' : 'happy'); }
  gp.vol.set({ t, heat: 0.5 }); place(bz, -1.05, 0.07, 1.9, 0.25); bz.group.scale.setScalar(0.72); bz.whistle.visible = false; bz.setExpr('happy'); bz.head.rotation.y = 0.45; bz.head.rotation.x = -0.15; bz.vol.set({ t, heat: 0.3 }); if (shout) K.jump(bz, t, 0.5);
  K.lens(SQ, 48); K.orbit(SQ.cam, V(0, 3.7, 1), lerp(11, 9.6, p), -5, 0.3);
}, { dom: () => ({ tint: 'rgba(255,176,60,.24)' }) });
// 23 river to stone, whistle
shot(SQ, (t, d, p) => {
  const c = ease(seg(p, 0.05, 0.5)), k = ease(seg(p, 0.55, 0.78)); sqRiver.set(t * (1 - c), c); steamAt(t, 1 - seg(p, 0.45, 0.75) * 0.95); rainAt(t, 0.5 * (1 - seg(p, 0.1, 0.5)));
  flyW.visible = p > 0.3; flyW.scale.setScalar(1.9); flyW.position.set(0, 0.55, -7); flyW.rotation.set(-0.35, 0.3, 0.12); glint.visible = p > 0.7; glint.position.set(0.55, 1.15, -6.7); glint.scale.setScalar(0.75 + 0.3 * Math.sin(t * 8));
  if (k < 0.6) { place(bz, -1.7, 0.07, -3.6, PI - 0.3); bz.whistle.visible = false; bz.vol.set({ t, heat: 0, smoke: false }); }
  K.lens(SQ, lerp(52, 38, k)); SQ.cam.position.set(0, lerp(7.4, 3.6, k), lerp(5.5, -1.6, k)); SQ.cam.lookAt(0, lerp(2.0, 0.75, k), -7);
});
// 24 sorry
shot(SQ, (t, d, p) => {
  sqRiver.set(0, 1); stand(t, 'sad', (f, i) => { if (i === 2 || i === 7) f.group.visible = false; f.vol.set({ t, heat: 0.15 }); }); duo(0.6, -0.6); talk(rex, t, 'sad', p < 0.75, 'surprised'); rex.head.rotation.x = 0.16; rex.arms[0].rotation.x = -1.4; rex.arms[0].rotation.z = 0.15; bz.whistle.visible = false; bz.setExpr(p > 0.6 ? 'teary' : 'sad'); bz.vol.set({ t, heat: 0.1, smoke: false }); if (p > 0.4) { bz.arms[1].rotation.x = -1.35; bz.arms[1].rotation.z = -0.1; }
  held(); flyW.position.set(0.12, 2.75, 2.45);
  K.lens(SQ, 46); K.orbit(SQ.cam, V(0.1, 3.7, 1.2), lerp(9.6, 8.6, p), 0, 0.3);
});
// 25 flower
shot(SQ, (t, d, p) => {
  sqRiver.set(0, 1); place(bz, 0, 0.07, 2, 0.1); bz.setExpr(p > 0.6 ? 'happy' : 'smile'); bz.head.rotation.x = -0.05; bz.head.rotation.z = 0.05 * Math.sin(t * 2); bz.vol.set({ t, heat: 0.3, smoke: false, flower: K.pop(p, 0.12, 0, 1, 0.4) });
  K.lens(SQ, 40); K.orbit(SQ.cam, V(0, 4.4, 2), lerp(7.0, 6.2, p), 10, 0.3);
});
// 26 whistle first
shot(SQ, (t, d, p) => {
  sqRiver.set(0, 1); stand(t, 'smile', (f, i) => { if (i === 2) f.group.visible = false; }); const w = p > 0.6; place(rex, 1.3, 0.07, 1.0, -0.2); rex.setExpr(p > 0.2 ? 'rage' : 'angry'); redden(rex, seg(p, 0, 0.6)); rex.vol.set({ t, heat: lerp(0.4, 1, p) }); rex.group.rotation.z = 0.03 * Math.sin(t * 42);
  place(bz, -1.0, 0.07, 1.7, 0.2); bz.vol.set({ t, heat: 0.3, smoke: false, flower: 1 }); if (w) { bz.arms[0].rotation.x = -1.85; bz.arms[0].rotation.z = 0.55; bz.setExpr('surprised'); bz.whistle.visible = false; flyW.visible = true; flyW.scale.setScalar(1.25); flyW.position.set(-0.85, 3.27, 2.85); } else talk(bz, t, 'smile');
  K.lens(SQ, 46); K.orbit(SQ.cam, V(0.1, 3.9, 1.3), lerp(9.8, 8.8, p), 0, 0.2);
});
// 27 HUSS! finale, Grandpa is there too
shot(SQ, (t, d, p) => {
  sqRiver.set(0, 1); const quiet = t > 1.72, sp = ease(seg(t, 1.55, 2.1)), te = t - d * 0.42; stand(t, 'happy', (f, i) => { if (!quiet) { rage(f, t, (i % 3) * 0.02); f.setExpr('happy'); } if (i === 7 || i === 2) f.group.visible = false; });
  place(rex, lerp(1.5, 1.95, sp), 0.07, 1.0, -0.15); if (!quiet) rage(rex, t); rex.setExpr(quiet ? 'happy' : 'rage'); redden(rex, 1 - seg(p, 0.42, 0.7)); rex.vol.set({ t, heat: 1 - seg(p, 0.6, 1) * 0.7, te: te < 1.9 ? te : -1, dur: 0.9, pw: 1.8 });
  place(bz, lerp(-0.75, -1.3, sp), 0.07, 1.9, 0.05); if (!quiet) K.hussDribble(bz, bball, t); else { bz.setExpr('smile'); bz.head.rotation.y = 0.5 * seg(t, 2.2, 2.6); bz.head.rotation.x = -0.15 * seg(t, 2.2, 2.6); } bz.vol.set({ t, heat: 0.3, smoke: false, flower: 1 });
  const g = seg(t, 1.7, 2.3); if (g > 0) { place(ghost, 0.35, 1.0 + 0.1 * Math.sin(t * 2), -1.2, -0.1); ghost.setExpr('smile'); ghost.arms[1].rotation.z = 2.3; ghost.arms[1].rotation.x = -0.2; ghost.group.scale.setScalar(ease(g) * 1.02 + 0.001); ghost.vol.set({ t, heat: 0.4, smoke: false }); halo.visible = true; halo.position.set(0.35, 4.2, -2.4); halo.scale.setScalar(7 * g); }
  if (!quiet) huss(t); K.lens(SQ, 52); K.orbit(SQ.cam, V(0.4, 4.1, 0), 12, -3, -0.3);
}, { push: 0.03, dom: t => ({ shake: t < 1.8 ? 8 * K.hussHit(t).hit : 0, tint: `rgba(255,176,60,${(0.2 * seg(t, 1.6, 2.3)).toFixed(3)})` }) });

export const scenes = K.finish(S);
