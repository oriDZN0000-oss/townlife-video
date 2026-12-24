// In This Town, Every Lie Makes Your Hat Grow  (hero: ME = the user's TownLife character, named Leo here)
import { THREE, V, rbox, pmat, mat, box, makeAvatar, ME, townsperson, town, lights, room, park, tree, balloon, confetti,
  skyTex, textTex, canvasTex, clamp, lerp, ease, seg, easeOutBack, rng, cam, look } from './lib.js';

// ---------- cast ----------
const GRANDMA = { roblox: false, skin: '#f6c62a', hair: 'bun', hairColor: '#ececec', brow: '#bdbdbd', eye: '#141414', eyeStyle: 'oval', glasses: '#5a3a22', blush: true,
  shirt: '#ef8fbb', pants: '#7d5a92', shoes: '#f4f4f4', bowler: '#f6a9cb', hatBand: '#c9497f', hatY: 1.3, seed: 9 };
const MAYOR = { roblox: false, skin: '#eac0a0', hair: 'short', hairColor: '#8a8a8a', brow: '#555', eye: '#141414', eyeStyle: 'oval', mustache: '#7a7a7a',
  shirt: '#2b2d42', pants: '#1f2133', shoes: '#111', tophat: '#1b1b1b', hatBand: '#c0392b', belt: '#111', seed: 2 };
const DAVE = { roblox: false, skin: '#d9a47e', hair: 'short', hairColor: '#3b2a20', brow: '#2a1a10', eye: '#141414', eyeStyle: 'oval', mustache: '#3b2a20',
  shirt: '#ffb400', pants: '#3a5a40', shoes: '#6b4226', bowler: '#3a86ff', seed: 3 };
const WIFE = { roblox: false, skin: '#f6d5bf', hair: 'long', hairColor: '#c0602a', brow: '#8a3a1a', eye: '#141414', eyeStyle: 'oval', blush: true,
  shirt: '#06d6a0', pants: '#264653', shoes: '#fff', bowler: '#ff5a5f', seed: 4 };
const HATS = ['#ff5a5f', '#3a86ff', '#06d6a0', '#ffb400', '#f15bb5', '#2b2d42', '#ff8c42', '#8338ec', '#ffffff', '#7d4e35'];
function folk(r, extra = {}) { return townsperson(r, { extra: { roblox: false, eyeStyle: 'oval', eye: '#141414', cap: null, ...(r() < 0.25 ? { tophat: HATS[Math.floor(r() * HATS.length)] } : { bowler: HATS[Math.floor(r() * HATS.length)] }), ...extra } }); }

// ---------- helpers ----------
function A(o, scene) { const a = makeAvatar(o); scene.add(a.group); return a; }
function place(av, x, y, z, ry = 0) { av.reset(); av.group.visible = true; av.group.position.set(x, av.group.position.y + y, z); av.group.rotation.y = ry; }
const talk = (av, t, base = 'smile', on = true, alt = 'talk') => { av.setExpr(on && Math.floor(t * 7.5) % 2 ? alt : base); if (on) { av.head.rotation.x += 0.05 * Math.sin(t * 9); av.head.rotation.z += 0.03 * Math.sin(t * 4.3); } };
// small idle life for extras: weight shift, head turns, breathing
function idle(av, t, ph = 0) { av.head.rotation.y += 0.22 * Math.sin(t * 0.9 + ph); av.group.rotation.z += 0.025 * Math.sin(t * 1.3 + ph); av.arms[0].rotation.x += 0.08 * Math.sin(t * 1.1 + ph); av.arms[1].rotation.x += 0.08 * Math.sin(t * 1.2 + ph * 2); }
const pop = (p, at, a, b, len = 0.09) => lerp(a, b, easeOutBack(seg(p, at, at + len)));
const SW = 0.16; // sidewalk top
function sprite(text, color = '#fff', w = 3) {
  const t = canvasTex(1024, 256, (c, W, H) => { c.font = '900 120px "Arial Black", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 22; c.strokeStyle = '#000'; c.strokeText(text, W / 2, H / 2); c.fillStyle = color; c.fillText(text, W / 2, H / 2); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(w, w / 4, 1); s.renderOrder = 10; return s;
}
function signPlane(text, w, h, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTex(text, { w: 1024, h: Math.round(1024 * h / w), ...o }), roughness: 0.7 }));
  return m;
}
function phone(av, side = 1) { const p = rbox(0.42, 0.7, 0.1, pmat('#222'), 0, -1.55, 0.25, av.arms[side], 0.05); return p; }
function selfie(av, side = 1) { av.arms[side].rotation.x = -2.2; av.arms[side].rotation.z = side ? 0.35 : -0.35; }
function thumbs(av, side = 1, t = 0) { av.arms[side].rotation.x = -1.5 - 0.1 * Math.sin(t * 6); av.arms[side].rotation.z = side ? -0.25 : 0.25; }
function hug(av) { av.arms[0].rotation.x = av.arms[1].rotation.x = -1.45; av.arms[0].rotation.z = 0.45; av.arms[1].rotation.z = -0.45; }

