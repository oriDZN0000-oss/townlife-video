// Ep 16: when you're lonely, an empty chair follows you
import * as K from './townkit.js';
const { THREE, V, lerp, ease, seg, place, talk, idle, SW, rbox, pmat } = K;
const BEAT = 0.6, S = [], shot = K.shot, PI = Math.PI;

// ---------- chairs ----------
const PARTS = [[1.5, 0.16, 1.4, 0, 1.0, 0], [0.17, 1.0, 0.17, -0.62, 0.5, 0.56], [0.17, 1.0, 0.17, 0.62, 0.5, 0.56], [0.17, 2.75, 0.17, -0.62, 1.38, -0.6], [0.17, 2.75, 0.17, 0.62, 1.38, -0.6], [1.45, 0.42, 0.14, 0, 2.5, -0.6], [1.2, 0.28, 0.12, 0, 1.75, -0.6]];
function chair(set, color, cushion) { const g = new THREE.Group(), m = pmat(color); PARTS.forEach(p => rbox(p[0], p[1], p[2], m, p[3], p[4], p[5], g, 0.05)); if (cushion) rbox(1.2, 0.12, 1.1, pmat(cushion), 0, 1.12, 0.02, g, 0.05);
  g.at = (x, y, z, ry = 0, k = 1) => { g.visible = k > 0.01; g.position.set(x, y, z); g.rotation.set(0, ry, 0); g.scale.setScalar(Math.max(k, 0.01)); return g; };
  g.hop = (t, sp = 9) => { g.position.y += 0.28 * Math.abs(Math.sin(t * sp)); g.rotation.z = 0.13 * Math.sin(t * sp); return g; };
  return set.prop(g); }
const mine = set => chair(set, '#8b3dff', '#FFC21A');
// Toby's hoard: instanced, vanishes from the top with `gone` 0..1
function pile(set) {
  const r = K.rng(16), list = [];
  const col = (x, z, n) => { for (let i = 0; i < n; i++) list.push({ x: x + (r() - 0.5) * 0.35, y: i * 1.72, z: z + (r() - 0.5) * 0.3, ry: (r() - 0.5) * 0.9 + (i % 3 === 2 ? PI : 0), rz: i ? (r() - 0.5) * 0.16 : 0 }); };
  for (let i = 0; i < 10; i++) col(-8.1 + i * 1.8, -3.0, 5); for (let i = 0; i < 10; i++) col(-8.1 + i * 1.8, -1.2, i > 2 && i < 7 ? 3 : 4);
  for (const s of [-1, 1]) for (const [x, z, n] of [[4.0, 0.7, 3], [5.8, 0.7, 4], [4.9, 2.5, 2], [6.7, 2.5, 4], [5.6, 4.3, 2], [7.4, 4.3, 3]]) col(s * x, z, n);
  const rank = list.map((c, i) => [c.y * 0.35 + r() * 7, i]).sort((a, b) => b[0] - a[0]); rank.forEach((q, k) => { list[q[1]].o = k / list.length; });
  const g = new THREE.Group(), o = new THREE.Object3D(), tmp = new THREE.Matrix4(), mats = ['#ff7a2f'].map(c => pmat(c));
  const ims = PARTS.map(p => { const m = rbox(p[0], p[1], p[2], mats[0], 0, 0, 0, g, 0.05), im = new THREE.InstancedMesh(m.geometry, mats[0], list.length); g.remove(m); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im; });
  g.draw = (gone = 0, shake = 0) => { g.visible = true; list.forEach((c, i) => { const k = 1 - seg(gone, c.o * 0.94, c.o * 0.94 + 0.06); o.position.set(c.x + shake * 0.05 * Math.sin(i * 7 + shake * 40), c.y, c.z); o.rotation.set(0, c.ry, c.rz); o.scale.setScalar(Math.max(k, 0.0001)); o.updateMatrix(); PARTS.forEach((p, j) => { tmp.makeTranslation(p[3], p[4], p[5]); tmp.premultiply(o.matrix); ims[j].setMatrixAt(i, tmp); }); }); ims.forEach(im => { im.instanceMatrix.needsUpdate = true; }); };
  return set.prop(g);
}
// puff of stars when a chair disappears
function puff(set, n = 9) { const g = new THREE.Group(), a = []; for (let i = 0; i < n; i++) { const s = K.emoji(i % 3 ? '✨' : '💨', 1); g.add(s); a.push(s); } set.prop(g);
  g.show = (k, x, y, z, R = 1.7) => { g.visible = k > 0 && k < 1; g.position.set(x, y, z); a.forEach((s, i) => { const q = i / n * PI * 2, e = 1 - (1 - k) ** 3; s.position.set(Math.cos(q) * R * e, Math.sin(q) * R * e * 0.8, 0.4); s.scale.setScalar(1.1 * (1 - k * k)); }); }; return g; }
