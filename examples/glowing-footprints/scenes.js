// In This Town, Everyone Leaves Glowing Footprints
import { THREE, V, rbox, pmat, mat, box, makeAvatar, ME, trail, dog, tree, pine, town, lights, snow, room, ladder,
  clamp, lerp, ease, seg, easeOutBack, rng, cam, look, glowSprite, canvasTex } from './lib.js';

const SW = (x) => (Math.abs(x) > 3.95 && Math.abs(x) < 7.1 ? 0.185 : 0.03);
const PURPLE = '#b04dff', GOLD = '#ffc23a';
const MOM = { skin: '#f1bf94', hair: 'bun', hairColor: '#4a2a18', brow: '#2a1a10', eyeStyle: 'block', eye: '#111', blush: true, shirt: '#3fa37a', pants: '#2b2d42', shoes: '#f4f4f4', seed: 9 };
const GRANDPA = { skin: '#eab58c', hair: 'side', hairColor: '#e9e9e9', brow: '#cfcfcf', eye: '#111', eyeStyle: 'block', glasses: '#2b2b2b', mustache: '#ececec', shirt: '#8a6a4a', pants: '#4a4f5e', shoes: '#6b4226', belt: '#3a2a1e', seed: 4 };
const SAM = { skin: '#c68e5a', hair: 'short', hairColor: '#161210', brow: '#140c08', shirt: '#3a86ff', sleeve: 'short', pants: '#1d3557', shorts: true, shoes: '#ffffff', eyeStyle: 'block', eye: '#111', blush: true, seed: 21 };
const LEE = { skin: '#a86b3c', hair: 'short', hairColor: '#161210', brow: '#140c08', mustache: '#161210', shirt: '#2f5fb0', sleeve: 'short', pants: '#22314f', shoes: '#222222', cap: '#2f5fb0', bag: '#8b5a3c', seed: 33 };
const FOLK = [
  { skin: '#f6d5bf', hair: 'long', hairColor: '#d9b25f', shirt: '#ff5a5f', pants: '#1d3557', shoes: '#ffffff', seed: 41 },
  { skin: '#8d5524', hair: 'puff', hairColor: '#161210', shirt: '#06d6a0', sleeve: 'short', pants: '#495057', shoes: '#222222', seed: 42 },
  { skin: '#d9a47e', hair: 'short', hairColor: '#3b2a20', shirt: '#ffb400', pants: '#264653', shoes: '#e53935', cap: '#e53935', seed: 43 },
  { skin: '#eac0a0', hair: 'messy', hairColor: '#161210', shirt: '#f15bb5', sleeve: 'short', pants: '#3a5a40', shorts: true, shoes: '#ffffff', seed: 44 },
];