// ======================= SET: street =======================
function streetSet(o = {}) {
  const scene = new THREE.Scene(); const c = cam(40);
  const tw = town(scene, { mood: 'day', seed: 3, cross: 12 });
  lights(scene, { mood: 'day', target: V(5, 0, -10), sx: -16, sy: 30, sz: 18, shadowSize: 30 });
  // bakery replaces the house at (-13, -15)
  const hs = tw.houses.find(h => h.x < 0 && Math.abs(h.z + 15) < 1); if (hs) hs.g.visible = false;
  const bk = new THREE.Group(); bk.position.set(-13, 0, -15); scene.add(bk);
  rbox(7.5, 6.2, 7.5, mat('#ffc2d4', { roughness: 0.8 }), 0, 3.1, 0, bk, 0.1);
  rbox(8, 0.5, 8, mat('#d9577f'), 0, 6.35, 0, bk, 0.08);
  const aw = canvasTex(256, 64, (cx, w, h) => { for (let i = 0; i < 8; i++) { cx.fillStyle = i % 2 ? '#ffffff' : '#e8416f'; cx.fillRect(i * w / 8, 0, w / 8 + 1, h); } });
  const awn = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 6.6), new THREE.MeshStandardMaterial({ map: aw })); awn.position.set(4.4, 3.9, 0); awn.rotation.z = -0.35; bk.add(awn);
  const sg = signPlane('BAKERY', 5.5, 1.3, { bg: '#fff3c4', fg: '#c2185b' }); sg.position.set(3.79, 5.0, 0); sg.rotation.y = Math.PI / 2; bk.add(sg);
  box(0.1, 2.2, 3.2, mat('#a9dbff', { roughness: 0.1 }), 3.78, 1.9, -1.5, bk); rbox(0.14, 2.6, 1.4, mat('#8b5a3c'), 3.78, 1.4, 2.2, bk, 0.04);
  const L = {
    leo: A(ME, scene), gma: A(GRANDMA, scene), dave: A(DAVE, scene), wife: A(WIFE, scene), mayor: A(MAYOR, scene),
    folks: [], scene, cam: c,
  };
  const r = rng(o.seed || 21);
  for (let i = 0; i < 8; i++) { const f = folk(r); scene.add(f.group); L.folks.push(f); }
  // props
  L.plate = new THREE.Group(); rbox(1.0, 0.08, 1.0, pmat('#ffffff'), 0, 0, 0, L.plate, 0.03); rbox(0.7, 0.32, 0.45, pmat('#7a3e1c'), 0, 0.2, 0, L.plate, 0.08); scene.add(L.plate);
  L.cake = new THREE.Group(); rbox(1.2, 0.6, 1.2, pmat('#fff4e8'), 0, 0.3, 0, L.cake, 0.1); rbox(1.25, 0.12, 1.25, pmat('#ff8fb8'), 0, 0.62, 0, L.cake, 0.05); scene.add(L.cake);
  L.bal = new THREE.Group(); ['#ff5a5f', '#ffd23f', '#3a86ff'].forEach((cl, i) => balloon(L.bal, (i - 1) * 0.6, 1.8 + (i % 2) * 0.4, 0, cl)); scene.add(L.bal);
  L.phones = [];
  L.reset = () => { for (const a of [L.leo, L.gma, L.dave, L.wife, L.mayor, ...L.folks]) { a.reset(); a.group.visible = false; a.setHat(1); } L.plate.visible = L.cake.visible = L.bal.visible = false; L.phones.forEach(p => p.visible = false); };
  return L;
}

// ======================= SET: city hall =======================
function cityHallSet() {
  const scene = new THREE.Scene(); const c = cam(40);
  scene.background = skyTex('#4fa8ff', '#d4ecff'); scene.fog = new THREE.Fog('#d4ecff', 50, 140);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), mat('#79c768', { roughness: 0.9 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  box(26, 0.1, 22, mat('#d8d2c6', { roughness: 0.8 }), 0, 0.05, 2, scene);
  lights(scene, { mood: 'day', target: V(0, 0, -2), sx: 14, sy: 26, sz: 22, shadowSize: 26 });
  const W = mat('#f6f1e7', { roughness: 0.7 });
  rbox(22, 10, 7, W, 0, 5, -10, scene, 0.1);
  for (let i = 0; i < 3; i++) rbox(14 - i * 0.8, 0.45, 2.4 - i * 0.6, mat('#e2dccf'), 0, 0.22 + i * 0.45, -5.3 - i * 0.3, scene, 0.04);
  for (const x of [-6, -3.4, 3.4, 6]) { rbox(0.9, 8.6, 0.9, W, x, 5.4, -5.9, scene, 0.2); }
  rbox(15, 1.2, 1.4, W, 0, 10.2, -6.1, scene, 0.08);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 8.5, 2.6, 3, 1), W); ped.rotation.z = 0; ped.scale.set(1, 1, 0.18); ped.rotation.y = Math.PI / 2; ped.position.set(0, 12.1, -6.2); ped.rotation.x = 0; scene.add(ped);
  const sg = signPlane('CITY HALL', 7, 1.0, { bg: '#f6f1e7', fg: '#2b2d42' }); sg.position.set(0, 10.2, -5.39); scene.add(sg);
  // doorway: frame + dark opening (top at y 5.3)
  rbox(3.4, 4.6, 0.3, mat('#8b5a3c'), 0, 3.6, -6.45, scene, 0.04); box(2.6, 4.0, 0.2, mat('#2b1a10'), 0, 3.35, -6.35, scene);
  // podium with mic
  const pod = new THREE.Group(); pod.position.set(0, 0.1, -3.6); scene.add(pod);
  rbox(1.6, 1.7, 0.9, pmat('#7a4a2a'), 0, 0.85, 0, pod, 0.08); const seal = signPlane('★', 0.8, 0.8, { bg: '#7a4a2a', fg: '#ffd23f' }); seal.position.set(0, 1.0, 0.46); pod.add(seal);
  rbox(0.08, 0.7, 0.08, pmat('#222'), 0, 1.95, 0.2, pod, 0.02); rbox(0.2, 0.28, 0.2, pmat('#333'), 0, 2.35, 0.25, pod, 0.06);
  for (const x of [-12, 12]) tree(scene, x, -2, 1.2);
  const r = rng(77), crowd = [];
  for (let i = 0; i < 14; i++) { const f = folk(r); scene.add(f.group); crowd.push({ f, x: -7 + (i % 7) * 2.3 + (r() - 0.5) * 0.6, z: 3.5 + Math.floor(i / 7) * 2.6 + r() * 0.5, ph: r() * 6 }); }
  const mayor = A(MAYOR, scene);
  return { scene, cam: c, mayor, crowd, pod };
}