function backpack(set) { const g = new THREE.Group(); rbox(1.1, 1.3, 0.55, pmat('#e53935'), 0, 0, 0, g, 0.16); rbox(0.8, 0.5, 0.2, pmat('#b3262a'), 0, -0.25, 0.34, g, 0.08); rbox(0.4, 0.12, 0.12, pmat('#b3262a'), 0, 0.72, 0, g, 0.04); return set.prop(g); }
function door(set, color, x = 0, z = -3.75) { // frame in the back wall; returns the hinge
  rbox(3.5, 6.2, 0.2, pmat('#ffffff'), x, 3.1, z - 0.1, set.scene, 0.05); const dark = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 5.75), new THREE.MeshBasicMaterial({ color: '#1b1230' })); dark.position.set(x, 2.95, z + 0.02); set.scene.add(dark);
  const h = new THREE.Group(); h.position.set(x - 1.45, 0, z + 0.12); set.scene.add(h); rbox(2.9, 5.75, 0.18, pmat(color), 1.45, 2.95, 0, h, 0.04); rbox(0.24, 0.24, 0.3, pmat('#ffd23f'), 2.6, 2.8, 0.2, h, 0.08); for (const y of [1.7, 4.2]) rbox(1.9, 1.7, 0.08, pmat(color, {}), 1.45, y, 0.1, h, 0.04); return h; }
const onChair = (av, x, z, ry = 0, y0 = 0) => { place(av, x, 0.25 + y0, z, ry); av.sit(0.45); return av; };
const onFloor = (av, x, z, ry = 0, y0 = 0, k = 1) => { place(av, x, 0.25 - 1.02 * k + y0, z, ry); av.sit(0.45); return av; };

// ---------- sets ----------
const TOBY = 4941, TLOOK = { shirt: '#12b5a6', cap: '#e53935', pants: '#2b3f73' }, KIDS = ['kid_girl', 'kid_boy', 'nerd', 'gamer', 'skater', 'kid_girl'];
const ST = K.street({ seed: 29, extras: 0 });
const lia = ST.add(K.ME), tobS = ST.cast('bff', TOBY, TLOOK), mail = ST.cast('mailman', 3952), gran = ST.cast('grandma', 1204), nb = ST.cast('neighbor', 771), walk = ST.crowd(914, 4);
const cS = mine(ST), cMail = chair(ST, '#3a86ff'), cGran = chair(ST, '#f15bb5'), cOr = chair(ST, '#ff7a2f'), pS = puff(ST), bagS = backpack(ST);
const boxes = new THREE.Group(); [[0, 0, 1.2, '#d9a066'], [0.1, 0.85, 1.0, '#e8b873'], [-0.08, 1.6, 0.8, '#c98b55']].forEach(([x, y, w, c]) => { rbox(w, 0.8, w * 0.9, pmat(c), x, y + 0.4, 0, boxes, 0.05); rbox(0.16, 0.82, w * 0.92, pmat('#fff3c4'), x, y + 0.4, 0, boxes, 0.02); }); ST.prop(boxes);
const bench = new THREE.Group(); rbox(1.5, 0.2, 3.0, pmat('#a8743f'), 0, 1.0, 0, bench, 0.05); rbox(0.18, 1.2, 3.0, pmat('#a8743f'), 0.75, 1.9, 0, bench, 0.05); for (const z of [-1.2, 1.2]) rbox(1.2, 1.0, 0.2, pmat('#555'), 0, 0.5, z, bench, 0.04); ST.prop(bench);

