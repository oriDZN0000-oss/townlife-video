// In this town, when you do something amazing, everyone chants your name  (v5 engine demo: new cast look, ambience, crowd chant)
import * as K from './townkit.js';
const { THREE, V, lerp, ease, seg, place, talk, idle, SW, look, rbox, pmat, mat } = K;
const BEAT = 0.6;

// ---------- helpers ----------
function makeBalloon(set, color = '#e53935') {
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 14), mat(color, { roughness: 0.2 })); b.scale.y = 1.2; b.position.y = 1.7; b.castShadow = true; g.add(b);
  const s = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.6, 0.025), mat('#ffffff')); s.position.y = 0.6; g.add(s); return set.prop(g);
}
function fountain(scene, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const stone = pmat('#e8e2d6'), water = new THREE.MeshPhysicalMaterial({ color: '#5cc8ff', roughness: 0.08, clearcoat: 1, transparent: false });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.7, 0.95, 48, 1, true), stone); ring.position.y = 0.47; ring.castShadow = true; g.add(ring);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.18, 10, 48), stone); rim.rotation.x = Math.PI / 2; rim.position.y = 0.95; g.add(rim);
  const w = new THREE.Mesh(new THREE.CircleGeometry(2.55, 48), water); w.rotation.x = -Math.PI / 2; w.position.y = 0.78; g.add(w);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2.4, 20), stone); col.position.set(0, 1.2, -1.2); g.add(col);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.5, 0.35, 28), stone); bowl.position.set(0, 2.45, -1.2); g.add(bowl);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 1.1, 10), new THREE.MeshBasicMaterial({ color: '#bfeaff', transparent: true, opacity: 0.85 })); jet.position.set(0, 3.1, -1.2); g.add(jet);
  return g;
}
function splash(set, n = 22) {
  const m = new THREE.MeshBasicMaterial({ color: '#bfeaff', transparent: true, opacity: 0.9 }), geo = new THREE.SphereGeometry(0.12, 8, 6), r = K.rng(5), drops = [];
  const g = new THREE.Group(); set.prop(g);
  for (let i = 0; i < n; i++) { const d = new THREE.Mesh(geo, m); d.userData = { a: r() * 6.28, v: 2 + r() * 3, u: 4 + r() * 4 }; g.add(d); drops.push(d); }
  g.burst = (k, x, y, z) => { g.visible = k > 0 && k < 1; g.position.set(x, y, z); for (const d of drops) { const u = d.userData, tt = k * 0.9; d.position.set(Math.cos(u.a) * u.v * tt, u.u * tt - 9 * tt * tt, Math.sin(u.a) * u.v * tt); } };
  return g;
}
function car(scene, x, z, color = '#3a86ff') {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  rbox(2.4, 1.0, 4.4, pmat(color), 0, 0.85, 0, g, 0.25); rbox(2.1, 0.9, 2.3, pmat(color), 0, 1.75, -0.2, g, 0.25);
  rbox(2.15, 0.6, 2.0, pmat('#a9dbff', { roughness: 0.1 }), 0, 1.8, -0.2, g, 0.15);
  for (const sx of [-1.1, 1.1]) for (const sz of [-1.4, 1.4]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 18), pmat('#222')); wh.rotation.z = Math.PI / 2; wh.position.set(sx, 0.45, sz); g.add(wh); }
  for (const sx of [-0.7, 0.7]) rbox(0.4, 0.25, 0.1, pmat('#fff6c4'), sx, 0.95, 2.2, g, 0.05);
  return g;
}
const S = [], shot = K.shot;

// ---------- sets ----------
const ST = K.street({ seed: 91, extras: 0 });
const maxS = ST.add(K.ME), joe = ST.cast('grandpa', 5120), fansS = ST.crowd(3301, 7), walkS = ST.crowd(4410, 4);
car(ST.scene, 2.2, -9.5, '#ff5a5f');
const board = new THREE.Group(); rbox(0.75, 0.08, 2.0, pmat('#2b2d42'), 0, 0.2, 0, board, 0.04); for (const z of [-0.65, 0.65]) for (const x of [-0.25, 0.25]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 10), pmat('#ffd23f')); w.rotation.z = Math.PI / 2; w.position.set(x, 0.08, z); board.add(w); } ST.prop(board);
const bigS = K.chantText(ST, 5);