// ======================= SET: classroom =======================
function classSet() {
  const scene = new THREE.Scene(); const c = cam(54);
  room(scene, { wall: '#cfe6ff', side: '#bcdcff', floor: '#e3c08f', floorTex: 'wood', ceiling: '#ffffff', ambient: 1.9, light: 1.5 });
  box(10, 3.6, 0.15, mat('#2f5d46', { roughness: 0.9 }), 0, 5.0, -3.95, scene); box(10.4, 0.25, 0.3, mat('#a8743f'), 0, 3.15, -3.85, scene);
  const bt = canvasTex(1024, 368, (cx, w, h) => { cx.fillStyle = 'rgba(0,0,0,0)'; cx.clearRect(0, 0, w, h); cx.fillStyle = '#f4f4f4'; cx.font = 'bold 84px "Comic Sans MS", Arial'; cx.textAlign = 'center'; cx.fillText('HOMEWORK', w / 2, 140); cx.fillText('DUE TODAY!', w / 2, 260); });
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 3.45), new THREE.MeshBasicMaterial({ map: bt, transparent: true })); bp.position.set(0, 5.0, -3.86); scene.add(bp);
  for (const [x, cl] of [[-8, '#ff5a5f'], [8, '#ffd23f']]) box(2.2, 1.6, 0.1, mat(cl), x, 5.2, -4.0, scene);
  box(30, 12, 0.3, mat('#cfe6ff'), 0, 6, 13, scene); for (const x of [-5, 5]) box(3.4, 2.6, 0.1, mat('#9fd8ff'), x, 5.5, 12.8, scene);
  const r = rng(31), kids = [];
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    const x = (col - 1) * 4.2, z = 1.5 + row * 3.6;
    rbox(2.4, 0.15, 1.5, pmat('#f2d6a2'), x, 1.9, z - 1.25, scene, 0.04); rbox(2.2, 1.8, 0.12, pmat('#9aa3b5'), x, 1.0, z - 1.9, scene, 0.03);
    rbox(1.3, 0.14, 1.2, pmat('#3a86ff'), x, 1.05, z + 0.1, scene, 0.04);
    const k = folk(r); k.group.scale.setScalar(0.85); scene.add(k.group); kids.push({ k, x, z, h: row === 0 ? 1.4 + r() * 0.5 : 2.2 + r() * 2.2, ph: r() * 6 });
    rbox(0.9, 0.06, 0.65, pmat('#ffffff'), x + 0.3, 1.99, z - 1.2, scene, 0.02);
  }
  return { scene, cam: c, kids };
}

// ======================= SET: grandma's kitchen =======================
function kitchenSet() {
  const scene = new THREE.Scene(); const c = cam(40);
  room(scene, { wall: '#fff0d4', side: '#ffe6bd', floor: '#d99a5b', floorTex: 'wood', ceiling: '#fffaf0', h: 8.2, ambient: 1.8, light: 1.5, lightColor: '#fff3df' });
  // window with sky
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ color: '#8fd0ff' })); sky.position.set(-3.5, 4.2, -4.0); scene.add(sky);
  for (const [w, h, x, y] of [[4.4, 0.25, -3.5, 5.75], [4.4, 0.25, -3.5, 2.65], [0.25, 3.3, -5.6, 4.2], [0.25, 3.3, -1.4, 4.2], [0.15, 3, -3.5, 4.2]]) rbox(w, h, 0.3, pmat('#ffffff'), x, y, -3.95, scene, 0.04);
  for (let i = 0; i < 3; i++) { rbox(0.6, 0.5, 0.6, pmat('#c8643c'), -4.7 + i * 1.2, 2.95, -3.6, scene, 0.08); rbox(0.7, 0.6, 0.7, pmat('#4cbc55'), -4.7 + i * 1.2, 3.45, -3.6, scene, 0.25); }
  // counter + fridge
  rbox(6, 2.6, 1.6, pmat('#8fd3c3'), 4.5, 1.3, -3.2, scene, 0.06); rbox(6.2, 0.2, 1.8, pmat('#ffffff'), 4.5, 2.7, -3.2, scene, 0.04);
  rbox(2.2, 5.8, 1.8, pmat('#f4f4f4'), 8.6, 2.9, -3.1, scene, 0.15);
  const pic = signPlane('80', 1.2, 1.2, { bg: '#ffd23f', fg: '#c2185b' }); pic.position.set(1.4, 4.8, -4.0); pic.visible = false; scene.add(pic);
  // table + chairs
  rbox(4.4, 0.25, 2.8, pmat('#c98b55'), 0, 2.2, 1.2, scene, 0.05);
  for (const x of [-1.8, 1.8]) for (const z of [0.1, 2.3]) rbox(0.25, 2.1, 0.25, pmat('#a8743f'), x, 1.05, z, scene, 0.04);
  rbox(0.5, 0.5, 0.5, pmat('#ffffff'), -0.9, 2.6, 1.4, scene, 0.1); rbox(0.5, 0.5, 0.5, pmat('#3a86ff'), 0.9, 2.6, 1.0, scene, 0.1);
  const chair = rbox(1.4, 0.2, 1.4, pmat('#a8743f'), -3.2, 1.6, 1.2, scene, 0.04); rbox(0.2, 2.2, 1.4, pmat('#a8743f'), -3.9, 2.6, 1.2, scene, 0.04);
  for (const z of [0.6, 1.8]) rbox(0.2, 1.6, 0.2, pmat('#8b5a3c'), -3.2, 0.8, z, scene, 0.04);
  const gma = A(GRANDMA, scene), leo = A(ME, scene);
  const ceilingY = 8.2 - 1.5 - 0.15;
  return { scene, cam: c, gma, leo, ceilingY };
}