const CL = K.interior({ kind: 'class', extras: 0, seed: 12 }); CL.board('ROOM 12');
const desks = CL.scene.children.filter(m => m.isMesh && m.position.z > 0 && m.position.z < 12 && (Math.abs(m.position.y - 1.9) < 0.01 || Math.abs(m.position.y - 1.05) < 0.01));
const showDesks = v => desks.forEach(m => { m.visible = v; });
const prin = CL.cast('principal', 3588), tobC = CL.cast('bff', TOBY, TLOOK), liaC = CL.add(K.ME), kidsC = CL.crowd(88, 6, KIDS), cC = mine(CL), cP = [0, 1, 2, 3].map(() => chair(CL, '#8b5a3c', '#c0392b')), ha = [0, 1, 2, 3].map(i => CL.prop(K.sprite('HA!', i % 2 ? '#FFC21A' : '#ffffff', 2.6)));

const HW = K.interior({ kind: 'hall', extras: 0, seed: 5, wall: '#bfe8df', side: '#a9dcd1', floor: '#d8d2c6' });
const hw = door(HW, '#4aa3df'), liaH = HW.add(K.ME), cH = mine(HW); { const s = K.signPlane('BATHROOM', 3.2, 0.75, { bg: '#1E1036', fg: '#ffffff' }); s.position.set(0, 6.75, -3.7); HW.scene.add(s); for (let i = 0; i < 4; i++) { const x = 3.1 + i * 1.5; rbox(1.4, 5.4, 0.9, pmat(i % 2 ? '#ffb400' : '#ff8c42'), x, 2.7, -3.5, HW.scene, 0.05); rbox(0.12, 0.5, 0.1, pmat('#555'), x + 0.45, 2.9, -3.0, HW.scene, 0.02); } }

const PO = K.interior({ kind: 'porch', extras: 0, seed: 6, wall: '#7fb5e6', side: '#7fb5e6', floor: '#b98a5e' });
const po = door(PO, '#e2574c'), liaO = PO.add(K.ME), cO = mine(PO), bagO = backpack(PO); for (let i = 0; i < 15; i++) if (i) rbox(30, 0.06, 0.1, pmat('#6aa3d8'), 0, i * 0.62, -3.97, PO.scene, 0.01); rbox(5, 4, 0.2, pmat('#7fb5e6'), -4.5, 4.4, -3.75, PO.scene, 0.02);
rbox(3, 0.08, 1.5, pmat('#7d5a3c'), 0, 0.05, -2.4, PO.scene, 0.02); for (const x of [-2.7, 2.7]) { rbox(0.9, 0.9, 0.9, pmat('#d9774b'), x, 0.45, -3, PO.scene, 0.08); rbox(1.2, 1.3, 1.2, pmat('#4fae4a'), x, 1.5, -3, PO.scene, 0.3); } { const s = K.signPlane('12', 0.9, 0.8, { bg: '#ffffff', fg: '#1E1036', font: '900 620px "Arial Black", Arial' }); s.position.set(2.4, 4.3, -3.7); PO.scene.add(s); }

const TR = K.interior({ kind: 'toby', extras: 0, seed: 7, wall: '#a9b8f5', side: '#98a9ee', floor: '#c98b55' });
const tob = TR.cast('bff', TOBY, TLOOK), li = TR.add(K.ME), kids = TR.crowd(88, 6, KIDS), heap = pile(TR), cT = mine(TR), cA = chair(TR, '#ff7a2f'), pT = puff(TR), pT2 = puff(TR, 12), bagT = backpack(TR), bigT = K.chantText(TR, 5.6), conf = K.confetti(TR.scene, 140, 5, [12, 7]);
const T = (fn, o) => S.push(shot(TR, (t, d, p) => { conf(0); fn(t, d, p); }, o));