const PK = K.parkSet({ extras: 12, seed: 812 });
const lily = PK.cast('kid_girl', 2207), mayor = PK.cast('mayor', 77), pup = K.dog(PK.scene, '#d39a4a', { collar: '#d84a3a' }); PK.prop(pup.group);
const bigP = K.chantText(PK, 5);

const CL = K.interior({ kind: 'class', extras: 8, seed: 515 }); CL.board('MATH TEST');
const maxC = CL.add(K.ME);
const test = K.signPlane('100', 1.3, 1.6, { bg: '#ffffff', fg: '#e53935', font: '900 300px "Arial Black", Arial' }); CL.prop(test);

const PL = K.plaza({ text: 'TOWN FAIR', color: '#f15bb5', extras: 16, seed: 2024 });
fountain(PL.scene, 0, 1.0);
const maxP = PL.add(K.ME), kid = PL.cast('little_bro', 6060), red = makeBalloon(PL), sp = splash(PL), bigM = K.chantText(PL, 6.5);
['#ff5a5f', '#ffd23f', '#3a86ff', '#06d6a0', '#f15bb5', '#8338ec'].forEach((c, i) => K.balloon(PL.scene, (i < 3 ? -9.5 : 9.5) + (i % 3 - 1) * 0.7, 6 + (i % 2) * 0.5, -5.5, c));
// crowd in a half circle behind the fountain, facing the camera
PL.crowdSpots = PL.extras.map((f, i) => { const a = -1.15 + (i % 8) * 0.33, rr = i < 8 ? 5.2 : 6.6; return { x: Math.sin(a) * rr * 1.25, z: 1.0 - Math.cos(a) * rr * 0.7 - (i < 8 ? 0 : 0.4) }; });
const crowdStill = (t, expr = 'smile') => PL.extras.forEach((f, i) => { const s = PL.crowdSpots[i]; place(f, s.x, 0, s.z, K.face([s.x, s.z], [0, 9])); f.setExpr(expr); idle(f, t, i); });