// ======================= SET: park (party) =======================
function parkSet(golden) {
  const scene = new THREE.Scene(); const c = cam(40);
  park(scene, { seed: 55 });
  if (golden) { scene.background = skyTex('#7fb0f0', '#ffd09a'); scene.fog = new THREE.Fog('#ffd09a', 45, 130); }
  lights(scene, { mood: golden ? 'golden' : 'day', target: V(0, 0, -3), sx: golden ? -18 : 14, sy: golden ? 14 : 28, sz: golden ? 10 : 20, shadowSize: 28 });
  // path
  box(3.2, 0.04, 40, mat('#e8d9b5', { roughness: 0.9 }), 0, 0.02, 14, scene);
  // banner between poles
  for (const x of [-6.5, 6.5]) rbox(0.3, 7, 0.3, pmat('#ffffff'), x, 3.5, -8, scene, 0.05);
  const bn = signPlane('HAPPY 80TH, ROSE!', 12, 1.6, { bg: '#ff8fb8', fg: '#ffffff', font: '900 120px "Arial Black", Arial' }); bn.position.set(0, 6.2, -8); scene.add(bn); const poles = scene.children.slice(-3, -1);
  // tables
  for (const x of [-4.2, 4.2]) { rbox(4.6, 0.2, 2.2, pmat('#ffffff'), x, 2.0, -4.5, scene, 0.05); for (const dx of [-2, 2]) rbox(0.2, 2, 0.2, pmat('#d0d0d0'), x + dx, 1.0, -4.5, scene, 0.04); }
  rbox(2.4, 0.2, 2.2, pmat('#ffffff'), 0, 2.0, -4.5, scene, 0.05);
  // garden cake
  const cake = new THREE.Group(); cake.position.set(0, 2.1, -4.5); scene.add(cake);
  rbox(1.9, 0.75, 1.6, pmat('#7fd16c'), 0, 0.38, 0, cake, 0.12); rbox(1.4, 0.6, 1.1, pmat('#a3e38a'), 0, 1.05, 0, cake, 0.12);
  const fr = rng(3); for (let i = 0; i < 14; i++) { const cl = ['#ff5a8a', '#ffd23f', '#ffffff', '#b07cff'][i % 4]; rbox(0.16, 0.16, 0.16, pmat(cl), (fr() - 0.5) * 1.6, 0.8 + (i % 2) * 0.6, (fr() - 0.5) * 1.3, cake, 0.05); }
  for (const dx of [-0.25, 0.25]) { rbox(0.07, 0.4, 0.07, pmat('#fff'), dx, 1.55, 0, cake, 0.02); rbox(0.08, 0.14, 0.08, pmat('#ffb347', { emissive: '#ffb347', emissiveIntensity: 1.5 }), dx, 1.83, 0, cake, 0.03); }
  const n8 = sprite('80', '#ffd23f', 1.4); n8.position.set(0, 4.3, -4.5); n8.visible = false; scene.add(n8);
  // balloons on tables + speaker
  const bals = new THREE.Group(); scene.add(bals);
  ['#ff5a5f', '#ffd23f', '#3a86ff', '#06d6a0', '#f15bb5', '#8338ec'].forEach((cl, i) => balloon(bals, (i < 3 ? -6 : 6) + (i % 3 - 1) * 0.7, 4.0 + (i % 2) * 0.5, -4.6, cl));
  rbox(1.0, 1.6, 0.9, pmat('#2b2b2b'), 7.8, 0.8, -3.5, scene, 0.08);
  // gifts
  for (const [x, cl] of [[-2.6, '#3a86ff'], [-1.9, '#ff5a5f'], [2.3, '#ffd23f']]) { rbox(0.6, 0.55, 0.6, pmat(cl), x, 2.38, -4.3, scene, 0.05); }
  const r = rng(golden ? 99 : 98), crowd = [];
  for (let i = 0; i < 16; i++) { const f = folk(r); scene.add(f.group); const ang = -0.2 + (i / 15) * 0.4; crowd.push({ f, x: -9 + (i % 8) * 2.55 + (r() - 0.5) * 0.5, z: -6.5 - Math.floor(i / 8) * 2.0 + (r() - 0.5) * 0.6, ph: r() * 6 }); }
  const gma = A(GRANDMA, scene), leo = A(ME, scene);
  const conf = confetti(scene, 220, 5, [18, 8]);
  return { scene, cam: c, gma, leo, crowd, bals, conf, n8, cake, bn };
}

// ======================= build sets =======================
const ST = streetSet(), CH = cityHallSet(), CL = classSet(), KI = kitchenSet(), PD = parkSet(false), PG = parkSet(true);

// streets: house fronts at x≈9.3 (right side); people on right sidewalk x≈5.5
function streetShot(fn) { return { scene: ST.scene, camera: ST.cam, update(t, d) { ST.reset(); fn(t, d, t / d, ST); } }; }
function crowdWalk(L, t, n = 6, zc = 0) { L.folks.slice(0, n).forEach((f, i) => { const dir = i % 2 ? -1 : 1, x = i % 2 ? 4.7 : 6.3; const z = zc - 14 + ((i * 5.3 + dir * t * 1.6) % 28 + 28) % 28; place(f, x, SW, z, dir > 0 ? 0 : Math.PI); f.walk(t * 5 + i, 0.55); }); }
// Leo's hat size over the story (scene index is 1-based)
function chHat(cs, p, L, t) {}