// 1 hook
S.push(shot(ST, (t, d, p) => {
  const z = -13 + t * 1.9; place(lia, 4.75, SW, z, 0); lia.walk(t * 6, 0.5); lia.setExpr(p > 0.55 ? 'deadpan' : 'sad'); lia.head.rotation.y = p > 0.55 ? -0.2 : 0.6 * seg(p, 0.05, 0.2);
  cS.at(6.85, SW, z - 0.7, -0.1).hop(t, 10);
  K.lens(ST, 48); K.orbit(ST.cam, V(5.75, 2.9, z - 0.3), 9.8, -14, 0.7);
}));
// 2 mailman
S.push(shot(ST, (t, d, p) => {
  place(mail, 4.7, SW, -7, -0.3); mail.setExpr(p > 0.5 ? 'wink' : 'smile'); K.thumbs(mail, 0, t); idle(mail, t);
  cMail.at(6.8, SW, -7.1, -0.4).hop(t, 8); boxes.visible = true; boxes.position.set(6.8, cMail.position.y + 1.08, -7.1); boxes.rotation.set(0, -0.4, cMail.rotation.z * 1.3);
  K.lens(ST, 48); K.orbit(ST.cam, V(5.75, 3.0, -7), 9.6, -20, 0.6);
}));
// 3 principal, four chairs
S.push(shot(CL, (t, d, p) => {
  showDesks(false); place(prin, 0, 0, -2.0, 0); talk(prin, t, p > 0.6 ? 'deadpan' : 'smile', p < 0.85); K.hands(prin, -0.5);
  [[-1.9, -1.2], [1.9, -1.2], [-2.0, -3.0], [2.0, -3.0]].forEach(([x, z], i) => cP[i].at(x, 0, z, x > 0 ? -0.5 : 0.5, K.pop(p, 0.08 + i * 0.09, 0, 1, 0.12)).hop(t + i * 0.3, 5));
  K.lens(CL, 50); K.orbit(CL.cam, V(0, 2.9, -1.8), 10.6, 4, 1.6);
}));
// 4 sit in it: it disappears
S.push(shot(ST, (t, d, p) => {
  const g = p > 0.68, k = seg(p, 0.68, 0.95); place(gran, 4.6, SW, -7, 0.5); gran.setExpr(g ? 'happy' : 'surprised'); gran.head.rotation.y = 0.3; if (g) K.hands(gran, -1.2);
  if (g) { place(nb, 6.8, SW, -6.8, -0.35); nb.setExpr('surprised'); K.shrug(nb); } else if (p > 0.35) { onChair(nb, 6.8, -6.8, -0.35, SW); nb.setExpr('smile'); } else { place(nb, 6.8, SW, lerp(-4.6, -5.4, p / 0.35), -0.35); nb.setExpr('smile'); nb.group.position.x -= 0.3; }
  if (!g) cGran.at(6.8, SW, -6.9, -0.35); pS.show(k, 6.7, 1.8, -6.2);
  K.lens(ST, 48); K.orbit(ST.cam, V(5.75, 2.9, -7), 9.8, -16, 0.7);
}));
// 5 I'm Liam
S.push(shot(ST, (t, d, p) => {
  const c = p > 0.68; place(lia, 4.75, SW, -7, -0.1); talk(lia, t, c ? 'deadpan' : 'smile', p < 0.94); if (c) { lia.arms[1].rotation.z = 1.35; } else idle(lia, t);
  cS.at(lerp(9, 6.95, K.easeOutBack(seg(p, 0.6, 0.78))), SW, -7.1, -0.35, c || p > 0.6 ? 1 : 0); if (p < 0.78) cS.hop(t, 12); else cS.rotation.z = 0.06 * Math.sin(t * 8);
  K.lens(ST, 46); const k = ease(seg(p, 0.55, 0.72)); K.orbit(ST.cam, V(lerp(4.75, 5.75, k), lerp(3.5, 3.0, k), -7), lerp(7.6, 9.8, k), -16, 0.5);
}));
// 6 to school
S.push(shot(ST, (t, d, p) => {
  const z = -12 + t * 5; place(lia, 5.4, SW, z, 0); K.run(lia, t); lia.setExpr('shock'); cS.at(5.9, SW, z - 2.7, 0).hop(t, 15); cS.rotation.x = 0.15;
  K.lens(ST, 50); K.orbit(ST.cam, V(5.5, 2.8, z - 0.8), 9.4, -38, 0.7);
}));
// 7 bathroom
S.push(shot(HW, (t, d, p) => {
  const o = ease(seg(p, 0.35, 0.6)); hw.rotation.y = -1.75 * o; if (o > 0.05) { place(liaH, 0.15, 0, -2.9, 0.15); liaH.setExpr(p > 0.68 ? 'deadpan' : 'smile'); liaH.head.rotation.y = 0.5 * seg(p, 0.6, 0.72); }
  cH.at(2.6, 0, -1.7, -0.45); cH.rotation.z = 0.07 * Math.sin(t * 9);
  K.lens(HW, 50); K.orbit(HW.cam, V(1.1, 3.3, -2.8), 11, 4, 0.5);
}));
// 8 Toby, no chair
S.push(shot(CL, (t, d, p) => {
  showDesks(false); place(tobC, 0, 0, -2.0, 0); const nc = p > 0.68; tobC.setExpr(nc ? 'wink' : Math.floor(t * 7) % 2 ? 'happy' : 'talk'); if (nc) K.shrug(tobC); else { tobC.arms[0].rotation.z = -1.5 - 0.5 * Math.sin(t * 8); tobC.arms[1].rotation.z = 1.5 - 0.5 * Math.sin(t * 8); tobC.group.position.y += 0.2 * Math.abs(Math.sin(t * 7)); }
  K.lens(CL, 46); K.orbit(CL.cam, V(0, 3.1, -2), lerp(9.8, 8.2, p), lerp(-10, 8, p), 0.5);
}));
// 9 is your chair single?
S.push(shot(CL, (t, d, p) => {
  showDesks(false); place(tobC, -1.15, 0, -2.0, 0.35); talk(tobC, t, 'happy', p < 0.85); K.point(tobC, 0, 0.05); tobC.arms[0].rotation.z = 0.5; tobC.head.rotation.y = 0.35;
  cC.at(1.4, 0, -1.6, -0.5); cC.rotation.z = 0.1 * Math.sin(t * 10);
  K.lens(CL, 46); K.orbit(CL.cam, V(0.15, 3.0, -2), 10.6, 4, 0.5);
}));
const audience = (t, expr) => { [[-1.95, 6.9], [1.95, 6.9], [-3.6, 8.2], [3.6, 8.2], [0, 9.4], [-1.9, 9.6]].forEach(([x, z], i) => { const k = kidsC[i]; place(k, x, 0, z, PI); k.setExpr(expr); k.group.rotation.z = 0.06 * Math.sin(t * 11 + i * 2); k.head.rotation.x = -0.18 - 0.12 * Math.sin(t * 13 + i); }); };
// 10 everybody laughed
S.push(shot(CL, (t, d, p) => {
  showDesks(true); audience(t, 'happy'); onChair(liaC, 0, 5.1, PI); liaC.setExpr(p > 0.45 ? 'happy' : 'deadpan'); if (p > 0.45) liaC.head.rotation.x = -0.1 - 0.08 * Math.sin(t * 13);
  ha.forEach((h, i) => { const u = (t * 1.1 + i * 0.27) % 1; h.visible = true; h.position.set([-1.5, 1.6, -0.4, 1.0][i], 5.6 + u * 1.6, 6); h.material.opacity = 1 - u; });
  CL.cam.position.set(0, 4.6, -3.3); CL.cam.lookAt(0, 3.4, 5.4); K.lens(CL, 54);
}));
// 11 walks home alone, looks behind him twice
S.push(shot(ST, (t, d, p) => {
  const look1 = p > 0.56 && p < 0.76, look2 = p > 0.84, z = -12 + Math.min(t, d * 0.56) * 1.7; place(tobS, 5.5, SW, z, 0); if (p < 0.56) tobS.walk(t * 6, 0.5); tobS.setExpr(look1 || look2 ? 'surprised' : 'sad');
  if (look1) tobS.head.rotation.y = -1.25; if (look2) { tobS.group.rotation.y = -0.75; tobS.head.rotation.y = -0.55; }
  K.lens(ST, 46); K.orbit(ST.cam, V(5.5, 3.0, z), lerp(10.5, 8.4, p), -24, 0.4);
}));
// 12 nobody inside his house
S.push(shot(PO, (t, d, p) => {
  po.rotation.y = -0.16 * seg(p, 0.45, 0.75); K.lens(PO, 46); K.orbit(PO.cam, V(0, 3.3, -3.5), lerp(14.5, 11.5, p), 0, 0.2);
}));
// 13 backpack
S.push(shot(ST, (t, d, p) => {
  const z = -12 + t * 2; place(lia, 4.9, SW, z, 0); lia.walk(t * 6.5, 0.5); talk(lia, t, 'smile', p < 0.9); K.hands(lia, -1.25); lia.arms[0].rotation.z = 0.2; lia.arms[1].rotation.z = -0.2; bagS.visible = true; bagS.position.set(4.9, SW + 2.55, z + 1.5); bagS.rotation.set(0, 0.2, 0.05 * Math.sin(t * 7));
  cS.at(6.7, SW, z - 1.6, 0).hop(t, 9);
  K.lens(ST, 48); K.orbit(ST.cam, V(5.6, 2.9, z), 9.4, -20, 0.7);
}));
// 14 knocked
S.push(shot(PO, (t, d, p) => {
  const o = ease(seg(p, 0.5, 0.95)); po.rotation.y = -1.5 * o; place(liaO, 0.75, 0, -0.9, PI + 0.5); liaO.arms[1].rotation.x = p < 0.45 ? -1.7 - 0.3 * Math.abs(Math.sin(t * 13)) : -0.3; liaO.setExpr('surprised'); liaO.head.rotation.y = 0.35;
  cO.at(3.0, 0, 0.2, PI + 0.4); bagO.visible = true; bagO.position.set(-0.75, 1.9, -0.7); bagO.rotation.set(0, 0.4, 0);
  K.lens(PO, 50); K.orbit(PO.cam, V(0.7, 3.1, -2), 10.6, 16, 1.2);
}));
// 15 CHAIRS
T((t, d, p) => {
  heap.draw(0); place(li, 0, 0, 3.4, PI); K.hands(li, 0.1); li.arms[0].rotation.z = -0.25; li.arms[1].rotation.z = 0.25;
  K.lens(TR, 58); K.orbit(TR.cam, V(0, 3.4, -1), lerp(10, 13.6, K.easeOutBack(seg(p, 0, 0.4))), 0, 1.8);
});
// 16 hundreds: hero face, then tilt up
T((t, d, p) => {
  heap.draw(0);
  if (p < 0.42) { place(li, 0, 0, 2.2, 0); li.setExpr('shock'); li.head.rotation.x = -0.15; K.lens(TR, 44); K.orbit(TR.cam, V(0, 3.6, 2.2), 7.6, -8, -0.3); }
  else { const k = ease(seg(p, 0.42, 0.95)); K.lens(TR, 52); TR.cam.position.set(0, 2.2, 8.4); TR.cam.lookAt(0, lerp(1.6, 5.4, k), -2); }
});
// 17 please don't tell anyone
T((t, d, p) => {
  heap.draw(0); onFloor(tob, 0, 1.9, 0); talk(tob, t, 'sad', p < 0.85); tob.head.rotation.x += 0.1; K.hands(tob, -0.8);
  K.lens(TR, 44); K.orbit(TR.cam, V(0, 2.2, 1.9), 7.6, 8, 0.8);
});
// 18 checking that none got out
S.push(shot(ST, (t, d, p) => {
  const e = p > 0.66; place(tobS, 4.9, SW, -6, e ? 0.2 : 0); tobS.setExpr(e ? 'shock' : 'surprised'); tobS.head.rotation.y = e ? 0.6 : -0.9 * Math.sin(t * 2.4); if (e) K.hands(tobS, -1.0);
  cOr.at(lerp(9.2, 7.0, K.easeOutBack(seg(p, 0.62, 0.78))), SW, -8, -0.4, p > 0.6 ? 1 : 0).hop(t, 11);
  K.lens(ST, 48); K.orbit(ST.cam, V(5.7, 2.9, -6.5), 10, -14, 0.5);
}));
// 19 always joking
S.push(shot(CL, (t, d, p) => {
  showDesks(false); place(tobC, 0, 0, -2.0, 0); const q = p > 0.52; if (!q) { tobC.setExpr('happy'); tobC.arms[0].rotation.z = -1.6; tobC.arms[1].rotation.z = 1.6; ha.forEach((h, i) => { const u = (t + i * 0.25) % 1; h.visible = true; h.material.opacity = 1 - u; h.position.set([-1.6, 1.6, -1.2, 1.3][i], 5 + u * 1.4, -1); }); }
  else { const k = ease(seg(p, 0.52, 0.65)); tobC.arms[0].rotation.z = -1.6 * (1 - k); tobC.arms[1].rotation.z = 1.6 * (1 - k); tobC.setExpr(p > 0.6 ? 'sad' : 'smile'); tobC.head.rotation.x = 0.14 * k; }
  K.lens(CL, 46); K.orbit(CL.cam, V(0, 3.4, -2), lerp(9.4, 6.8, ease(p)), 0, 0.2);
}));
const RX = 1.35, RZ = 2.2;
// 20 so I sat down
T((t, d, p) => {
  heap.draw(0); onFloor(tob, -1.5, RZ, 0.4); tob.setExpr(p > 0.75 ? 'surprised' : 'sad'); tob.head.rotation.y = p > 0.7 ? 0.5 : 0; cA.at(RX, 0, RZ, -0.2);
  if (p < 0.68) { place(li, RX - 0.05, 0, RZ + 1.5, -0.4); li.setExpr('sad'); li.head.rotation.y = -0.4; } else { onChair(li, RX, RZ + 0.1, -0.2); li.setExpr('smile'); li.head.rotation.y = -0.3; }
  K.lens(TR, 50); K.orbit(TR.cam, V(0.05, 2.7, RZ), 11.8, 0, 0.9);
});
// 21 fell on the floor
T((t, d, p) => {
  const k = seg(p, 0.14, 0.32); heap.draw(0); onFloor(tob, -1.5, RZ, 0.4); tob.setExpr(p > 0.2 ? 'shock' : 'surprised'); tob.head.rotation.y = 0.5;
  if (p < 0.14) { onChair(li, RX, RZ + 0.1, -0.2); cA.at(RX, 0, RZ, -0.2); li.setExpr('smile'); } else { onFloor(li, RX, RZ + 0.1, -0.2, 0, k * k); li.setExpr(p > 0.6 ? 'deadpan' : 'shock'); li.arms[0].rotation.z = -1.9 * (1 - seg(p, 0.4, 0.7)); li.arms[1].rotation.z = 1.9 * (1 - seg(p, 0.4, 0.7)); }
  pT.show(seg(p, 0.14, 0.55), RX, 1.4, RZ + 0.6, 2);
  K.lens(TR, 50); K.orbit(TR.cam, V(0.05, 2.6, RZ), 11.4, 0, 0.8);
});
// 22 Toby laughed for real
T((t, d, p) => {
  heap.draw(0.01); onFloor(tob, 0, RZ, 0.1); tob.setExpr('happy'); tob.head.rotation.x = -0.12 - 0.12 * Math.sin(t * 12); tob.group.rotation.z = 0.06 * Math.sin(t * 12); K.hands(tob, -0.7);
  K.lens(TR, 44); K.orbit(TR.cam, V(0, 2.4, RZ), lerp(7.8, 7, p), -8, 0.5);
});
// 23 he sat in mine
T((t, d, p) => {
  heap.draw(0.01); onFloor(li, -1.6, RZ, 0.4); li.setExpr(p > 0.8 ? 'happy' : 'surprised'); li.head.rotation.y = 0.55; const g = p > 0.84;
  if (!g) cT.at(RX, 0, RZ, -0.2); if (p < 0.55) { place(tob, RX + 0.1, 0, RZ + 1.5, -0.5 + 0.2 * Math.sin(t * 2)); tob.setExpr('smile'); } else if (!g) { onChair(tob, RX, RZ + 0.1, -0.2); tob.setExpr('wink'); } else { onFloor(tob, RX, RZ + 0.1, -0.2, 0, seg(p, 0.84, 0.92) ** 2); tob.setExpr('happy'); tob.arms[0].rotation.z = -1.8; tob.arms[1].rotation.z = 1.8; }
  pT.show(seg(p, 0.84, 1.1), RX, 1.4, RZ + 0.6, 2);
  K.lens(TR, 50); K.orbit(TR.cam, V(0.05, 2.7, RZ), 11.8, 0, 0.9);
});
const gang = [[-2.75, 2.3], [2.75, 2.3], [-2.0, 0.4], [2.0, 0.4], [-0.01, 1.7], [0.2, -0.1]];
// 24 brought the whole class
T((t, d, p) => {
  heap.draw(0.01); kids.forEach((k, i) => { const [x, z] = gang[i], e = ease(seg(p, 0.0 + i * 0.04, 0.4 + i * 0.04)); place(k, x + Math.sign(x) * 5 * (1 - e), 0, z, Math.sign(x) * -0.2); if (e < 1) k.walk(t * 9, 0.6); k.setExpr('smile'); if (e === 1) k.arms[1].rotation.z = 2.3 + 0.3 * Math.sin(t * 9 + i); });
  place(li, -1.15, 0, 3.4, 0.3); talk(li, t, 'happy', p < 0.8); li.arms[1].rotation.z = 1.2; place(tob, 1.15, 0, 3.4, -0.2); tob.setExpr(p > 0.4 ? 'teary' : 'surprised'); tob.head.rotation.y = -0.3;
  K.lens(TR, 54); K.orbit(TR.cam, V(0, 2.9, 2), 12.6, 0, 3.0);
});
// 25 TOWN! chairs vanish on every shout
T((t, d, p) => {
  const n = Math.max(0, (t - 0.08) / BEAT), b = Math.min(3, Math.floor(n)), u = n % 1; heap.draw(Math.min(1, (b + Math.min(1, u * 2.2)) / 3));
  kids.forEach((k, i) => { const [x, z] = gang[i]; place(k, x, 0, z, Math.sign(x) * -0.2); K.pump(k, t, BEAT, (i % 3) * 0.02); });
  place(li, -1.15, 0, 3.4, 0.15); li.cheer(t); li.setExpr('happy'); place(tob, 1.15, 0, 3.4, -0.15); tob.cheer(t + 0.2); tob.setExpr('happy');
  if (n < 3) pT2.show(Math.min(0.99, u * 1.3 + 0.01), 0, 5.2, -0.5, 5); conf(t + 0.5, 0, 1, 1);
  if (n < 3.2) bigT.show(t, 'TOWN!', 0, 7.0, 3, BEAT);
  K.lens(TR, 54); K.orbit(TR.cam, V(0, 3.6, 2), lerp(12.7, 12.2, p), lerp(-5, 5, p), 2.6);
});
// 26 mailman on the bench
const mz = -8.6, cz = -5.9, yaw = -PI / 2;
const benchShot = (t) => { bench.visible = true; bench.position.set(6.0, SW, mz); onChair(mail, 5.85, mz + 0.2, yaw + 0.15, SW); };
S.push(shot(ST, (t, d, p) => {
  benchShot(t); mail.setExpr('sad'); mail.head.rotation.x = 0.14; cMail.at(5.9, SW, cz, yaw);
  const k = ease(seg(p, 0.15, 0.95)); place(lia, 4.6, SW, lerp(-1.5, -4.1, k), PI + 0.5); lia.walk(t * 6, 0.45 * (p > 0.15 ? 1 : 0)); lia.setExpr('smile');
  K.lens(ST, 50); K.orbit(ST.cam, V(5.6, 2.8, -6.6), 13.2, -82, 0.9);
}));
// 27 I sit down
S.push(shot(ST, (t, d, p) => {
  const g = t > 2.25, k = seg(t, 2.25, 2.4); benchShot(t); mail.setExpr(t > 0.9 ? 'happy' : 'surprised'); mail.head.rotation.y = 0.5;
  if (!g) { cMail.at(5.9, SW, cz, yaw); onChair(lia, 5.8, cz, yaw - 0.15, SW); lia.setExpr('smile'); lia.head.rotation.y = t > 0.6 ? -0.5 : 0; }
  else { onFloor(lia, 5.8, cz, yaw - 0.15, SW, k * k); lia.setExpr(t > 2.6 ? 'happy' : 'shock'); lia.head.rotation.y = -0.4; lia.head.rotation.x = -0.1 * Math.abs(Math.sin(t * 11)); mail.head.rotation.x = -0.12 * Math.abs(Math.sin(t * 10)); }
  pS.show(seg(t, 2.25, 2.9), 5.0, 1.7, cz, 1.7); pS.rotation.y = yaw;
  K.lens(ST, 48); K.orbit(ST.cam, V(5.7, 2.7, -7.2), 9.8, -84, 0.6);
}, { push: 0 }));

export const scenes = K.finish(S);