// ---------- helpers ----------
const plen = pts => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
function along(pts, d) {
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0);
    if (d <= acc + L || i === pts.length - 2) { const f = clamp((d - acc) / L); return { x: x0 + (x1 - x0) * f, z: z0 + (z1 - z0) * f, a: Math.atan2(x1 - x0, z1 - z0) }; }
    acc += L;
  }
}
function A(o, scene, s = 1) { const a = makeAvatar(o); a.group.scale.setScalar(s); scene.add(a.group); return a; }
function place(av, x, z, ry = 0, y = 0) { av.reset(); av.group.position.set(x, av.group.position.y + y, z); av.group.rotation.y = ry; }
function ghostify(av, color = GOLD) {
  const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.3), transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  av.group.traverse(o => { if (o.isMesh) { o.material = gm; o.castShadow = false; } });
  av.ghost = gm;
}
function boots(parent, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const m = pmat('#6e4526', { roughness: 0.6 }), sole = pmat('#2a1a10');
  for (const sx of [-0.3, 0.32]) { rbox(0.42, 0.75, 0.48, m, sx, 0.47, -0.05, g, 0.08); rbox(0.44, 0.3, 0.8, m, sx, 0.2, 0.12, g, 0.1); rbox(0.46, 0.08, 0.84, sole, sx, 0.04, 0.12, g, 0.03); rbox(0.46, 0.08, 0.5, pmat('#4a2c16'), sx, 0.82, -0.05, g, 0.03); }
  return g;
}
function bench(scene, x, z, ry = 0, carve = true) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const w = pmat('#a8743f', { roughness: 0.7, clearcoat: 0.2 }), dk = pmat('#6b4a2a');
  for (const dz of [-0.3, 0, 0.3]) rbox(3.4, 0.14, 0.26, w, 0, 1.0, dz, g, 0.04);
  for (const dy of [1.45, 1.8]) rbox(3.4, 0.28, 0.14, w, 0, dy, -0.48, g, 0.04);
  for (const sx of [-1.45, 1.45]) { rbox(0.18, 1.0, 0.18, dk, sx, 0.5, 0.3, g, 0.04); rbox(0.18, 1.95, 0.18, dk, sx, 0.97, -0.45, g, 0.04); rbox(0.16, 0.12, 0.9, dk, sx, 1.3, -0.05, g, 0.04); }
  if (carve) {
    const t = canvasTex(1024, 128, (c, W, H) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, W, H); c.font = 'bold 74px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(70,40,15,.92)'; c.fillText('FOR ORI  ♥  GRANDPA', W / 2, H / 2 + 4); });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.375), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8 })); pl.position.set(0, 1.8, -0.405); g.add(pl);
  }
  return g;
}
function sprite(text, color = '#fff', w = 3) {
  const t = canvasTex(1024, 256, (c, W, H) => { c.font = '900 120px "Arial Black", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 22; c.strokeStyle = '#000'; c.strokeText(text, W / 2, H / 2); c.fillStyle = color; c.fillText(text, W / 2, H / 2); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(w, w / 4, 1); s.renderOrder = 10; return s;
}

// ======================= SET 1: golden street =======================
function streetSet() {
  const scene = new THREE.Scene(); const c = cam(42);
  town(scene, { mood: 'golden', seed: 3, cross: -6, zmin: -95, zmax: 40 });
  lights(scene, { mood: 'golden', sx: -14, sy: 16, sz: -30, target: V(0, 0, 0) });
  const ori = A(ME, scene), biscuit = dog(scene, '#d39a4a', { collar: '#d84a3a' }), lee = A(LEE, scene);
  const gp = A(GRANDPA, scene); ghostify(gp);
  const oriPath = [[5.0, -45], [5.0, 30]], gPath = [[6.15, -45], [6.15, 30]];
  const pT = trail(scene, PURPLE, oriPath, { stride: 0.72, size: 0.3, yf: SW });
  const gT = trail(scene, GOLD, gPath, { stride: 0.95, size: 0.4, gap: 0.24, yf: SW });
  const zig = [[-7.5, -60], [7.5, -50], [-7.5, -40], [7.5, -30], [-7.5, -20], [7.5, -10], [-7.5, 0], [7.5, 10]];
  const leeT = trail(scene, '#ff2b2b', zig, { stride: 0.8, size: 0.32, yf: SW });
  const walkers = [
    { o: FOLK[0], col: '#2f8cff', pts: [[-5.0, -50], [-5.0, 30]], sp: 2.0, off: 30 },
    { o: FOLK[1], col: '#2ee66b', pts: [[-6.0, 30], [-6.0, -50]], sp: 1.7, off: 40 },
    { o: FOLK[2], col: '#ff4fb8', pts: [[-6.2, -6], [6.5, -6], [6.5, -40]], sp: 1.8, off: 6 },
    { o: FOLK[3], col: '#ff9a2e', pts: [[3.0, 25], [-3.0, -60]], sp: 2.3, off: 20 },
  ].map(w => ({ ...w, av: A(w.o, scene), tr: trail(scene, w.col, w.pts, { stride: 0.72, size: 0.3, yf: SW }), L: plen(w.pts) }));
  const set = {
    scene, cam: c, ori, biscuit, lee, gp, pT, gT, leeT, walkers, oriPath,
    reset(t) {
      for (const a of [ori, lee, gp]) { a.reset(); a.group.visible = false; }
      biscuit.group.visible = false; leeT.set(0); pT.set(0); gT.set(0);
      set.crowd(t);
    },
    crowd(t, on = true) {
      for (const w of walkers) {
        const d = w.sp * (t + w.off), p = along(w.pts, d % w.L);
        w.av.reset(); w.av.group.visible = on; w.av.group.position.set(p.x, w.av.group.position.y, p.z); w.av.group.rotation.y = p.a; w.av.walk(d * 3.4);
        w.tr.set(on ? (d % w.L) / w.L : 0, 1, 0.5);
      }
    },
    // Ori walking along the sidewalk at z, prints revealed up to his feet
    oriAt(z, ph, ry = 0, gold = 1, walking = true) {
      ori.group.visible = true; place(ori, 5.0, z, ry); if (walking) ori.walk(ph);
      const L = 75, r = (z + 45) / L; pT.set(r); gT.set(gold > 0 ? r + 0.004 : 0, gold);
    },
  };
  return set;
}

// ======================= SET 2: park with the oak =======================
function parkSet() {
  const scene = new THREE.Scene(); const c = cam(42);
  scene.background = new THREE.Color('#ffd09a');
  const sky = canvasTex(4, 256, (ctx, w, h) => { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6f9fe6'); g.addColorStop(0.7, '#ffc996'); g.addColorStop(1, '#ffe2b8'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); });
  scene.background = sky; scene.fog = new THREE.Fog('#ffd6aa', 35, 110);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), mat('#7ccb63', { roughness: 0.95 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(3, 80), mat('#e5cf9f', { roughness: 0.9 })); path.rotation.x = -Math.PI / 2; path.position.set(-4, 0.015, -10); path.receiveShadow = true; scene.add(path);
  lights(scene, { mood: 'golden', sx: -16, sy: 14, sz: -26 });
  const r = rng(12);
  tree(scene, 3, -4, 2.3, { seed: 5 }); // the big oak
  bench(scene, 3, -0.8, 0);
  for (let i = 0; i < 14; i++) { const x = (i % 2 ? 1 : -1) * (12 + r() * 14), z = -8 - r() * 40; tree(scene, x, z, 1.2 + r() * 0.6, { seed: i }); }
  for (let i = 0; i < 10; i++) { const fx = -14 + r() * 28, fz = -2 - r() * 20; rbox(1.2, 0.7, 1.2, mat('#3d9a49'), fx, 0.35, fz, scene, 0.25); }
  // playground slide
  const sl = new THREE.Group(); sl.position.set(-11, 0, -8); scene.add(sl);
  const red = pmat('#ff5a4a'), yel = pmat('#ffd23f');
  rbox(2.4, 0.25, 2.4, yel, 0, 3.4, 0, sl, 0.06); for (const [px, pz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) rbox(0.22, 3.4, 0.22, red, px, 1.7, pz, sl, 0.05);
  const ramp = rbox(1.8, 0.2, 5.4, red, 0, 1.75, 3.4, sl, 0.06); ramp.rotation.x = 0.72;
  for (const sx of [-0.95, 0.95]) { const rr = rbox(0.14, 0.4, 5.4, yel, sx, 1.95, 3.4, sl, 0.05); rr.rotation.x = 0.72; }
  const ld = ladder(scene, -11, -9.7, 3.4, '#3a86ff');
  const ori = A(ME, scene), sam = A(SAM, scene, 0.72), kids = [A(FOLK[0], scene), A(FOLK[2], scene)];
  const samPath = [[-4, 14], [-4, 2], [-8, -2], [-11, -4.4]];
  const samT = trail(scene, '#2f8cff', samPath, { stride: 0.55, size: 0.24 });
  const goldT = trail(scene, GOLD, [[-4, 16], [-4, 4], [0.5, 1.6], [4.4, 0.2]], { stride: 0.95, size: 0.4, gap: 0.24 });
  const oriT = trail(scene, PURPLE, [[-4.6, 16], [-4.6, 4], [0, 1.0], [2.0, 0.2]], { stride: 0.72, size: 0.3 });
  const set = {
    scene, cam: c, ori, sam, kids, samT, goldT, oriT, samPath,
    reset() { for (const a of [ori, sam, ...kids]) { a.reset(); a.group.visible = false; } samT.set(0); goldT.set(0); oriT.set(0); },
  };
  return set;
}

// ======================= SET 3: Ori's house (day | snowy night) =======================
function houseSet(night) {
  const scene = new THREE.Scene(); const c = cam(42);
  const sk = night ? ['#0b1236', '#3b4686'] : ['#6aa8ef', '#ffd6a8'];
  scene.background = canvasTex(4, 256, (ctx, w, h) => { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, sk[0]); g.addColorStop(1, sk[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog(sk[1], night ? 18 : 40, night ? 70 : 120);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), mat(night ? '#e8eef9' : '#79c768', { roughness: 0.95 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; scene.add(gr);
  const L = lights(scene, { mood: night ? 'snow' : 'golden', sx: night ? 10 : -14, sy: 18, sz: night ? 12 : 10, target: V(0, 0, 0), shadowSize: 20 });
  const H = new THREE.Group(); scene.add(H);
  const wall = pmat('#f3d9b1', { roughness: 0.7, clearcoat: 0.1 }), trim = pmat('#fbfaf6'), roofM = pmat('#3f6fc9', { roughness: 0.55 });
  rbox(13, 7, 8, wall, 0, 3.5, -4, H, 0.12);
  rbox(13.4, 0.6, 8.4, pmat('#b9b0a3'), 0, 0.3, -4, H, 0.08);
  for (const s of [-1, 1]) { const rf = rbox(14, 0.45, 5.6, roofM, 0, 8.25, -4 + s * 2.25, H, 0.1); rf.rotation.x = -s * 0.57; if (night) { const sn = rbox(13.6, 0.3, 5.2, pmat('#ffffff', { roughness: 0.9 }), 0, 8.55, -4 + s * 2.3, H, 0.1); sn.rotation.x = -s * 0.57; } }
  rbox(0.4, 2.8, 8, wall, -6.3, 8.3, -4, H, 0.05); rbox(0.4, 2.8, 8, wall, 6.3, 8.3, -4, H, 0.05);
  const winM = night ? mat('#ffcf7a', { emissive: '#ffb347', emissiveIntensity: 2.4 }) : mat('#a9dbff', { roughness: 0.08, metalness: 0.1 });
  for (const [wx, wy] of [[-4, 2.7], [4, 2.7], [-4, 5.6], [4, 5.6], [0, 5.6]]) { rbox(2.1, 1.9, 0.16, trim, wx, wy, 0.02, H, 0.04); box(1.75, 1.55, 0.1, winM, wx, wy, 0.07, H); box(0.08, 1.55, 0.06, trim, wx, wy, 0.13, H); box(1.75, 0.08, 0.06, trim, wx, wy, 0.13, H); rbox(2.3, 0.14, 0.4, trim, wx, wy - 1.0, 0.18, H, 0.04); }
  // porch
  rbox(6.4, 0.5, 3.2, pmat('#c9b8a0'), 0, 0.25, 1.6, H, 0.06);
  rbox(2.2, 0.25, 0.8, pmat('#c9b8a0'), 0, 0.12, 3.6, H, 0.05);
  for (const px of [-2.9, 2.9]) rbox(0.3, 3.9, 0.3, trim, px, 2.45, 3.0, H, 0.05);
  rbox(6.8, 0.3, 3.6, trim, 0, 4.45, 1.5, H, 0.06);
  if (night) rbox(6.6, 0.2, 3.4, pmat('#ffffff'), 0, 4.68, 1.5, H, 0.06);
  rbox(2.0, 3.3, 0.2, trim, 0, 2.15, 0.06, H, 0.04);
  rbox(1.6, 3.0, 0.14, pmat('#c0392b'), 0, 2.0, 0.12, H, 0.04);
  box(0.12, 0.12, 0.1, pmat('#f2c14e', { metalness: 0.7, roughness: 0.3 }), 0.55, 1.9, 0.22, H);
  const lamp = rbox(0.35, 0.45, 0.3, mat('#fff6d0', { emissive: '#ffcf70', emissiveIntensity: night ? 4 : 0.6 }), 1.4, 3.3, 0.25, H, 0.05);
  const pl = new THREE.PointLight('#ffc77a', night ? 30 : 0, 14, 1.6); pl.position.set(1.2, 3.4, 1.4); scene.add(pl);
  const mat1 = rbox(1.6, 0.04, 0.9, pmat('#7a2f2f'), 0, 0.52, 1.0, H, 0.02);
  const bootsG = boots(H, 1.7, 0.95, -0.25);
  // fence + path + trees + neighbours
  for (let fx = -14; fx <= 14; fx += 0.7) if (Math.abs(fx) > 1.3) rbox(0.14, 1.0, 0.16, trim, fx, 0.5, 11, scene, 0.03);
  for (const s of [-1, 1]) box(13, 0.1, 0.08, trim, s * 7.6, 0.75, 11, scene);
  for (let z = 4.4; z < 11; z += 1.1) rbox(1.4, 0.08, 0.8, pmat('#bfb6a8'), (z % 2.2 < 1.1 ? 0.1 : -0.1), 0.04, z, scene, 0.04);
  tree(scene, -9, 3, 1.3, { snow: night, seed: 3 }); tree(scene, 10, 5, 1.1, { snow: night, seed: 8 });
  for (const nx of [-24, 24]) { rbox(10, 6, 8, pmat(nx < 0 ? '#cfe3ff' : '#ffd6e0', { roughness: 0.8 }), nx, 3, -6, scene, 0.1); const rf = new THREE.Mesh(new THREE.ConeGeometry(7.4, 3, 4), mat(night ? '#ffffff' : '#d9534f')); rf.rotation.y = Math.PI / 4; rf.position.set(nx, 7.5, -6); scene.add(rf); for (const wx of [-2.5, 2.5]) box(1.5, 1.4, 0.1, winM, nx + wx, 3.2, -1.95, scene); }
  const ori = A(ME, scene), mom = A(MOM, scene), biscuit = dog(scene, '#d39a4a', { collar: '#d84a3a' });
  const gT = trail(scene, GOLD, [[0.9, 14], [0.9, 4.2], [1.1, 1.6]], { stride: 0.95, size: 0.4, gap: 0.24, y: 0.05 });
  gT.prints.forEach(p => { if (p.position.z < 3.3) p.position.y = 0.53; });
  const fl = night ? snow(scene, 650, 34, 16) : null;
  const set = { scene, cam: c, ori, mom, biscuit, gT, bootsG, lamp, pl, fl, reset(t) { for (const a of [ori, mom]) { a.reset(); a.group.visible = false; } biscuit.group.visible = false; gT.set(0); if (fl) fl(t, 0, 4); } };
  return set;
}

// ======================= SET 4: snowy forest at night =======================
function forestSet() {
  const scene = new THREE.Scene(); const c = cam(44);
  scene.background = canvasTex(4, 256, (ctx, w, h) => { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#060b24'); g.addColorStop(1, '#2a3570'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog('#26305e', 8, 42);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), mat('#e4ebf8', { roughness: 0.95 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; scene.add(gr);
  lights(scene, { mood: 'snow', sx: 8, sy: 20, sz: -12, rim: 1.6 });
  const r = rng(31);
  const route = [[0.5, -26], [-1.2, -18], [1.4, -10], [-0.8, -2], [0.6, 6], [0, 14]];
  for (let i = 0; i < 90; i++) {
    const x = (r() - 0.5) * 50, z = 12 - r() * 60;
    const p = along(route, 0); let near = false; for (const q of route) if (Math.hypot(q[0] - x, q[1] - z) < 4.5) near = true;
    if (Math.abs(x) < 5 || near || Math.hypot(x - 0.6, z + 16) < 8.5) continue;
    pine(scene, x, z, 0.9 + r() * 0.7, true);
  }
  for (let i = 0; i < 26; i++) rbox(1 + r() * 1.5, 0.35, 1 + r() * 1.5, mat('#f6f9ff', { roughness: 1 }), (r() - 0.5) * 30, 0.1, 10 - r() * 50, scene, 0.15);
  const ori = A(ME, scene), biscuit = dog(scene, '#d39a4a', { collar: '#d84a3a' });
  const rabbit = new THREE.Group(); scene.add(rabbit);
  { const w = pmat('#f4f4f4'); rbox(0.5, 0.45, 0.7, w, 0, 0.35, 0, rabbit, 0.1); rbox(0.38, 0.36, 0.38, w, 0, 0.7, 0.3, rabbit, 0.08); for (const s of [-0.09, 0.09]) rbox(0.09, 0.4, 0.06, w, s, 1.05, 0.25, rabbit, 0.03); }
  const gT = trail(scene, GOLD, route, { stride: 0.95, size: 0.4, gap: 0.24, boost: 1.6 });
  const pT = trail(scene, PURPLE, [[-0.5, 18], [-0.5, 4], [2, -8], [-2, -20]], { stride: 0.72, size: 0.3 });
  const glow = new THREE.PointLight('#ffc23a', 0, 9, 1.4); scene.add(glow);
  const fl = snow(scene, 1400, 30, 16);
  const set = { scene, cam: c, ori, biscuit, rabbit, gT, pT, route, glow, fl, RL: plen(route), reset(t) { ori.reset(); ori.group.visible = true; biscuit.group.visible = true; rabbit.visible = false; gT.set(0); pT.set(0); glow.intensity = 0; } };
  return set;
}

// ======================= SET 5: living room =======================
function livingSet() {
  const scene = new THREE.Scene(); const c = cam(42);
  room(scene, { wall: '#e9cfae', side: '#e2c29c', floor: '#b98652', floorTex: 'wood', ceiling: '#f3e2c8', ambient: 0.9, light: 1.0, lightColor: '#ffd7a0' });
  const fp = new THREE.Group(); fp.position.set(5.2, 0, -3.4); scene.add(fp);
  const stone = pmat('#a39a92', { roughness: 0.8 });
  rbox(4.2, 3.6, 1.2, stone, 0, 1.8, 0, fp, 0.1); rbox(4.8, 0.35, 1.5, pmat('#7a5a3a'), 0, 3.7, 0.1, fp, 0.06);
  box(2.4, 1.7, 0.4, mat('#1b120c'), 0, 1.2, 0.5, fp);
  const fire = []; for (let i = 0; i < 5; i++) { const f = rbox(0.5, 0.9, 0.3, mat('#ff9a2e', { emissive: '#ff7a1a', emissiveIntensity: 3.5 }), -0.8 + i * 0.4, 0.8, 0.6, fp, 0.1); fire.push(f); }
  const fl = new THREE.PointLight('#ff9a4a', 35, 16, 1.5); fl.position.set(5.2, 1.6, -1.6); scene.add(fl);
  // sofa
  const sofa = new THREE.Group(); sofa.position.set(-2.2, 0, 0.4); scene.add(sofa);
  const sm = pmat('#7d5ba6', { roughness: 0.75, clearcoat: 0.1 });
  rbox(5.2, 1.0, 2.2, sm, 0, 0.75, 0, sofa, 0.2); rbox(5.2, 1.8, 0.6, sm, 0, 1.6, -0.9, sofa, 0.22); for (const s of [-2.5, 2.5]) rbox(0.5, 1.4, 2.2, sm, s, 1.0, 0, sofa, 0.2);
  rbox(1.0, 0.9, 0.3, pmat('#ffd23f'), -1.6, 1.6, -0.5, sofa, 0.15);
  // grandpa's armchair
  const ac = new THREE.Group(); ac.position.set(8.2, 0, 1.4); ac.rotation.y = -0.7; scene.add(ac);
  const am = pmat('#8a4b3a', { roughness: 0.7 }); rbox(2.4, 1.0, 2.2, am, 0, 0.75, 0, ac, 0.2); rbox(2.4, 2.4, 0.5, am, 0, 1.9, -0.9, ac, 0.2); for (const s of [-1.2, 1.2]) rbox(0.4, 1.5, 2.2, am, s, 1.05, 0, ac, 0.15);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), mat('#c8584a', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(1, 0.02, 2.6); rug.receiveShadow = true; scene.add(rug);
  // framed photo of grandpa (a little diorama in a frame)
  const fr = new THREE.Group(); fr.position.set(-2.2, 6.0, -3.95); scene.add(fr);
  rbox(2.4, 2.9, 0.2, pmat('#c79a3a', { metalness: 0.5, roughness: 0.35 }), 0, 0, 0, fr, 0.06);
  box(2.0, 2.5, 0.05, mat('#9fd0f0'), 0, 0, 0.11, fr); box(2.0, 0.7, 0.06, mat('#79c768'), 0, -0.9, 0.12, fr);
  const gpPhoto = makeAvatar({ ...GRANDPA, expr: 'happy' }); gpPhoto.group.scale.setScalar(0.36); gpPhoto.group.position.set(0, -1.2, 0.2); fr.add(gpPhoto.group);
  // side table lamp
  rbox(1.2, 1.6, 1.2, pmat('#6b4a2a'), -6.3, 0.8, -1.2, scene, 0.08); rbox(0.9, 0.9, 0.9, mat('#fff1c8', { emissive: '#ffd27a', emissiveIntensity: 1.8 }), -6.3, 2.6, -1.2, scene, 0.15);
  const ll = new THREE.PointLight('#ffd27a', 12, 10, 1.5); ll.position.set(-6.3, 3, -0.5); scene.add(ll);
  const ori = A(ME, scene), mom = A(MOM, scene), biscuit = dog(scene, '#d39a4a', { collar: '#d84a3a' });
  const set = { scene, cam: c, ori, mom, biscuit, gpPhoto, reset(t) { for (const a of [ori, mom]) { a.reset(); a.group.visible = false; } biscuit.group.visible = false; gpPhoto.reset(); gpPhoto.setExpr('happy'); fire.forEach((f, i) => { f.scale.y = 0.8 + 0.35 * Math.sin(t * 9 + i * 1.7); }); fl.intensity = 32 + 6 * Math.sin(t * 13); } };
  return set;
}

const ST = streetSet(), PK = parkSet(), HD = houseSet(false), HN = houseSet(true), FO = forestSet(), LR = livingSet();
const scenes = [];
function shot(set, f, extra = {}) { scenes.push({ scene: set.scene, camera: set.cam, update: (t, d) => { set.reset(t); f(t, d, t / d); }, ...extra }); }
const C = (set, p, tg) => look(set.cam, p, tg);

// ---------- 1  In this town, everyone leaves glowing footprints ----------
shot(ST, (t, d, p) => { ST.crowd(t + 4); C(ST, V(lerp(-1.5, -0.6, p), lerp(2.2, 2.6, p), lerp(24, 18, ease(p))), V(0.5, 1.2, -6)); }, { bloom: 0.55 });
// 2  every step glows for one hour, colors differ
shot(ST, (t, d, p) => { ST.crowd(t + 1.5); const cut = p > 0.5; C(ST, cut ? V(-3.2, 0.9, 6) : V(2.6, 0.7, -1), cut ? V(-5.5, 0.2, -2) : V(-1.5, 0.2, -6)); }, { bloom: 0.6 });
// 3  Sam lost in the park, blue footprints, under the slide
shot(PK, (t, d, p) => {
  const S = PK; S.samT.set(1);
  S.sam.group.visible = true; place(S.sam, -10.4, -4.1, 0.6); S.sam.sit(0.35); S.sam.setExpr(p > 0.6 ? 'happy' : 'teary');
  for (const [i, k] of S.kids.entries()) { k.group.visible = true; const dd = lerp(9, 16.2, ease(clamp(p * 1.1))) - i * 1.5; const q = along(S.samPath, dd); place(k, q.x + (i ? 0.9 : -0.6), q.z, q.a); if (p < 0.9) k.walk(t * 7 + i); k.setExpr(p > 0.75 ? 'happy' : 'determined'); }
  C(S, V(lerp(-5.0, -6.0, p), 3.6, lerp(7.5, 5.5, p)), V(-10.0, 1.3, -4.0));
}, { bloom: 0.6 });
// 4  Mr. Lee the mailman, red zigzag
shot(ST, (t, d, p) => {
  const S = ST; S.crowd(t + 10, false); S.lee.group.visible = true;
  const zig = [[-7.5, -60], [7.5, -50], [-7.5, -40], [7.5, -30], [-7.5, -20], [7.5, -10], [-7.5, 0], [7.5, 10]], L = plen(zig);
  const dd = lerp(L * 0.62, L * 0.86, p), q = along(zig, dd); S.leeT.set(dd / L);
  place(S.lee, q.x, q.z, q.a); S.lee.walk(t * 8); S.lee.setExpr('happy');
  C(S, V(q.x * 0.3 + 2, lerp(11, 8, p), q.z + 12), V(q.x * 0.6, 0.8, q.z - 6));
}, { bloom: 0.55 });
// 5  My name is Ori. I'm eleven. Purple footprints
shot(ST, (t, d, p) => { const S = ST; S.crowd(t + 20); S.oriAt(4 + 0.3 * Math.min(t, 1), t * 6, 0, 0, t < 1); if (t >= 1) S.ori.wave(t, 1); S.ori.setExpr(t > 1 ? 'happy' : 'smile'); C(S, V(lerp(3.3, 3.8, p), 3.6, lerp(15, 13.2, p)), V(5.0, 3.0, 4.3)); }, { bloom: 0.5 });
// 6  But my footprints have always been... different
shot(ST, (t, d, p) => { const S = ST; S.crowd(t + 25); S.oriAt(4.3, 0, 0, 0, false); S.ori.head.rotation.x = 0.45; S.ori.setExpr('confused'); C(S, V(lerp(2.2, 2.6, p), 2.4, 9.8), V(5.2, 1.2, 3.6)); }, { bloom: 0.5 });
// 7  second pair. Golden. Bigger.
shot(ST, (t, d, p) => { const S = ST; S.crowd(t + 28); S.oriAt(4.3, 0, 0, clamp(p * 1.6), false); S.ori.head.rotation.x = 0.4; S.ori.head.rotation.y = -0.4; S.ori.setExpr(p > 0.3 ? 'surprised' : 'confused');
  S.ori.group.rotation.y = Math.PI; S.ori.head.rotation.y = -0.35; C(S, V(lerp(3.6, 3.9, p), 1.5, lerp(-6.5, -5.5, p)), V(5.6, 0.9, 4.5)); }, { bloom: 0.75 });
// 8  walk with me to school, back home
shot(ST, (t, d, p) => { const S = ST; S.crowd(t + 33); if (p < 0.5) { S.oriAt(-6 + t * 2.6, t * 8.5, 0); S.ori.setExpr('smile'); C(S, V(3.0, 2.9, 4 + t * 2.6 + 8), V(5.4, 1.4, -6 + t * 2.6)); }
  else { const z = 14 - (t - d / 2) * 2.6; S.oriAt(-30, 0, 0); S.ori.group.visible = true; place(S.ori, 5.0, z, Math.PI); S.ori.walk(t * 8.5); S.pT.set(1); S.gT.set(1); C(S, V(7.6, 2.4, z + 6), V(5.0, 1.0, z - 8)); } }, { bloom: 0.6 });
// 9  Nobody else has golden footprints. I checked.
shot(ST, (t, d, p) => { const S = ST; S.crowd(t + 2); S.oriAt(6, 0, 0, 1, false); S.ori.head.rotation.y = Math.sin(p * Math.PI * 2) * 0.9; S.ori.setExpr(p > 0.75 ? 'determined' : 'confused'); C(S, V(lerp(0.5, 1.5, p), 3.3, 17), V(4.2, 2.2, 5)); }, { bloom: 0.55 });
// 10 Biscuit wags at the empty space
shot(ST, (t, d, p) => { const S = ST; S.crowd(t + 40); S.oriAt(6, 0, 0, 1, false); S.ori.setExpr(p > 0.5 ? 'confused' : 'smile'); S.ori.head.rotation.y = -0.5; S.ori.head.rotation.x = 0.3;
  const b = S.biscuit; b.group.visible = true; b.group.position.set(6.3, 0, 9.6); b.group.rotation.y = Math.PI + 0.08; b.pose(t, 0, 1); b.head.rotation.x = -0.25;
  C(S, V(lerp(2.6, 3.0, p), 2.0, lerp(15.5, 14.5, p)), V(5.8, 1.4, 7.6)); }, { bloom: 0.6 });
// 11 bench under the big oak
shot(PK, (t, d, p) => { const S = PK; S.ori.group.visible = true; const sitAt = 0.62;
  if (p < sitAt) { const k = ease(p / sitAt); const x = lerp(-4.6, 2.2, k), z = lerp(8, 0.25, k); place(S.ori, x, z, Math.atan2(2.2 + 4.6, 0.25 - 8)); S.ori.walk(t * 8); S.oriT.set(k); }
  else { place(S.ori, 2.2, 0.25, 0); S.ori.sit(0.45); S.oriT.set(1); }
  S.ori.setExpr('smile'); C(S, V(lerp(-6, -3, p), 4.2, 16), V(1.5, 3, -1)); }, { bloom: 0.5 });
// 12 I tell it about my day
shot(PK, (t, d, p) => { const S = PK; S.ori.group.visible = true; place(S.ori, 2.2, 0.25, 0); S.ori.sit(0.45); S.oriT.set(1); S.ori.setExpr(Math.sin(t * 12) > 0 ? 'talk' : 'happy'); S.ori.arms[1].rotation.x = -0.6 - 0.3 * Math.sin(t * 4); S.ori.head.rotation.y = 0.35;
  C(S, V(lerp(-1.6, -1.2, p), 3.5, lerp(6.4, 5.6, p)), V(2.3, 3.0, 0)); }, { bloom: 0.5 });
// 13 golden footprints walk up to the bench and stop beside me
shot(PK, (t, d, p) => { const S = PK; S.ori.group.visible = true; place(S.ori, 2.2, 0.25, 0); S.ori.sit(0.45); S.oriT.set(1); S.goldT.set(clamp(p * 1.25)); S.ori.head.rotation.y = p > 0.7 ? 0.7 : -0.2; S.ori.setExpr(p > 0.75 ? 'smile' : 'smile');
  const cut = p > 0.55; C(S, cut ? V(5.4, 2.6, 6.0) : V(-6, 2.2, 11), cut ? V(3.6, 1.6, 0) : V(-1, 0.3, 2.5)); }, { bloom: 0.8 });
// 14 Mom gets quiet, smiles, looks away
shot(HD, (t, d, p) => { const S = HD; S.gT.set(1); S.mom.group.visible = true; place(S.mom, -0.8, 1.3, 0.15, 0.5); S.mom.setExpr(p < 0.4 ? 'smile' : 'sad'); S.mom.head.rotation.x = p < 0.4 ? 0.35 : 0.05; S.mom.head.rotation.y = p < 0.4 ? 0.3 : -0.8 * ease(seg(p, 0.4, 0.7));
  C(S, V(lerp(-3.4, -2.8, p), 3.8, lerp(8.5, 7.6, p)), V(-0.4, 3.0, 1.0)); }, { bloom: 0.6 });
// 15 old boots by the door
shot(HD, (t, d, p) => { const S = HD; S.ori.group.visible = true; place(S.ori, 3.4, 1.4, -Math.PI / 2 - 0.3, 0.5); S.ori.head.rotation.x = 0.45; S.ori.setExpr('confused'); if (p > 0.4) { S.mom.group.visible = true; place(S.mom, -1.6, 1.4, 0.6, 0.5); S.mom.setExpr('sad'); S.mom.arms[1].rotation.z = 0.3; S.mom.head.rotation.y = 0.3; }
  C(S, p < 0.4 ? V(lerp(0.9, 0.7, p / 0.4), 1.5, 4.5) : V(2.2, 3.4, 9.0), p < 0.4 ? V(1.6, 0.6, 0.9) : V(1.6, 2.2, 1.2)); }, { bloom: 0.5 });
// 16 the night of the big snowstorm
shot(HN, (t, d, p) => { const S = HN; C(S, V(lerp(-6, -3, p), lerp(6, 5, p), 24), V(0, 3.2, 0)); }, { bloom: 0.7, dom: (t) => ({ shake: 1.2 }) });
// 17 Biscuit chased a rabbit, I ran after him
shot(FO, (t, d, p) => { const S = FO; S.fl(t, 0, 8); const z0 = 14 - t * 5.5;
  S.rabbit.visible = true; S.rabbit.position.set(Math.sin(t * 2) * 0.8, Math.abs(Math.sin(t * 9)) * 0.6, z0 - 6); S.rabbit.rotation.y = Math.PI;
  S.biscuit.group.position.set(Math.sin(t * 2 - 0.5) * 0.8, Math.abs(Math.sin(t * 11)) * 0.25, z0 - 2.5); S.biscuit.group.rotation.y = Math.PI; S.biscuit.pose(t, 1.6, 1);
  place(S.ori, 0.4, z0 + 1.5, Math.PI); S.ori.walk(t * 11, 0.9); S.ori.setExpr('shock'); S.ori.arms[1].rotation.x = -1.6;
  C(S, V(2.5, 2.4, z0 - 10.5), V(0.2, 1.8, z0)); }, { bloom: 0.5 });
// 18 snow so hard I couldn't see my own footprints
shot(FO, (t, d, p) => { const S = FO; S.fl(t * 1.8, 0, -8); S.pT.set(0.75, 1, lerp(0.7, 0.12, p)); S.biscuit.group.visible = false;
  place(S.ori, -1.3, -12, p < 0.35 ? Math.PI : 0.2); S.ori.setExpr('sad'); S.ori.head.rotation.x = 0.35;
  C(S, V(-1.5, 5.0, -20.5), V(-0.6, 1.0, -8)); }, { bloom: 0.5, dom: () => ({ shake: 1.5 }) });
// 19 every tree looked the same, lost, cold
shot(FO, (t, d, p) => { const S = FO; S.fl(t * 1.8, 0, -16); S.biscuit.group.position.set(-0.8, 0, -15.5); S.biscuit.group.rotation.y = 0.5; S.biscuit.pose(t, 0, 0);
  place(S.ori, 0.6, -16, p * Math.PI * 1.4); S.ori.setExpr('sad'); S.ori.group.position.x += Math.sin(t * 40) * 0.03; S.ori.arms[0].rotation.x = -1.2; S.ori.arms[1].rotation.x = -1.2; S.ori.arms[0].rotation.z = 0.6; S.ori.arms[1].rotation.z = -0.6;
  const a = p * 1.4; C(S, V(0.6 + Math.sin(a) * 7.5, 6.0, -16 + Math.cos(a) * 7.5), V(0.4, 2.0, -16)); }, { bloom: 0.5, dom: () => ({ shake: 1.2 }) });
// 20 hugged Biscuit, screamed for help
shot(FO, (t, d, p) => { const S = FO; S.fl(t * 1.8, 0, -16); S.biscuit.group.position.set(0.6, 0, -14.9); S.biscuit.group.rotation.y = Math.PI; S.biscuit.pose(t, 0, 0.2);
  place(S.ori, 0.6, -15.6, 0); S.ori.sit(0.9); S.ori.arms[0].rotation.x = S.ori.arms[1].rotation.x = -1.3; S.ori.arms[0].rotation.z = 0.5; S.ori.arms[1].rotation.z = -0.5; S.ori.setExpr(p > 0.35 ? 'shock' : 'teary'); S.ori.head.rotation.x = p > 0.35 ? -0.35 : 0.1;
  C(S, V(lerp(1.6, 1.0, p), 2.6, -9.2), V(0.6, 1.8, -15.4)); }, { bloom: 0.5, dom: (t, d) => ({ shake: t / d > 0.35 ? 3 : 0.8 }) });
// 21 golden glow in the snow
shot(FO, (t, d, p) => { const S = FO; S.fl(t, 0, -16); S.gT.set(clamp(0.38 + p * 0.06), clamp(p * 2)); S.glow.intensity = 14 * clamp(p * 2); const q = along(S.route, S.RL * 0.4); S.glow.position.set(q.x, 1, q.z);
  S.biscuit.group.position.set(1.4, 0, -15.6); S.biscuit.group.rotation.y = 0.3; S.biscuit.pose(t, 0, clamp(p * 3)); place(S.ori, 0.6, -15.8, 0.1); S.ori.setExpr(p > 0.3 ? 'surprised' : 'sad'); S.ori.head.rotation.x = 0.15;
  C(S, p < 0.5 ? V(0.4, 2.8, -20.8) : V(0.8, 3.4, -9.0), p < 0.5 ? V(0.6, 2.4, -12) : V(0.6, 2.8, -15.8)); }, { bloom: 0.9 });
// 22 golden footprints walking ahead of me, slowly, waiting
shot(FO, (t, d, p) => { const S = FO; S.fl(t, 0, -10); const r = 0.42 + 0.24 * ease(clamp(p * 1.3)); S.gT.set(r, 1); const q = along(S.route, S.RL * r); S.glow.intensity = 14; S.glow.position.set(q.x, 1, q.z);
  S.biscuit.group.position.set(1.4, 0, -15.6); S.biscuit.group.rotation.y = 0; S.biscuit.pose(t, 0, 1); place(S.ori, 0.6, -15.8, 0); S.ori.setExpr('surprised');
  C(S, V(0.6, lerp(7.4, 6.8, p), lerp(-27.5, -26.5, p)), V(0.4, 0.4, -8)); }, { bloom: 0.95 });
// 23 followed them through the trees, step by step
shot(FO, (t, d, p) => { const S = FO; S.fl(t, 0, -2); S.gT.set(0.92, 1); const dd = S.RL * lerp(0.42, 0.62, p), q = along(S.route, dd), qd = along(S.route, dd - 1.6);
  place(S.ori, q.x, q.z, q.a); S.ori.walk(t * 7); S.ori.setExpr('determined'); S.biscuit.group.position.set(qd.x + 0.9, 0, qd.z); S.biscuit.group.rotation.y = qd.a; S.biscuit.pose(t, 1, 1);
  S.glow.intensity = 10; S.glow.position.set(q.x, 1.5, q.z + 3);
  C(S, V(q.x + 2.6, 3.4, q.z + 7.5), V(q.x, 2, q.z)); }, { bloom: 0.9 });
// 24 led me all the way home, Mom crying on the porch
shot(HN, (t, d, p) => { const S = HN; S.gT.set(1); S.mom.group.visible = true; place(S.mom, -1.2, 2.0, 0.1, 0.5); S.mom.setExpr('teary'); S.mom.arms[0].rotation.x = -1.0 - 0.2 * Math.sin(t * 3);
  S.ori.group.visible = true; const z = lerp(16, 5, ease(p)); place(S.ori, 0.3, z, Math.PI); S.ori.walk(t * 10); S.ori.setExpr('teary'); S.biscuit.group.visible = true; S.biscuit.group.position.set(-0.8, 0, z + 1.2); S.biscuit.group.rotation.y = Math.PI; S.biscuit.pose(t, 1, 1);
  C(S, V(lerp(7, 6, p), 4.0, lerp(14, 12.5, p)), V(-0.2, 2.8, 3.0)); }, { bloom: 0.8 });
// 25 the golden footprints stopped. next to the old boots
shot(HN, (t, d, p) => { const S = HN; S.gT.set(1, 1); C(S, V(lerp(3.6, 2.8, p), lerp(2.2, 1.7, p), lerp(6.4, 4.8, p)), V(1.4, 0.6, 1.1)); }, { bloom: 0.4, bloomThreshold: 0.97 });
// 26 Mom hugged me tight... thank you, Dad
shot(HN, (t, d, p) => { const S = HN; S.gT.set(1); S.mom.group.visible = true; S.ori.group.visible = true; place(S.mom, 0.0, 2.0, 0, 0.5); place(S.ori, 0.9, 2.7, -2.3, 0.5);
  for (const a of S.mom.arms) a.rotation.x = -1.4; S.mom.arms[0].rotation.z = 0.55; S.mom.arms[1].rotation.z = -0.55; S.ori.arms[0].rotation.x = S.ori.arms[1].rotation.x = -1.2;
  S.mom.setExpr('teary'); S.mom.head.rotation.x = p > 0.5 ? 0.45 : 0; S.mom.head.rotation.y = p > 0.5 ? 0.45 : 0; S.ori.setExpr('teary');
  C(S, V(lerp(-1.4, -1.0, p), 4.3, lerp(11.5, 10.5, p)), V(0.3, 3.2, 2.2)); }, { bloom: 0.8 });
// 27 Golden was Grandpa's color
shot(LR, (t, d, p) => { const S = LR; S.ori.group.visible = true; place(S.ori, -2.2, -1.2, Math.PI); S.ori.head.rotation.x = -0.45; C(S, V(lerp(-1.4, -1.8, p), lerp(5.6, 5.9, p), lerp(1.6, 0.6, p)), V(-2.2, 5.9, -4)); }, { bloom: 0.55 });
// 28 Mom said Grandpa made me one promise
shot(LR, (t, d, p) => { const S = LR; S.mom.group.visible = true; S.ori.group.visible = true; place(S.mom, -3.3, 0.9, 0.35); S.mom.sit(0.45); place(S.ori, -1.0, 0.9, -0.35); S.ori.sit(0.45);
  S.mom.setExpr(Math.sin(t * 11) > 0 ? 'talk' : 'smile'); S.mom.head.rotation.y = 0.6; S.ori.head.rotation.y = -0.5; S.ori.setExpr('teary'); S.mom.arms[1].rotation.x = -0.9;
  C(S, V(lerp(-2.6, -2.2, p), 3.2, lerp(9.2, 8.4, p)), V(-2.2, 2.7, 0.6)); }, { bloom: 0.55 });
// 29 always a second pair next to mine
shot(ST, (t, d, p) => { const S = ST; S.crowd(t + 50, false); S.oriAt(-1, 0, 0, 1, false); S.ori.group.visible = false; C(S, V(lerp(3.0, 4.0, p), 1.1, lerp(-0.5, -2.5, p)), V(6.0, 0, -14)); }, { bloom: 0.8, dom: () => ({ tint: 'rgba(255,190,90,.10)' }) });
// 30 Biscuit was Grandpa's dog
shot(LR, (t, d, p) => { const S = LR; const b = S.biscuit; b.group.visible = true; b.group.position.set(7.4, 0, 3.4); b.group.rotation.y = -2.4 + 0.1; b.pose(t, 0, 1);
  S.ori.group.visible = true; place(S.ori, 5.3, 3.3, Math.PI / 2); S.ori.setExpr('smile'); S.ori.arms[1].rotation.x = -1.0;
  C(S, V(lerp(8.2, 7.8, p), 3.8, lerp(12.5, 11.6, p)), V(6.4, 1.8, 3.3)); }, { bloom: 0.55 });
// 31 Grandpa built that bench
shot(PK, (t, d, p) => { const S = PK; S.goldT.set(1); C(S, V(lerp(2.6, 3.2, p), 2.4, lerp(6.0, 5.2, p)), V(3.0, 1.4, -0.6)); }, { bloom: 0.7 });
// 32 never moved the boots. They were his.
shot(HD, (t, d, p) => { const S = HD; S.gT.set(1); C(S, V(lerp(2.4, 2.0, p), 1.4, lerp(4.4, 3.6, p)), V(1.7, 0.6, 0.9)); }, { bloom: 0.6 });
// 33 Now when I walk to school, I don't rush anymore
shot(ST, (t, d, p) => { const S = ST; S.crowd(t + 60); const z = -2 + t * 1.2; S.oriAt(z, t * 4.5, 0); S.ori.walk(t * 4.5, 0.4); S.ori.setExpr('smile'); C(S, V(3.6, 3.2, z + 9), V(5.4, 2.4, z)); }, { bloom: 0.6 });
// 34 I walk a little slower, so he can keep up
shot(ST, (t, d, p) => { const S = ST; S.crowd(t + 63); const z = 1.4 + t * 0.9; S.oriAt(z, t * 4, 0); S.ori.walk(t * 4, 0.35); S.ori.head.rotation.y = -0.7; S.ori.setExpr('smile');
  C(S, V(lerp(3.6, 3.9, p), 3.4, z + 9), V(5.6, 2.6, z)); }, { bloom: 0.7 });
// 35 Purple and gold. Side by side.  (Grandpa's glow walks beside him)
shot(ST, (t, d, p) => { const S = ST; S.crowd(t + 66, false); const z = 8 - t * 1.0; S.oriAt(-45, 0); S.pT.set(1); S.gT.set(1); S.ori.group.visible = true; place(S.ori, 5.0, z, Math.PI); S.ori.walk(t * 4, 0.35);
  S.gp.group.visible = true; place(S.gp, 6.25, z - 0.2, Math.PI); S.gp.walk(t * 4, 0.3); S.gp.ghost.opacity = 0.4 * ease(clamp(p * 2.5));
  C(S, V(5.6, lerp(2.2, 2.8, p), z + lerp(10, 12, p)), V(5.6, 2.4, z - 10)); }, { bloom: 0.7 });
// 36 My name is Ori. And I never walk alone.
shot(ST, (t, d, p) => { const S = ST; S.crowd(t + 70, false); S.pT.set(1); S.gT.set(1); S.ori.group.visible = true; place(S.ori, 5.0, 4.5, Math.PI - Math.PI * ease(clamp(p * 2.5))); S.ori.setExpr(p > 0.5 ? 'happy' : 'smile');
  S.gp.group.visible = true; place(S.gp, 6.3, 4.3, Math.PI - 0.4); S.gp.ghost.opacity = 0.45 * (1 - ease(seg(p, 0.55, 1))); S.gp.arms[0].rotation.z = -0.5;
  C(S, V(lerp(4.6, 5.2, p), 3.4, lerp(12, 10, p)), V(5.4, 3.0, 4.2)); }, { bloom: 0.8 });

export { scenes };