const S = [];
// 1 hook: Leo foreground, a man lies and his hat pops
S.push(streetShot((t, d, p, L) => {
  const f = L.folks[0], g2 = L.folks[1];
  place(L.leo, 5.0, SW, 8, -0.5); L.leo.setExpr(p > 0.8 ? 'surprised' : 'smile');
  place(f, 6.3, SW, 4.4, -1.0); talk(f, t, 'smile', p < 0.7); f.setHat(pop(p, 0.72, 1, 2.3));
  place(g2, 4.6, SW, 3.2, 0.9); g2.setExpr(p > 0.78 ? 'deadpan' : 'smile');
  look(L.cam, V(lerp(-0.6, 0.2, p), 4.6, lerp(15.5, 14.0, ease(p))), V(5.6, 3.3, 5.6));
}));
// 2 truth: his hat shrinks back
S.push(streetShot((t, d, p, L) => {
  const f = L.folks[0], g2 = L.folks[1];
  place(f, 6.3, SW, 4.4, -1.0); talk(f, t, p > 0.6 ? 'happy' : 'sad', p < 0.55); f.setHat(lerp(2.3, 1, easeOutBack(seg(p, 0.55, 0.7))));
  place(g2, 4.6, SW, 3.2, 0.9); g2.setExpr(p > 0.6 ? 'happy' : 'deadpan');
  look(L.cam, V(2.6, 4.6, 9.0), V(6.0, 3.9, 4.0));
}));
// 3 Dave and the meatloaf
S.push(streetShot((t, d, p, L) => {
  place(L.dave, 6.0, SW, -30.5, -1.2); talk(L.dave, t, 'happy', p < 0.75); L.dave.setHat(pop(p, 0.78, 1, 2.6));
  place(L.wife, 5.4, SW, -32.4, 0.4); L.wife.setExpr(p > 0.82 ? 'deadpan' : 'happy');
  L.wife.arms[0].rotation.x = -1.3; L.plate.visible = true; L.plate.position.set(5.85, 3.0, -31.6);
  look(L.cam, V(0.0, 4.4, lerp(-23.5, -24.5, p)), V(5.8, 3.3, -31.4));
}));
// 4 mayor at the podium
const chShot = fn => ({ scene: CH.scene, camera: CH.cam, update(t, d) { fn(t, d, t / d); } });
function chCrowd(t, cheer = false) { CH.crowd.forEach(({ f, x, z, ph }) => { place(f, x, 0.1, z, Math.PI); f.setHat(1); if (cheer) f.clap(t + ph); else idle(f, t, ph); }); }
S.push(chShot((t, d, p) => {
  chCrowd(t, true); CH.pod.visible = true;
  const m = CH.mayor; place(m, 0, 0.1, -4.6, 0); talk(m, t, 'happy', p < 0.8); m.setHat(pop(p, 0.84, 1.8, 3.0)); m.arms[1].rotation.z = 2.2 + 0.3 * Math.sin(t * 5);
  look(CH.cam, V(lerp(3.0, 2.0, p), 7.6, lerp(13, 11.5, ease(p))), V(0, 4.2, -4.6));
}));
// 5 mayor can't get through the door
S.push(chShot((t, d, p) => {
  chCrowd(t);
  const m = CH.mayor; m.setHat(3.0);
  CH.pod.visible = false;
  const z = lerp(-2.0, -5.7, ease(seg(p, 0, 0.45))) + (p > 0.5 ? 0.5 * easeOutBack(seg(p, 0.5, 0.62)) : 0);
  place(m, 0, lerp(0.1, 1.0, seg(z, -4.9, -5.7)), z, Math.PI); if (p < 0.45) m.walk(t * 6, 0.5); m.group.rotation.x = p > 0.5 && p < 0.62 ? -0.15 : 0;
  m.setExpr(p > 0.5 ? 'shock' : 'smile');
  look(CH.cam, V(6.5, 6.2, 4.5), V(0, 5.6, -5.5));
}));
CH.mayorFace = 0;
// 6 classroom: kids with tall hats
S.push({ scene: CL.scene, camera: CL.cam, update(t, d) {
  const p = t / d;
  CL.kids.forEach(({ k, x, z, h, ph }, i) => { place(k, x, 0, z, Math.PI); k.sit(0.42); k.setHat(i === 4 ? pop(p, 0.7, 1, 3.2) : h); k.setExpr(i === 4 ? (p < 0.7 ? 'talk' : 'shock') : (i % 3 ? 'smile' : 'deadpan')); if (i === 4 && p < 0.7) talk(k, t, 'smile'); k.arms[0].rotation.x = -1.2; k.arms[1].rotation.x = -1.2; });
  look(CL.cam, V(-8.6, lerp(7.8, 7.2, p), lerp(-0.5, 0.5, p)), V(0.5, 3.2, 5.2));
} });
// 7 Leo intro close-up
S.push(streetShot((t, d, p, L) => {
  crowdWalk(L, t, 4, -6);
  place(L.leo, 5.4, SW, -6, -1.35); L.leo.setExpr(p < 0.35 ? 'talk' : p < 0.7 ? (Math.floor(t * 7) % 2 ? 'talk' : 'smile') : 'wink');
  if (p < 0.3) L.leo.wave(t, 1);
  look(L.cam, V(lerp(0.6, 1.8, ease(p)), 4.0, lerp(-4.8, -5.4, p)), V(5.4, 3.55, -6.1));
}));
// 8 everyone calls me honest: people wave and give thumbs up
S.push(streetShot((t, d, p, L) => {
  place(L.leo, 5.4, SW, lerp(-14, -9, p), 0); L.leo.walk(t * 5, 0.55); L.leo.setExpr('happy');
  L.folks.slice(0, 6).forEach((f, i) => { const sd = i % 2; place(f, sd ? 7.5 : 3.4, sd ? SW : 0, -12 + Math.floor(i / 2) * 2.6, sd ? -Math.PI / 2 - 0.3 : Math.PI / 2 + 0.3); if (i % 3 === 1) f.wave(t + i, sd); else thumbs(f, sd ? 0 : 1, t); f.setExpr('happy'); });
  look(L.cam, V(5.0, 5.0, 2.0), V(5.4, 3.0, -10));
}));
// 9 until you need to keep a secret
S.push(streetShot((t, d, p, L) => {
  place(L.leo, 5.4, SW, -6, -1.4); L.leo.setExpr(p < 0.55 ? 'happy' : 'deadpan'); if (p > 0.6) { L.leo.head.rotation.y = 0.15; }
  look(L.cam, V(lerp(1.0, 1.5, p), 4.0, -5.0), V(5.4, 3.4, -6.0));
}));
// 10 Grandma Rose (kitchen, smiling, watering plants)
const kiShot = fn => ({ scene: KI.scene, camera: KI.cam, update(t, d) { KI.gma.reset(); KI.leo.reset(); KI.gma.group.visible = KI.leo.group.visible = false; KI.gma.setHat(1); KI.leo.setHat(1); fn(t, d, t / d); } });
S.push(kiShot((t, d, p) => {
  place(KI.gma, -3.4, 0, -2.4, 0.2); KI.gma.setExpr(Math.floor(t * 2) % 3 ? 'happy' : 'smile'); KI.gma.arms[1].rotation.x = -1.4;
  look(KI.cam, V(lerp(-0.6, -1.6, p), 4.0, 4.5), V(-3.4, 3.3, -2.4));
}));
// 11 the town plans a surprise party (park, day)
const pShot = (P, fn) => ({ scene: P.scene, camera: P.cam, update(t, d) { P.gma.reset(); P.leo.reset(); P.gma.group.visible = P.leo.group.visible = false; P.gma.setHat(1); P.leo.setHat(1); P.conf(-1); P.n8.visible = false; P.crowd.forEach(c => { c.f.reset(); c.f.setHat(1); c.f.group.visible = false; }); P.bn.visible = P.cake.visible = P.bals.visible = true; if (P.cam.fov !== 40) { P.cam.fov = 40; P.cam.updateProjectionMatrix(); } fn(t, d, t / d); } });
S.push(pShot(PD, (t, d, p) => {
  PD.crowd.forEach(({ f, x, z, ph }, i) => { place(f, x, 0, z + 1.5, i % 3 ? 0.4 * Math.sin(ph) : Math.PI * 0.5 * (x > 0 ? -1 : 1)); if (i % 4 === 0) { f.arms[1].rotation.x = -2.6; f.setExpr('talk'); } else talk(f, t + ph, 'happy', i % 3 === 1); });
  PD.crowd[0].f.arms[0].rotation.z = -2.7;
  look(PD.cam, V(lerp(-6, 6, ease(p)), 6.5, 10), V(0, 3, -5));
}));
// 12 keep her busy (street, Leo and grandma walking, folks hiding balloons behind)
S.push(streetShot((t, d, p, L) => {
  place(L.leo, 5.0, SW, lerp(-34, -26, p), 0); L.leo.walk(t * 5, 0.5); L.leo.setExpr(p > 0.6 ? 'determined' : 'talk');
  place(L.gma, 6.4, SW, lerp(-34.6, -26.6, p), 0); L.gma.walk(t * 4.6, 0.4); L.gma.setExpr('happy');
  const f = L.folks[2]; place(f, 7.6, SW, -21.5 + 0.0, Math.PI); f.setExpr('shock'); L.bal.visible = true; L.bal.position.set(8.4, SW, -21); f.arms[1].rotation.x = -2.2;
  look(L.cam, V(1.4, 4.6, lerp(-16, -15, p)), V(5.6, 3.1, lerp(-29, -25, p)));
}));
// 13 grandma looks over her glasses
S.push(kiShot((t, d, p) => {
  place(KI.gma, -3.2, 0, 1.2, Math.PI / 2); KI.gma.sit(0.0); KI.gma.group.position.y = 0.22; KI.gma.head.rotation.x = 0.22; KI.gma.setExpr('deadpan');
  place(KI.leo, 2.6, 0, 3.2, -1.05); KI.leo.setExpr('smile');
  look(KI.cam, V(lerp(1.5, 0.8, p), 4.0, 5.6), V(-2.6, 3.1, 1.2));
}));
// 14 "why is everyone acting so weird?"
S.push(kiShot((t, d, p) => {
  place(KI.gma, -3.2, 0, 1.2, Math.PI / 2); KI.gma.sit(0.0); KI.gma.group.position.y = 0.22; talk(KI.gma, t, 'confused'); KI.gma.head.rotation.z = -0.1;
  look(KI.cam, V(1.4, 4.0, 4.0), V(-3.0, 3.5, 1.2));
}));
// 15 I panicked: "I don't know" -> pop
S.push(kiShot((t, d, p) => {
  place(KI.leo, 2.6, 0, 3.2, -1.05); KI.leo.setExpr(p < 0.3 ? 'shock' : p < 0.82 ? (Math.floor(t * 7) % 2 ? 'talk' : 'deadpan') : 'surprised'); KI.leo.setHat(pop(p, 0.84, 1, 1.9));
  look(KI.cam, V(-0.6, 4.3, 6.5), V(2.6, 4.0, 3.2));
}));
// 16 hat shot up a whole foot
S.push(kiShot((t, d, p) => {
  place(KI.leo, 0.9, 0, 3.0, -0.6); KI.leo.setExpr('shock'); KI.leo.setHat(1.9 + 0.08 * Math.sin(t * 14) * (1 - p)); KI.leo.head.rotation.x = -0.25;
  place(KI.gma, -3.2, 0, 1.2, Math.PI / 2); KI.gma.sit(0); KI.gma.group.position.y = 0.22; KI.gma.setExpr('surprised');
  look(KI.cam, V(-1.1, 6.0, 18.5), V(-1.1, 4.4, 1.8));
}));
// 17 grandma squints: is your hat taller?
S.push(kiShot((t, d, p) => {
  place(KI.gma, -3.2, 0, 1.2, Math.PI / 2); KI.gma.sit(0); KI.gma.group.position.y = 0.22; talk(KI.gma, t, 'deadpan', p > 0.3); KI.gma.head.rotation.y = 0.1;
  look(KI.cam, V(lerp(1.0, 0.6, p), 3.9, 3.3), V(-3.0, 3.5, 1.2));
}));
// 18 "No," I said. Pop. Another foot.
S.push(kiShot((t, d, p) => {
  place(KI.leo, 2.6, 0, 3.2, -1.05); KI.leo.setExpr(p < 0.3 ? 'talk' : 'shock'); KI.leo.setHat(pop(p, 0.36, 1.9, 2.75));
  look(KI.cam, V(-1.2, 4.5, 8.5), V(2.6, 4.5, 3.2));
}));
// 19 ran out of the house
S.push(streetShot((t, d, p, L) => {
  const x = lerp(9.6, 5.6, ease(seg(p, 0, 0.5))), z = lerp(-45, -38, seg(p, 0.35, 1));
  place(L.leo, x, x > 7 ? 0.3 : SW, z, p < 0.4 ? -Math.PI / 2 : 0); L.leo.walk(t * 10, 0.9); L.leo.setExpr('shock'); L.leo.setHat(2.9 + 0.12 * Math.sin(t * 12));
  look(L.cam, V(0.8, 4.5, -33), V(6.6, 3.6, -42));
}));
// 20 kept lying: library -> pop
S.push(streetShot((t, d, p, L) => {
  const f = L.folks[3]; place(f, 6.5, SW, -9.5, -0.86); f.setExpr(p > 0.6 ? 'confused' : 'smile');
  place(L.leo, 5.0, SW, -8.2, -0.25); talk(L.leo, t, 'smile', p > 0.2 && p < 0.55); L.leo.setHat(pop(p, 0.56, 3.0, 3.9)); L.leo.arms[0].rotation.x = -0.6;
  look(L.cam, V(0.4, 4.8, -2.5), V(5.6, 4.6, -9));
}));
// 21 not a cake, never seen the balloons -> pop pop
S.push(streetShot((t, d, p, L) => {
  const a = L.folks[4], b = L.folks[5];
  place(a, 6.6, SW, -11.8, -0.4); a.arms[0].rotation.x = a.arms[1].rotation.x = -1.3; L.cake.visible = true; L.cake.position.set(6.4, 2.6, -10.6); a.setExpr('surprised');
  place(b, 7.2, SW, -14.0, -0.6); b.arms[1].rotation.x = -2.3; L.bal.visible = true; L.bal.position.set(7.8, 2.4, -13.4); b.setExpr('happy');
  place(L.leo, 4.8, SW, -8.6, -0.4); talk(L.leo, t, 'smile', p < 0.85); L.leo.setHat(p < 0.5 ? pop(p, 0.3, 3.9, 4.8) : pop(p, 0.75, 4.8, 5.8));
  look(L.cam, V(-0.5, 5.6, -3.5), V(4.6, 5.0, -10));
}));
// 22 taller than the bakery
S.push(streetShot((t, d, p, L) => {
  crowdWalk(L, t, 6, -15);
  place(L.leo, -5.4, SW, -12.2, Math.PI / 2); L.leo.setExpr('deadpan'); L.leo.setHat(9.5 + 0.15 * Math.sin(t * 3)); L.leo.group.rotation.y = Math.PI / 2 + 0.4;
  look(L.cam, V(lerp(2.5, 3.2, p), lerp(2.0, 3.2, p), lerp(-3, 0, ease(p))), V(-6.5, lerp(6.0, 7.0, p), -14));
}));
// 23 selfies and the mayor's thumbs up
S.push(streetShot((t, d, p, L) => {
  place(L.leo, 5.4, SW, -6, -1.3); L.leo.setExpr('cool'); L.leo.setHat(9.5);
  [6, 7].forEach((k, i) => { const f = L.folks[k]; place(f, 6.9 + i * 0.7, SW, -4.4 + i * 1.3, -2.2); selfie(f, 1); f.setExpr('happy'); });
  if (!L._ph) { L._ph = true; L.phones.push(phone(L.folks[6], 1), phone(L.folks[7], 1)); }
  L.phones.forEach(ph => ph.visible = true);
  place(L.mayor, 6.8, SW, -9.2, -0.9); L.mayor.setHat(3.0); thumbs(L.mayor, 1, t); L.mayor.setExpr(p > 0.5 ? 'wink' : 'happy');
  look(L.cam, V(-1.0, 6.5, 2.0), V(5.6, 6.0, -6.0));
}));
S[22].dom = (t, d) => ({ flash: Math.max(0, 1 - Math.abs(t / d - 0.32) * 18) * 0.8 });
// 24 walking grandma to the park (golden hour)
S.push(pShot(PG, (t, d, p) => {
  place(PG.leo, -0.6, 0, lerp(22, 14, p), Math.PI); PG.leo.walk(t * 5, 0.5); PG.leo.setHat(9.5); PG.leo.setExpr('smile');
  place(PG.gma, 0.8, 0, lerp(23.2, 15.2, p), Math.PI); PG.gma.walk(t * 4.5, 0.4); talk(PG.gma, t, 'happy', p > 0.5);
  PG.crowd.forEach(c => { c.f.group.visible = false; });
  look(PG.cam, V(4.8, 3.2, lerp(9, 5, p)), V(0, 4.5, lerp(18, 12, p)));
}));
// 25 "what's behind that giant hat?" (Leo stands in front of the party, blocking the view)
S.push(pShot(PG, (t, d, p) => {
  place(PG.leo, 0, 0, 3.0, Math.PI); PG.leo.setHat(9.5); PG.leo.setExpr('smile');
  place(PG.gma, 0.4, 0, 6.2, Math.PI); talk(PG.gma, t, 'confused');
  PG.crowd.forEach(({ f, x, z }) => { place(f, x * 0.35, 0, z + 2, 0); f.group.scale.setScalar(1); f.setExpr('smile'); f.sit(0.4); });
  PG.bn.visible = PG.cake.visible = PG.bals.visible = false; PG.crowd.forEach(c => c.f.group.visible = false);
  PG.cam.fov = 52; PG.cam.updateProjectionMatrix(); look(PG.cam, V(3.3, 4.0, 11.5), V(0.4, 5.2, 2.0));
}));
// 26 I stepped aside (silent)
S.push(pShot(PG, (t, d, p) => {
  place(PG.leo, lerp(0, 3.2, ease(seg(p, 0.1, 0.7))), 0, 3.0, Math.PI - 0.4); PG.leo.walk(t * 6, 0.4 * (p < 0.7)); PG.leo.setHat(9.5); PG.leo.setExpr('wink');
  place(PG.gma, 0.4, 0, 6.2, Math.PI); PG.gma.setExpr('confused');
  PG.crowd.forEach(({ f, x, z }) => { place(f, x * 0.35, 0, z + 2, 0); f.sit(0.4); f.setExpr('smile'); });
  PG.bn.visible = PG.cake.visible = PG.bals.visible = false; PG.crowd.forEach(c => c.f.group.visible = false);
  PG.cam.fov = 52; PG.cam.updateProjectionMatrix(); look(PG.cam, V(3.3, 4.0, 11.5), V(lerp(0.4, 1.8, p), 5.2, 2.0));
}));
// 27 SURPRISE!
S.push(pShot(PG, (t, d, p) => {
  PG.crowd.forEach(({ f, x, z, ph }) => { place(f, x, 0, z + 1.5, 0); f.cheer(t + ph); f.setExpr('happy'); });
  place(PG.leo, 3.2, 0, 3.0, 0.2); PG.leo.setHat(9.5); PG.leo.cheer(t); PG.leo.setExpr('happy');
  place(PG.gma, 0.4, 0, 6.2, Math.PI); PG.gma.setExpr('shock');
  PG.conf(t, 0, 0, -3);
  look(PG.cam, V(lerp(-3.8, -3.2, p), 4.8, lerp(12.5, 11, p)), V(0, 3.8, -4));
}));
S[26].dom = (t) => ({ flash: Math.max(0, 0.7 - t * 3), shake: Math.max(0, 6 - t * 12) });
// 28 the whole town: balloons, music, garden cake
S.push(pShot(PG, (t, d, p) => {
  PG.crowd.forEach(({ f, x, z, ph }, i) => { place(f, x, 0, z + 1.5, 0); if (i % 2) f.clap(t + ph); else f.cheer(t + ph); f.setExpr('happy'); });
  PG.conf(t + 2, 0, 0, -3);
  const a = ease(p);
  look(PG.cam, V(lerp(-7, 3, a), lerp(6.5, 5.2, a), lerp(6, 4, a)), V(lerp(-4, 0, a), lerp(4, 3, a), -4.5));
}));
// 29 grandma cried, laughed, hugged me
S.push(pShot(PG, (t, d, p) => {
  PG.crowd.forEach(({ f, x, z, ph }) => { place(f, x, 0, z + 1.5, 0); f.clap(t + ph); f.setExpr('happy'); });
  const close = ease(seg(p, 0.6, 0.82));
  place(PG.gma, 0.2, 0, 1.6, lerp(0, 0.7, close)); PG.gma.setExpr(p < 0.33 ? 'teary' : p < 0.6 ? 'happy' : 'smile');
  if (p < 0.33) { PG.gma.arms[0].rotation.x = PG.gma.arms[1].rotation.x = -2.3; PG.gma.arms[0].rotation.z = 0.5; PG.gma.arms[1].rotation.z = -0.5; }
  else if (p < 0.6) { PG.gma.group.position.y += Math.abs(Math.sin(t * 9)) * 0.12; PG.gma.head.rotation.x = -0.2; }
  else hug(PG.gma);
  place(PG.leo, lerp(3.4, 1.55, close), 0, lerp(2.6, 2.1, close), lerp(-0.6, -1.0, close)); PG.leo.setHat(9.5); PG.leo.setExpr(p > 0.6 ? 'happy' : 'smile'); if (p > 0.6) hug(PG.leo);
  look(PG.cam, V(lerp(1.6, 1.2, p), 4.4, lerp(10.5, 9.0, ease(p))), V(1.1, 3.9, 1.8));
}));
// 30 you lied to me all week? Yes. -> hat shrinks back
S.push(pShot(PG, (t, d, p) => {
  PG.crowd.forEach(({ f, x, z, ph }) => { place(f, x, 0, z + 1.5, 0); f.setExpr('smile'); idle(f, t, ph); });
  place(PG.gma, 0.4, 0, 1.6, Math.PI); talk(PG.gma, t, 'smile', p < 0.4);
  place(PG.leo, 1.0, 0, -0.6, 0.15); talk(PG.leo, t, 'smile', p > 0.45 && p < 0.6); if (p > 0.85) PG.leo.setExpr('happy');
  PG.leo.setHat(p < 0.82 ? 9.5 : lerp(9.5, 1, easeOutBack(seg(p, 0.82, 0.95))));
  look(PG.cam, V(lerp(5.5, 4.0, p), 5.5, 6.5), V(0.8, lerp(5.5, 3.6, seg(p, 0.8, 1)), -0.2));
}));
// 31 did you already know?
S.push(pShot(PG, (t, d, p) => {
  place(PG.leo, 1.0, 0, -0.6, 0.15); talk(PG.leo, t, 'confused');
  place(PG.gma, 0.4, 0, 1.6, Math.PI);  PG.gma.setExpr('smile');
  look(PG.cam, V(-3.5, 4.0, 2.2), V(1.0, 3.6, -0.6));
}));
// 32 she just smiled: "I had no idea."
S.push(pShot(PG, (t, d, p) => {
  place(PG.gma, 0.4, 0, 1.6, Math.PI); PG.gma.setExpr(p < 0.4 ? 'smile' : (Math.floor(t * 7) % 2 ? 'talk' : 'happy')); if (p > 0.9) PG.gma.setExpr('wink');
  place(PG.leo, 1.0, 0, -0.6, 0.15); PG.leo.setExpr('smile');
  look(PG.cam, V(3.2, 4.0, -2.0), V(0.4, 3.5, 1.6));
}));
// 33 pop: her hat shoots up. best birthday ever.
S.push(pShot(PG, (t, d, p) => {
  PG.crowd.forEach(({ f, x, z, ph }) => { place(f, x, 0, z + 1.5, 0); f.cheer(t + ph); f.setExpr('happy'); });
  place(PG.gma, 0.4, 0, 1.6, 0.3); PG.gma.setExpr('wink'); PG.gma.setHat(pop(p, 0.05, 1, 4.2, 0.15));
  place(PG.leo, 1.6, 0, -0.4, 0.4); PG.leo.setExpr('happy'); PG.leo.head.rotation.x = -0.2;
  PG.conf(t + 4, 0, 0, -1);
  look(PG.cam, V(lerp(2.5, 3.5, p), lerp(4.4, 6.5, p), lerp(6.5, 11, ease(p))), V(0.8, lerp(4.8, 4.4, p), 0.5));
}));

for (const sc of S) { const up = sc.update; sc.update = (t, d) => { up(t, d); const k = (sc.push ?? 0.06) * (t / d), c = sc.camera, f = new THREE.Vector3(); c.getWorldDirection(f); c.position.addScaledVector(f, k * 10); }; }
export const scenes = S;
