// In This Town, Your Cheeks Glow When Someone Thinks of You
import * as K from './townkit.js';
const { THREE, V, lerp, ease, seg, place, talk, idle, SW, look, rbox, pmat, mat, canvasTex, glowSprite } = K;

const DADS = { ...K.DAD, shirt: '#1d3557', pants: '#2b2d42', cap: '#ffffff', seed: 141 };
const CREW = { roblox: false, skin: '#8d5524', hair: 'short', hairColor: '#161210', brow: '#140c08', eye: '#141414', eyeStyle: 'oval', shirt: '#e8eef7', pants: '#1d3557', shoes: '#111', cap: '#1d3557', seed: 142 };

// glowing cheeks attached to a head; returns setter (0..1)
const GLOWS = [];
function cheeks(av) { const ss = [-1, 1].map(sx => { const s = glowSprite('rgba(255,70,150,1)', 0.75); s.position.set(sx * 0.33, 0.42, 0.66); s.material.depthTest = true; av.head.add(s); return s; });
  const f = (k) => ss.forEach(s => { s.visible = k > 0.01; s.material.opacity = Math.min(1, k); s.scale.setScalar(0.75 * (0.8 + 0.4 * k)); }); f(0); GLOWS.push(f); return f; }
function card(set, l1, l2) { const t = canvasTex(512, 300, (c, w, h) => { c.fillStyle = '#16161e'; c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 40); c.fill(); c.strokeStyle = '#ff5aa0'; c.lineWidth = 8; c.stroke(); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.font = '900 92px "Arial Black", Arial'; c.fillText(l1, w / 2, 125); c.font = '700 50px Arial'; c.fillStyle = '#ffb3d1'; c.fillText(l2, w / 2, 215); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(2.4, 1.4, 1); s.renderOrder = 12; set.prop(s); return s; }
function clock(set) { const t = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#111'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 20); c.fill(); c.fillStyle = '#ff4f7a'; c.font = '900 78px "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('9:00', w / 2, h / 2 + 4); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); set.prop(m); return m; }
const dim = (scene, k) => scene.traverse(o => { if (o.isLight) o.intensity *= k; });
const nightWindow = (scene) => scene.traverse(m => { if (m.isMesh && m.geometry.type === 'PlaneGeometry' && m.material.color && m.material.color.getHexString() === '8fd0ff') m.material.color.set('#1b2456'); });
function sofaSit(av, x, ry = 0) { place(av, x, 0.7, 4.3, ry); av.sit(0.45); }
const hideTV = (scene) => scene.traverse(m => { if (m.isMesh && Math.abs(m.position.z - 9.0) < 0.01 && Math.abs(m.position.x + 6.5) < 0.01) m.visible = false; });

// ---------- school yard ----------
const PL = K.plaza({ text: 'MAPLE SCHOOL', color: '#ff5aa0', extras: 12, seed: 143 });
const noahP = PL.add(K.ME), bff = PL.add(K.BFF), bully = PL.add(K.BULLY);
const gP = PL.extras.map(cheeks), gNP = cheeks(noahP), gB = cheeks(bff);
const hearts = Array.from({ length: 10 }, () => PL.prop(K.emoji('💗', 0.8))), think = PL.prop(K.emoji('💭', 1.3));
// ---------- street (mayor) ----------
const ST = K.street({ seed: 41, extras: 6 });
const mayor = ST.add(K.MAYOR), gM = cheeks(mayor);
const vote = K.signPlane('VOTE BOB!', 3.4, 1.0, { bg: '#e53935', fg: '#ffffff' }); vote.position.set(4.6, 2.6, -24); vote.rotation.y = -Math.PI / 2; ST.prop(vote);
const podium = rbox(0.9, 2.0, 1.6, pmat('#2b2d42'), 4.6, 1.1, -24, ST.scene, 0.05); ST.prop(podium);
// ---------- bedroom (night) ----------
const BR = K.interior({ kind: 'bed', wall: '#9fb6ff', side: '#8aa3f0', floor: '#8a6a4a', extras: 0 }); dim(BR.scene, 0.55); nightWindow(BR.scene); BR.scene.background = new THREE.Color('#1b2456');
rbox(3.0, 1.0, 5.2, pmat('#ffffff'), -4.0, 0.9, 1.6, BR.scene, 0.1); rbox(3.1, 0.5, 3.6, pmat('#5b7be0'), -4.0, 1.55, 2.4, BR.scene, 0.1); rbox(0.3, 2.6, 5.2, pmat('#7a4a2a'), -5.6, 1.3, 1.6, BR.scene, 0.05);
const pillow = rbox(2.2, 0.45, 1.1, pmat('#ffffff'), -4.0, 1.6, -0.3, BR.scene, 0.2); const pGlow = glowSprite('rgba(255,90,170,1)', 3.0); pGlow.position.set(-4.0, 2.2, -0.2); BR.scene.add(pGlow); BR.prop(pGlow);
rbox(1.2, 1.6, 1.0, pmat('#a8743f'), -1.4, 0.8, -1.6, BR.scene, 0.05); const clk = clock(BR); clk.position.set(-1.4, 1.95, -1.08);
const noahB = BR.add(K.ME), gNB = cheeks(noahB), cardB = card(BR, '9:00 PM', 'Think of Dad'), phB = K.phone(noahB, 1);
// ---------- classroom ----------
const CL = K.interior({ kind: 'class', extras: 9, seed: 144 }); CL.board("Valentine's\nDay");
const noahC = CL.add(K.ME);
// ---------- home ----------
const HM = K.interior({ kind: 'home', extras: 0 }); hideTV(HM.scene);
rbox(2.2, 4.6, 0.3, pmat('#8b5a3c'), 3.0, 2.3, -3.95, HM.scene, 0.05);
const mom = HM.add(K.MOM), noahH = HM.add(K.ME), dadH = HM.add(DADS), gNH = cheeks(noahH), phH = K.phone(noahH, 1), phD = K.phone(dadH, 1);
const duffel = rbox(1.6, 0.8, 0.8, pmat('#3a5a40'), 0, 0, 0, HM.scene, 0.3); HM.prop(duffel); const cardH = card(HM, '9:00 PM', 'Think of Noah'), cardH2 = card(HM, 'Repeat:', 'Every day'), clkH = clock(HM);
const HN = K.interior({ kind: 'home', extras: 0 }); hideTV(HN.scene); dim(HN.scene, 0.6); nightWindow(HN.scene);
const noahN = HN.add(K.ME), dadN = HN.add(DADS), gNN = cheeks(noahN), phN = K.phone(dadN, 1), clkN = clock(HN), cardN = card(HN, '9:00 PM', 'Think of Noah'), cardN2 = card(HN, 'Repeat:', 'Every day');
// ---------- ship cabin ----------
const CB = K.interior({ kind: 'cabin', wall: '#5a6f94', side: '#4d6185', floor: '#6b5a4a', extras: 0 }); dim(CB.scene, 0.7);
CB.scene.traverse(m => { if (m.isMesh && m.geometry.type === 'PlaneGeometry' && m.material.color && m.material.color.getHexString() === '8fd0ff') { m.material.color.set('#2a7fd4'); } });
const port = new THREE.Mesh(new THREE.CircleGeometry(1.0, 32), new THREE.MeshBasicMaterial({ color: '#1f5fae' })); port.position.set(2.5, 4.6, -3.9); CB.scene.add(port); const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.15, 10, 32), pmat('#c9a227')); ring.position.set(2.5, 4.6, -3.88); CB.scene.add(ring);
rbox(5.5, 0.6, 2.4, pmat('#8b5a3c'), -3.0, 1.2, 0.2, CB.scene, 0.08); rbox(5.3, 0.35, 2.2, pmat('#e8eef7'), -3.0, 1.6, 0.2, CB.scene, 0.1);
const lifeRing = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.2, 10, 24), pmat('#ff5a3a')); lifeRing.position.set(6.0, 4.2, -3.8); CB.scene.add(lifeRing);
const dadC = CB.add(DADS), crew = CB.add(CREW), gD = cheeks(dadC), phC = K.phone(dadC, 1);