// ---------- shots ----------
// 1 hook: Max on the sidewalk
S.push(shot(ST, (t, d, p) => {
  place(maxS, 5.4, SW, -7, -0.25); talk(maxS, t); idle(maxS, t);
  walkS.forEach((f, i) => { const z = -16 + i * 3 + t * 1.3 * (i % 2 ? -1 : 1); place(f, i % 2 ? 4.4 : 6.6, SW, z - 4, i % 2 ? Math.PI : 0); f.walk(t * 6 + i, 0.55); });
  K.lens(ST, 46); K.orbit(ST.cam, V(5.2, 3.5, -7), lerp(9, 7.5, p), -25, 0.5);
}));
// 2 Lily found the mayor's dog
S.push(shot(PK, (t, d, p) => {
  place(lily, -0.6, 0, 1.0, 0.3); lily.setExpr('happy'); K.point(lily, 0, 0.2);
  place(mayor, 2.0, 0, 0.0, -0.5); mayor.setExpr(p > 0.4 ? 'happy' : 'surprised'); K.hands(mayor, -1.0);
  pup.group.visible = true; pup.group.position.set(-2.1, 0, 2.2); pup.group.rotation.y = 0.9; pup.pose(t, 0, 1);
  K.lens(PK, 46); K.orbit(PK.cam, V(0.0, 2.6, 0.8), 10, 10, 0.8);
}));
// 3 LILY! LILY! LILY!
S.push(shot(PK, (t, d, p) => {
  K.chantCrowd(PK, t, BEAT, [0, 12]);
  place(lily, 0, 0, 1.0, 0); lily.cheer(t); lily.setExpr('happy');
  place(mayor, 2.2, 0, 0.2, -0.3); K.pump(mayor, t, BEAT, 0.03);
  pup.group.visible = true; pup.group.position.set(-1.8, 0, 2.0); pup.group.rotation.y = 0.4; pup.pose(t, 0, 1);
  bigP.show(t, 'TOWN!', 0, 6.6, 0, BEAT);
  K.lens(PK, 52); K.orbit(PK.cam, V(0, 3.0, -1.5), 14, 0, 0.6);
}));
// 4 Grandpa Joe parked first try
S.push(shot(ST, (t, d, p) => {
  place(joe, 4.9, SW, -6.4, -1.2); joe.setExpr(p > 0.5 ? 'happy' : 'smile'); if (p > 0.5) K.thumbs(joe, 1, t); idle(joe, t);
  K.lens(ST, 46); K.orbit(ST.cam, V(3.8, 2.6, -8), 11, -55, 1.4);
}));
// 5 JOE! JOE! JOE!
S.push(shot(ST, (t, d, p) => {
  place(joe, 4.9, SW, -6.4, -1.2); joe.cheer(t); joe.setExpr('happy');
  fansS.forEach((f, i) => { place(f, i % 2 ? 6.6 : 5.6, SW, -11.5 + i * 1.5, -1.4); K.pump(f, t, BEAT, (i % 3) * 0.02); });
  bigS.show(t, 'TOWN!', 5.2, 6.3, -7.5, BEAT);
  K.lens(ST, 50); K.orbit(ST.cam, V(4.5, 3.0, -8), 12.5, -62, 1.0);
}));
// 6 I'm Max. Zero chants.
S.push(shot(ST, (t, d, p) => {
  place(maxS, 5.4, SW, -7, -0.6); talk(maxS, t, p > 0.7 ? 'deadpan' : 'smile', p < 0.85);
  bigS.visible = p > 0.72; bigS.set('0', '#ff4d4d'); bigS.position.set(6.9, 3.9, -7.6); bigS.scale.set(2.6, 0.81, 1);
  K.lens(ST, 44); K.orbit(ST.cam, V(5.3, 3.4, -7), 6.2, -35, 0.3);
}));
// 7 kickflip, nobody looked
S.push(shot(ST, (t, d, p) => {
  const z = lerp(-3, -11, p), air = Math.sin(Math.PI * seg(p, 0.3, 0.6));
  place(maxS, 5.5, SW + 0.25 + air * 1.2, z, -2.3); maxS.setExpr(p > 0.65 ? 'deadpan' : 'happy'); if (air > 0) maxS.cheer(t);
  board.visible = true; board.position.set(5.5, SW + air * 0.9, z); board.rotation.set(0, 0, seg(p, 0.3, 0.6) * Math.PI * 2);
  walkS.forEach((f, i) => { place(f, i % 2 ? 4.5 : 6.6, SW, -16 - i * 2.2 - t * 1.2, Math.PI); f.walk(t * 6 + i, 0.55); });
  K.lens(ST, 52); K.orbit(ST.cam, V(5.5, 3.0 + air * 1.0, z), 10.5, -70, 0.4);
}));
// 8 a hundred on the math test, silence
S.push(shot(CL, (t, d, p) => {
  CL.extras.forEach((k, i) => { const s = CL.desks[[0, 2, 3, 5, 6, 7, 8][i]]; if (!s) { k.group.visible = false; return; } place(k, s.x, 0.25, s.z + 0.1, Math.PI); k.sit(0.45); k.setExpr('deadpan'); idle(k, t, i); });
  const s = CL.desks[4]; place(maxC, s.x, 0.25, s.z + 0.1, Math.PI); maxC.sit(0.45); maxC.setExpr(p > 0.6 ? 'deadpan' : 'happy'); K.hands(maxC, -2.3);
  test.visible = true; test.position.set(s.x, 5.75, s.z - 0.5); test.rotation.y = Math.PI;
  K.lens(CL, 48); K.orbit(CL.cam, V(0, 4.2, 5.0), 8.6, 180, 0.8);
}));
// 9 the whole town at the fair
S.push(shot(PL, (t, d, p) => {
  crowdStill(t);
  place(maxP, lerp(5.5, 3.2, p), 0, 6.0, -0.9); maxP.walk(t * 6, 0.5); maxP.setExpr('smile');
  place(kid, -2.6, 0, 4.6, 0.3); kid.setExpr('happy'); red.visible = true; red.position.set(-2.6 + 0.45, 1.3 * kid.baseScale || 1.3, 4.9);
  K.lens(PL, 52); K.orbit(PL.cam, V(0, 3.2, 0), lerp(18, 16, p), 8, 3.0);
}));
// 10 the kid lets go of the red balloon
S.push(shot(PL, (t, d, p) => {
  place(kid, -2.6, 0, 4.6, 0.3); kid.setExpr(p > 0.35 ? 'shock' : 'happy'); K.point(kid, 1, p > 0.35 ? 0.9 : 0);
  const up = ease(seg(p, 0.25, 1)); red.visible = true; red.position.set(-2.1 + up * 0.6, 1.3 + up * 4.5, 4.9);
  K.lens(PL, 46); K.orbit(PL.cam, V(-2.3, 3.6 + up * 1.5, 4.6), 7.5, 15, 0.2);
}));
// 11 I jumped, caught the string, landed in the fountain
S.push(shot(PL, (t, d, p) => {
  crowdStill(t, p > 0.75 ? 'surprised' : 'smile');
  const j = seg(p, 0.15, 0.72), x = lerp(3.6, 1.0, j), z = lerp(5.2, 1.6, j), y = Math.sin(Math.PI * j) * 3.2;
  place(maxP, x, Math.max(0, y), z, -0.6); if (j > 0 && j < 1) { maxP.arms[1].rotation.x = -3.0; maxP.setExpr('determined'); } else if (p >= 0.72) { maxP.setExpr('shock'); K.hands(maxP, -0.8); } else maxP.walk(t * 10, 0.8);
  red.visible = true; red.position.set(p < 0.5 ? -1.0 + p * 4 : x + 0.35, p < 0.5 ? 6.0 : Math.max(2.6, y + 2.5), p < 0.5 ? 4.5 - p * 4 : z);
  sp.burst(seg(p, 0.72, 0.98), 1.0, 0.8, 1.6);
  K.lens(PL, 52); K.orbit(PL.cam, V(1.8, 2.8, 2.8), 12, 25, 1.5);
}));
// 12 everyone stared
S.push(shot(PL, (t, d, p) => {
  crowdStill(t, 'surprised');
  place(maxP, 1.0, 0, 1.6, 0); maxP.setExpr('deadpan'); K.hands(maxP, -0.4); maxP.arms[1].rotation.x = -2.2;
  red.visible = true; red.position.set(1.4, 2.7, 1.8);
  K.lens(PL, 50); K.orbit(PL.cam, V(0.6, 3.2, -0.5), lerp(13, 11.5, p), -6, 1.2);
}));
// 13 the kid smiled and shouted
S.push(shot(PL, (t, d, p) => {
  place(kid, 3.4, 0, 4.6, -0.8); talk(kid, t, 'happy', p > 0.45); if (p > 0.55) K.pump(kid, t, 0.6);
  place(maxP, 1.0, 0, 1.6, 0.6); maxP.setExpr('surprised');
  K.lens(PL, 46); K.orbit(PL.cam, V(3.0, 2.6, 4.2), 6.5, -40, 0.4);
}));
// 14 MAX! MAX! MAX!
S.push(shot(PL, (t, d, p) => {
  K.chantCrowd(PL, t, BEAT, [0, 9]);
  place(maxP, 1.0, 0, 1.6, 0); maxP.cheer(t); maxP.setExpr('happy');
  place(kid, 3.4, 0, 4.4, -0.5); K.pump(kid, t, BEAT); red.visible = true; red.position.set(1.5, 3.0 + 0.2 * Math.sin(t * 3), 1.8);
  bigM.show(t, 'TOWN!', 1.0, 7.2, 0.5, BEAT);
  K.lens(PL, 52); K.orbit(PL.cam, V(0.8, 3.4, 0), lerp(15, 13, p), 0, 0.2);
}));
// 15 totally worth getting wet
S.push(shot(PL, (t, d, p) => {
  K.chantCrowd(PL, t * 0.6, BEAT * 1.6, [0, 9]);
  place(maxP, 1.0, 0, 1.6, 0.15); talk(maxP, t, p > 0.6 ? 'wink' : 'happy', p < 0.6); K.thumbs(maxP, 1, t);
  red.visible = true; red.position.set(2.5, 3.4 + 0.2 * Math.sin(t * 3), 1.4);
  K.lens(PL, 44); K.orbit(PL.cam, V(1.0, 3.6, 1.6), 6.4, 8, 0.3);
}, { push: 0 }));

export const scenes = K.finish(S);