const S = [];
const shot = (set, fn, o) => K.shot(set, (t, d, p, st) => { for (const g of GLOWS) g(0); for (const ph of [phB, phH, phD, phN, phC]) ph.visible = false; fn(t, d, p, st); }, o);
const pulse = (t) => 0.75 + 0.25 * Math.sin(t * 5);
// 1 hook: someone thinks about you, your cheeks glow
S.push(shot(PL, (t, d, p) => {
  const a = PL.extras[0], b = PL.extras[1]; place(a, -1.2, 0.1, 1.2, 0.9); a.setExpr('smile'); think.visible = true; think.position.set(-1.8, 5.2, 1.4); think.scale.setScalar(K.pop(p, 0.1, 0.01, 1.3));
  place(b, 1.4, 0.1, 1.6, -0.6); b.setExpr(p > 0.5 ? 'surprised' : 'smile'); gP[1](p > 0.45 ? pulse(t) * ease(seg(p, 0.45, 0.65)) : 0);
  K.orbit(PL.cam, V(0.1, 3.5, 1.4), 8.5, 0, 0.4);
}));
// 2 Valentine's Day: the whole school looks like a strawberry
S.push(shot(PL, (t, d, p) => {
  PL.extras.forEach((f, i) => { const s = PL.crowdSpots[i]; place(f, s.x * 0.8, 0.1, s.z - 2.2, 0.3 * Math.sin(i)); f.setExpr(i % 2 ? 'happy' : 'smile'); gP[i](pulse(t + i)); idle(f, t, i); });
  hearts.forEach((h, i) => { h.visible = true; h.position.set(-6 + i * 1.3, 2.5 + ((t * 0.5 + i * 0.37) % 1) * 5, 1 + (i % 3)); });
  K.lens(PL, 54); K.orbit(PL.cam, V(0, 3.3, 2.0), 13, 0, 1.4);
}));
// 3 the mayor glows all election season (complaining)
S.push(shot(ST, (t, d, p) => {
  vote.visible = true; podium.visible = true; place(mayor, 5.5, SW, -24, -1.57); talk(mayor, t, 'smile', p < 0.5); if (p > 0.5) mayor.setExpr('deadpan'); gM(1.4 * pulse(t * 2)); K.hands(mayor, -0.8);
  ST.extras.slice(0, 4).forEach((f, i) => { place(f, 3.4 + (i % 2) * 1.2, SW, -21.4 + (i > 1 ? 0.9 : 0), Math.PI - 0.3); f.setExpr('angry'); K.point(f, i % 2); });
  K.lens(ST, 48); K.orbit(ST.cam, V(5.0, 3.6, -23.2), 10, -100, 1.0);
}));
// 4 I'm Noah: 9 o'clock, one minute
S.push(shot(BR, (t, d, p) => {
  place(noahB, -2.6, 0.75, 2.2, 0.5); noahB.sit(0.45); talk(noahB, t, 'smile', p < 0.5); if (p > 0.5) noahB.setExpr('surprised'); gNB(p > 0.5 ? pulse(t) * ease(seg(p, 0.5, 0.65)) : 0);
  K.orbit(BR.cam, V(-2.2, 3.2, 1.6), 7, 15, 0.6);
}));
// 5 even asleep, the pillow turns pink
S.push(shot(BR, (t, d, p) => {
  place(noahB, -4.0, 1.95, 1.2, 0); noahB.group.rotation.x = -Math.PI / 2; noahB.setExpr('sleep'); gNB(pulse(t)); pGlow.visible = true; pGlow.material.opacity = 0.7 * pulse(t);
  K.lens(BR, 46); K.orbit(BR.cam, V(-3.6, 2.0, 1.0), 6.5, 35, 3.4);
}));
// 6 friends think it's a secret crush
S.push(shot(PL, (t, d, p) => {
  place(noahP, 0, 0.1, 1.0, 0); noahP.setExpr('deadpan'); gNP(0.6);
  place(bff, -1.6, 0.1, 1.8, 0.7); bff.setExpr(Math.floor(t * 7) % 2 ? 'happy' : 'talk'); K.point(bff, 1);
  place(bully, 1.6, 0.1, 1.8, -0.7); bully.setExpr('wink'); heartsAt(t, 3, 1.6, 5.0, 1.8);
  K.lens(PL, 46); K.orbit(PL.cam, V(0, 3.4, 1.4), 9, 0, 0.5);
}));
function heartsAt(t, n, x, y, z) { for (let i = 0; i < n; i++) { const h = hearts[i]; h.visible = true; h.position.set(x + (i - 1) * 0.5, y + ((t * 0.6 + i * 0.33) % 1) * 1.6, z); } }
// 7 I tested every kid in my class: nothing
S.push(shot(CL, (t, d, p) => {
  CL.extras.forEach((k, i) => { const s = CL.desks[i]; place(k, s.x, 0.25, s.z + 0.1, Math.PI); k.sit(0.45); k.setExpr('deadpan'); });
  const w = p; place(noahC, lerp(-4, 4, w), 0, -1.7, Math.PI / 2); noahC.walk(t * 3, 0.3); noahC.setExpr('determined'); noahC.head.rotation.y = -1.1;
  K.lens(CL, 54); look(CL.cam, V(lerp(3, 5, p), 7.0, 13.5), V(lerp(-1, 1.5, p), 2.6, 0.5));
}));
// 8 mom just smiled
S.push(shot(HM, (t, d, p) => {
  place(mom, 1.0, 0, 4.0, -0.4); mom.setExpr(p > 0.4 ? 'happy' : 'smile');
  place(noahH, -1.3, 0, 4.4, 0.6); talk(noahH, t, 'smile', p < 0.4); K.shrug(noahH);
  K.lens(HM, 46); K.orbit(HM.cam, V(-0.1, 3.4, 4.2), 8, 0, 0.5);
}));
// 9 dad works on a ship far away
S.push(shot(CB, (t, d, p) => {
  place(dadC, 1.6, 0, 0.4, -0.3); dadC.setExpr('smile'); idle(dadC, t);
  K.lens(CB, 50); K.orbit(CB.cam, V(1.6, 3.8, 0.2), lerp(9, 7.5, p), 10, 0.6);
}));
// 10 he calls on Sundays. sometimes
S.push(shot(HM, (t, d, p) => {
  place(noahH, 0.2, 0, 4.4, 0.1); noahH.arms[1].rotation.x = -2.6; noahH.arms[1].rotation.z = -0.4; phH.visible = true; noahH.setExpr(p > 0.5 ? 'sad' : 'smile');
  K.orbit(HM.cam, V(0.2, 3.9, 4.4), 6.6, 0, 0.3);
}));
// 11 last summer, he came home early
S.push(shot(HM, (t, d, p) => {
  place(dadH, 3.0, 0, -2.6, 0); dadH.setExpr('happy'); dadH.wave(t, 0); duffel.visible = true; duffel.position.set(3.9, 0.4, -2.0);
  const w = ease(seg(p, 0.3, 0.9)); place(noahH, lerp(-2.4, 1.8, w), 0, lerp(3.0, -1.2, w), 2.4); if (w < 1) K.run(noahH, t); noahH.setExpr('happy');
  K.lens(HM, 48); K.orbit(HM.cam, V(1.0, 3.2, 0.2), 11, 10, 0.8);
}));
// 12 that night at 9, right next to him
S.push(shot(HN, (t, d, p) => {
  sofaSit(noahN, -5.4, -0.2); noahN.setExpr('smile'); sofaSit(dadN, -7.6, 0.2); dadN.setExpr('smile');
  clkN.visible = true; clkN.position.set(-3.2, 2.3, 3.2);
  K.lens(HN, 48); K.orbit(HN.cam, V(-6.0, 3.0, 4.2), 8.5, 10, 0.6);
}));
// 13 my cheeks started glowing
S.push(shot(HN, (t, d, p) => {
  sofaSit(noahN, -5.4, -0.2); noahN.setExpr(p > 0.4 ? 'surprised' : 'smile'); gNN(pulse(t) * ease(seg(p, 0.1, 0.4)));
  K.orbit(HN.cam, V(-5.4, 3.5, 4.3), 5.6, 0, 0.2);
}));
// 14 his phone: alarm, 9 PM, Think of Noah
S.push(shot(HN, (t, d, p) => {
  sofaSit(dadN, -7.6, 0.2); dadN.setExpr('smile'); dadN.arms[1].rotation.x = -1.3; phN.visible = true;
  sofaSit(noahN, -5.4, -0.6); noahN.setExpr('surprised'); gNN(pulse(t));
  if (p > 0.25) { cardN.visible = true; cardN.position.set(-5.6, 5.6, 5.4); cardN.scale.set(2.4 * K.pop(p, 0.25, 0.01, 1), 1.4 * K.pop(p, 0.25, 0.01, 1), 1); }
  K.orbit(HN.cam, V(-6.5, 3.6, 4.4), 7, 0, 0.4);
}));
// 15 every night, for six years
S.push(shot(HN, (t, d, p) => {
  cardN2.visible = true; cardN2.position.set(-6.4, 3.6, 5.6); cardN2.scale.set(2.4, 1.4, 1); sofaSit(dadN, -7.6, 0.2); dadN.setExpr('smile'); dadN.arms[1].rotation.x = -1.3;
  K.orbit(HN.cam, V(-6.8, 3.6, 5.0), 5.5, 0, 0.2);
}));
// 16 he looked embarrassed
S.push(shot(HN, (t, d, p) => {
  sofaSit(dadN, -7.6, 0.6); dadN.setExpr(p > 0.4 ? 'smile' : 'surprised'); dadN.arms[1].rotation.x = -2.8; dadN.arms[1].rotation.z = -0.6; dadN.head.rotation.x = 0.2;
  K.orbit(HN.cam, V(-7.6, 3.6, 4.3), 5.8, 20, 0.2);
}));
// 17 I just hugged him
S.push(shot(HN, (t, d, p) => {
  sofaSit(noahN, -6.0, -0.6); K.hug(noahN); noahN.setExpr('happy'); gNN(pulse(t));
  sofaSit(dadN, -7.2, 0.6); K.hug(dadN); dadN.setExpr('happy');
  K.orbit(HN.cam, V(-6.6, 3.3, 4.3), 7, 0, 0.4);
}));
// 18 now he's back on the ship
S.push(shot(CB, (t, d, p) => {
  place(dadC, -2.0, 1.55, 0.4, 0.3); dadC.sit(0.45); dadC.setExpr('smile'); dadC.head.rotation.y = 0.6;
  K.lens(CB, 50); K.orbit(CB.cam, V(-0.6, 3.6, 0.2), 9.5, 15, 0.8);
}));
// 19 every night at 9, I set my own alarm: Think of Dad
S.push(shot(BR, (t, d, p) => {
  place(noahB, -2.6, 0.75, 2.2, 0.5); noahB.sit(0.45); noahB.setExpr('smile'); noahB.arms[1].rotation.x = -1.4; phB.visible = true;
  if (p > 0.3) { cardB.visible = true; cardB.position.set(-1.6, 4.3, 3.2); cardB.scale.set(2.4 * K.pop(p, 0.3, 0.01, 1), 1.4 * K.pop(p, 0.3, 0.01, 1), 1); }
  K.orbit(BR.cam, V(-2.2, 3.3, 1.8), 7, 15, 0.6);
}));
// 20 somewhere in the ocean, a sailor's cheeks glow pink
S.push(shot(CB, (t, d, p) => {
  place(dadC, -2.0, 1.55, 0.4, 0.2); dadC.sit(0.45); dadC.setExpr(p > 0.35 ? 'happy' : 'surprised'); gD(pulse(t) * ease(seg(p, 0.15, 0.4)));
  K.orbit(CB.cam, V(-2.0, 4.2, 0.4), 5.8, 10, 0.2);
}));
// 21 his crew thinks it's a secret crush
S.push(shot(CB, (t, d, p) => {
  place(dadC, -2.0, 1.55, 0.4, 0.4); dadC.sit(0.45); dadC.setExpr('smile'); gD(pulse(t));
  place(crew, 1.2, 0, 1.4, -1.0); crew.setExpr(Math.floor(t * 7) % 2 ? 'happy' : 'talk'); K.point(crew, 1);
  K.lens(CB, 50); K.orbit(CB.cam, V(-0.4, lerp(3.4, 4.2, p), 0.8), lerp(7.5, 10.5, ease(p)), 10, lerp(0.4, 1.2, p));
}, { push: 0 }));

export const scenes = K.finish(S);
