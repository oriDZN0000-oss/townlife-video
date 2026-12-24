// In This Town, Everyone Has a Battery
import * as K from './townkit.js';
const { THREE, V, lerp, ease, seg, place, talk, idle, SW, look, rbox, pmat, mat, canvasTex } = K;

const ROSA = { ...K.GRANDMA, seed: 131 };
const DADB = { ...K.DAD, shirt: '#2f6fd6', seed: 132 };

// battery sprite: b.show(av, level, t, dy)
function battery(set) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 224; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(1.6, 0.7, 1); s.renderOrder = 11; set.prop(s);
  let last = -1;
  s.show = (av, lvl, t = 0, o = {}) => { const L = Math.round(Math.max(0, Math.min(100, lvl))); const gp = av.group.position, sc = av.baseScale || 1;
    s.visible = !(L <= 5 && Math.floor(t * 4) % 2 === 1 && o.blink !== false); s.position.set(gp.x + (o.dx || 0), gp.y + (o.y ?? ((av.hat ? 5.85 : 5.1) * sc)), gp.z + (o.dz || 0)); const k = o.scale || 1; s.scale.set(1.6 * k, 0.7 * k, 1);
    if (L === last) return; last = L; g.clearRect(0, 0, 512, 224);
    g.fillStyle = 'rgba(20,10,40,0.35)'; g.beginPath(); g.roundRect(6, 6, 500, 212, 50); g.fill();
    g.lineWidth = 16; g.strokeStyle = '#111'; g.fillStyle = '#f4f4f4'; g.beginPath(); g.roundRect(40, 40, 380, 144, 26); g.fill(); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.roundRect(424, 82, 40, 60, 10); g.fill();
    const col = L > 50 ? '#2ecc40' : L > 20 ? '#ffc21a' : '#ff3b3b'; g.fillStyle = col; g.beginPath(); g.roundRect(56, 56, Math.max(10, 348 * L / 100), 112, 14); g.fill();
    g.font = '900 92px "Arial Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#111'; g.strokeText(L + '%', 232, 116); g.fillStyle = '#fff'; g.fillText(L + '%', 232, 116); tex.needsUpdate = true; };
  return s;
}
const bats = (set, n) => Array.from({ length: n }, () => battery(set));
function bowl(parent) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.35, 0.4, 20), pmat('#ffffff')); b.position.y = 0.2; g.add(b); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 20), pmat('#ff9f43')); s.position.y = 0.38; g.add(s); parent.add(g); return g; }
function potSoup(parent) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.65, 0.8, 20), pmat('#c0392b')); b.position.y = 0.4; g.add(b); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 20), pmat('#ffb347')); s.position.y = 0.78; g.add(s); for (const x of [-0.8, 0.8]) rbox(0.25, 0.12, 0.2, pmat('#222'), x, 0.6, 0, g, 0.03); parent.add(g); return g; }
function photo(parent) { const t = canvasTex(256, 200, (c, w, h) => { c.fillStyle = '#f3e2c0'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9a26b'; c.fillRect(14, 14, w - 28, h - 28); c.fillStyle = '#8fd0ff'; c.fillRect(22, 22, w - 44, 80); c.fillStyle = '#7a4a2a'; c.fillRect(70, 90, 30, 60); c.fillRect(150, 100, 26, 50); c.fillStyle = '#f6c62a'; c.fillRect(66, 62, 38, 34); c.fillRect(146, 74, 34, 30); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.8), new THREE.MeshBasicMaterial({ map: t })); parent.add(m); return m; }

// ---------- street ----------
const ST = K.street({ seed: 33, extras: 8 });
const ari = ST.add(K.ME), rosaS = ST.add(ROSA), bff = ST.add(K.BFF), sis = ST.add(K.SIS);
const B = bats(ST, 10), cup = ST.prop(K.emoji('☕', 0.9));
const station = K.signPlane("GRANDMA'S CHARGING STATION", 6.4, 1.2, { bg: '#2ecc40', fg: '#ffffff' }); station.position.set(8.4, 4.6, -24.0); station.rotation.y = -Math.PI / 2; ST.prop(station);
const posts = new THREE.Group(); for (const dz of [-2.6, 2.6]) rbox(0.2, 4.0, 0.2, pmat('#ffffff'), 8.45, 2.0, -24 + dz, posts, 0.03); ST.scene.add(posts); ST.prop(posts);
// ---------- Ari's home ----------
const HM = K.interior({ kind: 'home', extras: 0 });
rbox(2.2, 4.6, 0.3, pmat('#8b5a3c'), 3.0, 2.3, -3.95, HM.scene, 0.05);
const dad = HM.add(DADB), ariH = HM.add(K.ME), rosaH = HM.add(ROSA); const BH = bats(HM, 3);
const dBowl = bowl(HM.scene); dBowl.position.set(0.6, 2.33, 0.3); HM.prop(dBowl); const hPot = potSoup(HM.scene); HM.prop(hPot);
const test = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.15), new THREE.MeshBasicMaterial({ map: canvasTex(256, 330, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#bbb'; for (let i = 0; i < 7; i++) c.fillRect(24, 110 + i * 28, w - 48, 8); c.font = '900 110px Arial'; c.fillStyle = '#e53935'; c.textAlign = 'center'; c.fillText('D-', w / 2, 96); }) })); HM.scene.add(test); HM.prop(test);
// ---------- grandma's home ----------
const GM = K.interior({ kind: 'home', wall: '#f3dcff', side: '#e9c9ff', floor: '#c98b55', extras: 0 });
GM.scene.traverse(m => { if (m.isMesh && Math.abs(m.position.z - 9.0) < 0.01 && Math.abs(m.position.x + 6.5) < 0.01) m.visible = false; });
const rosa = GM.add(ROSA), ariG = GM.add(K.ME); const BG = bats(GM, 2);
const gPot = potSoup(GM.scene); gPot.position.set(0, 2.33, 1.2); GM.prop(gPot); const pic = photo(GM.scene); GM.prop(pic);
for (const [x, y] of [[6.2, 5.6], [8.0, 5.0], [7.0, 4.2]]) { rbox(1.1, 0.9, 0.08, pmat('#7a4a2a'), x, y, -3.9, GM.scene, 0.02); const p = photo(GM.scene); p.scale.setScalar(0.85); p.position.set(x, y, -3.84); }
const sofaSit = (av, x, ry = 0) => { place(av, x, 0.7, 4.3, ry); av.sit(0.45); };

const S = [];
const shot = (set, fn, o) => K.shot(set, (t, d, p, st) => { dBowl.position.set(0.6, 2.33, 0.3); fn(t, d, p, st); }, o);
// 1 hook: batteries; at zero you fall asleep
S.push(shot(ST, (t, d, p) => {
  const f = ST.extras; place(f[0], 4.8, SW, -4.4, -1.6); f[0].setExpr('smile'); B[0].show(f[0], 82, t);
  place(f[1], 6.4, SW, -6.0, -1.2); f[1].setExpr('deadpan'); B[1].show(f[1], 45, t);
  const z = seg(p, 0.45, 0.7); place(f[2], 5.0, SW, -7.8, -1.5); f[2].setExpr(p > 0.45 ? 'sleep' : 'deadpan'); f[2].group.rotation.z = -1.45 * ease(z); f[2].group.position.y += 0.5 * ease(z); f[2].group.position.x -= 1.6 * ease(z); B[2].show(f[2], p < 0.45 ? lerp(3, 0, seg(p, 0.1, 0.45)) : 0, t, { y: lerp(5.1, 1.8, ease(z)) });
  K.lens(ST, 48); K.orbit(ST.cam, V(5.2, 3.3, -6.1), 11, -100, 0.8);
}));
// 2 coffee +10, hug +20
S.push(shot(ST, (t, d, p) => {
  const f = ST.extras; place(f[0], 5.4, SW, -6.6, -1.4); place(f[3], 5.4, SW, -5.0, -1.8);
  if (p < 0.45) { f[0].setExpr('sleep'); f[0].arms[1].rotation.x = -2.0; cup.visible = true; cup.position.set(4.7, 3.6, -6.3); B[0].show(f[0], lerp(30, 40, seg(p, 0.15, 0.4)), t); f[3].setExpr('smile'); B[3].show(f[3], 55, t); }
  else { f[0].setExpr('happy'); K.hug(f[0]); f[0].group.rotation.y = -0.4; K.hug(f[3]); f[3].group.rotation.y = -2.6; f[3].setExpr('happy'); B[0].show(f[0], lerp(40, 60, seg(p, 0.55, 0.85)), t); B[3].show(f[3], lerp(55, 75, seg(p, 0.55, 0.85)), t); }
  K.orbit(ST.cam, V(5.4, 3.7, -5.8), 8.5, -100, 0.4);
}));
// 3 dad hit zero at dinner: face first in soup
S.push(shot(HM, (t, d, p) => {
  const z = ease(seg(p, 0.4, 0.55)); place(dad, 0.6, 0.4, -0.9, 0); dad.sit(0.45); dad.setExpr(p > 0.4 ? 'sleep' : 'deadpan'); dad.group.rotation.x = 0; dad.head.rotation.x = 0.2;
  dad.group.rotation.set(0, 0, 0); dad.group.rotateX(0.75 * z); dBowl.visible = true;
  BH[0].show(dad, p < 0.4 ? lerp(2, 0, seg(p, 0, 0.4)) : 0, t, { y: lerp(4.6, 4.0, z), blink: false });
  K.orbit(HM.cam, V(0.6, 3.4, 0.0), 7.5, 0, 0.8);
}));
// 4 I'm Ari, always at 100
S.push(shot(ST, (t, d, p) => {
  place(ari, 5.4, SW, -6, -1.4); talk(ari, t, 'smile', p < 0.6); if (p > 0.6) ari.setExpr('cool'); B[4].show(ari, 100, t);
  K.orbit(ST.cam, V(5.4, 4.4, -6), 7, -100, 0.2);
}));
// 5 grandma Rosa: always at 5%
S.push(shot(GM, (t, d, p) => {
  sofaSit(rosa, -6.5); rosa.setExpr('smile'); BG[0].show(rosa, 5, t, { blink: false });
  K.orbit(GM.cam, V(-6.5, 3.7, 4.3), 6.8, 0, 0.3);
}));
// 6 she lived alone. nobody visited
S.push(shot(GM, (t, d, p) => {
  sofaSit(rosa, -6.5); rosa.setExpr('deadpan'); rosa.head.rotation.y = 0.5; BG[0].show(rosa, 5, t, { blink: false });
  K.lens(GM, 52); look(GM.cam, V(lerp(1.5, 0.5, p), 5.4, 13.5), V(-5.0, 2.8, 3.6));
}));
// 7 she said she was fine; her battery said otherwise
S.push(shot(GM, (t, d, p) => {
  sofaSit(rosa, -6.5); talk(rosa, t, 'smile', p < 0.5); if (p > 0.5) rosa.setExpr('sleep'); BG[0].show(rosa, 5, t, { blink: false, scale: p > 0.5 ? 1.25 : 1 });
  K.orbit(GM.cam, V(-6.5, 3.9, 4.3), 6.2, 10, 0.2);
}));
// 8 blinking red: 2%
S.push(shot(GM, (t, d, p) => {
  sofaSit(rosa, -6.5); rosa.setExpr('sleep'); rosa.head.rotation.x = 0.3; BG[0].show(rosa, 2, t, { scale: 1.3 });
  K.orbit(GM.cam, V(-6.5, 4.1, 4.3), 6.4, 0, 0.7);
}));
// 9 I sat with her
S.push(shot(GM, (t, d, p) => {
  sofaSit(rosa, -7.6, 0.25); rosa.setExpr('sleep'); BG[0].show(rosa, 2, t);
  sofaSit(ariG, -5.4, -0.25); ariG.setExpr('deadpan'); ariG.head.rotation.y = -0.4; BG[1].show(ariG, 100, t);
  K.orbit(GM.cam, V(-6.5, 3.5, 4.3), 8, 0, 0.4);
}));
// 10 I told her about my day
S.push(shot(GM, (t, d, p) => {
  sofaSit(rosa, -7.6, 0.25); rosa.setExpr(p > 0.6 ? 'smile' : 'sleep'); BG[0].show(rosa, 2, t);
  sofaSit(ariG, -5.4, -0.5); talk(ariG, t, 'happy'); ariG.arms[0].rotation.x = -1.2 + 0.4 * Math.sin(t * 5); ariG.arms[1].rotation.x = -1.0 + 0.4 * Math.sin(t * 6); BG[1].show(ariG, 100, t);
  K.orbit(GM.cam, V(-6.3, 3.5, 4.3), 8, -10, 0.4);
}));
// 11 she laughed at the boring parts: 3, 4
S.push(shot(GM, (t, d, p) => {
  sofaSit(rosa, -7.6, 0.35); rosa.setExpr(Math.floor(t * 7) % 2 ? 'happy' : 'talk'); rosa.head.rotation.x = -0.15; BG[0].show(rosa, p < 0.4 ? 2 : p < 0.7 ? 3 : 4, t, { blink: false });
  K.orbit(GM.cam, V(-7.6, 3.6, 4.3), 6.2, 15, 0.2);
}));
// 12 old photos: 10%
S.push(shot(GM, (t, d, p) => {
  sofaSit(rosa, -7.6, 0.25); rosa.setExpr('happy'); K.hands(rosa, -1.2); pic.visible = true; pic.position.set(-6.9, 3.1, 5.4); pic.rotation.y = -0.3;
  sofaSit(ariG, -5.4, -0.5); ariG.setExpr('surprised'); ariG.head.rotation.x = 0.2;
  BG[0].show(rosa, Math.round(lerp(4, 10, seg(p, 0.2, 0.7))), t); BG[1].show(ariG, 100, t);
  K.orbit(GM.cam, V(-6.5, 3.4, 4.6), 7.5, 0, 0.6);
}));
// 13 her famous soup: 30
S.push(shot(GM, (t, d, p) => {
  place(rosa, 0, 0, -0.5, 0); rosa.setExpr('happy'); rosa.arms[1].rotation.x = -1.3 + 0.2 * Math.sin(t * 5); rosa.arms[1].rotation.z = 0.3 * Math.sin(t * 5);
  place(ariG, 2.4, 0, 0.6, -0.8); ariG.setExpr('happy'); gPot.visible = true;
  BG[0].show(rosa, Math.round(lerp(10, 30, seg(p, 0.1, 0.8))), t); BG[1].show(ariG, 100, t);
  K.lens(GM, 46); K.orbit(GM.cam, V(1.0, 3.6, 0.4), 8.5, 0, 1.2);
}));
// 14 people don't charge on coffee. they charge on people
S.push(shot(GM, (t, d, p) => {
  place(rosa, -0.6, 0, 3.6, 0.5); K.hug(rosa); rosa.setExpr('happy');
  place(ariG, 0.4, 0, 3.8, -0.6); K.hug(ariG); ariG.setExpr('happy');
  BG[0].show(rosa, Math.round(lerp(30, 50, seg(p, 0.3, 0.9))), t, { dx: -0.6 }); BG[1].show(ariG, 100, t, { dx: 0.6 });
  K.orbit(GM.cam, V(-0.1, 3.6, 3.7), 7.5, 0, 0.4);
}));
// 15 I visited every day after school
S.push(shot(ST, (t, d, p) => {
  const z = lerp(-14, -22, p); place(ari, 5.6, SW, z, Math.PI); ari.walk(t * 5, 0.5); ari.setExpr('happy'); B[4].show(ari, 100, t);
  K.lens(ST, 46); K.orbit(ST.cam, V(5.6, 3.6, z), 10, -70, 0.6);
}));
// 16 then I brought my friends
S.push(shot(ST, (t, d, p) => {
  place(ari, 5.2, SW, -21.6, Math.PI - 0.6); ari.setExpr('happy'); ari.wave(t, 1); B[4].show(ari, 100, t);
  place(bff, lerp(5.0, 5.6, p), SW, lerp(-17, -19.4, p), Math.PI); bff.walk(t * 5, 0.5); bff.setExpr('happy'); B[5].show(bff, 90, t);
  place(sis, lerp(6.4, 6.6, p), SW, lerp(-16.4, -18.8, p), Math.PI); sis.walk(t * 5 + 1, 0.5); sis.setExpr('smile'); B[6].show(sis, 70, t);
  K.lens(ST, 46); K.orbit(ST.cam, V(5.6, 3.6, -19.8), 10, -110, 0.6);
}));
// 17 the whole street: Grandma's Charging Station
S.push(shot(ST, (t, d, p) => {
  station.visible = true; posts.visible = true;
  place(rosaS, 6.4, SW, -24, -1.57); rosaS.setExpr('happy'); rosaS.wave(t, 1); B[7].show(rosaS, Math.round(lerp(55, 92, seg(p, 0.1, 0.9))), t);
  ST.extras.slice(0, 6).forEach((f, i) => { place(f, 4.4 - (i % 2) * 1.1, SW, -26.6 + i * 1.05, -1.57 + (i - 2.5) * 0.25 + Math.PI); f.setExpr(i % 2 ? 'happy' : 'smile'); f.group.rotation.y = 1.4; });
  K.lens(ST, 54); K.orbit(ST.cam, V(5.8, 3.8, -24), 12, -100, 1.2);
}));
// 18 she hasn't dropped below 80 in a year
S.push(shot(ST, (t, d, p) => {
  place(rosaS, 6.4, SW, -24, -1.57); rosaS.setExpr('happy'); rosaS.head.rotation.z = 0.1 * Math.sin(t * 3); B[7].show(rosaS, 88, t);
  K.orbit(ST.cam, V(6.4, 4.4, -24), 6.6, -100, 0.2);
}));
// 19 I failed a test: 15%
S.push(shot(HM, (t, d, p) => {
  place(ariH, 0.2, 0, 4.2, 0); ariH.setExpr('sad'); K.hands(ariH, -1.3); ariH.head.rotation.x = 0.35; test.visible = true; test.position.set(0.2, 2.5, 5.2); test.rotation.x = -0.5;
  BH[1].show(ariH, Math.round(lerp(60, 15, ease(seg(p, 0.3, 0.85)))), t);
  K.orbit(HM.cam, V(0.2, 3.9, 4.2), 7, 0, 0.3);
}));
// 20 a knock: grandma with soup
S.push(shot(HM, (t, d, p) => {
  place(rosaH, 3.0, 0, -2.6, 0.2); rosaH.setExpr('happy'); K.hands(rosaH, -1.2); hPot.visible = true; hPot.position.set(3.0, 1.95, -1.6); BH[2].show(rosaH, 90, t);
  place(ariH, 0.6, 0, 2.4, 2.6); ariH.setExpr(p > 0.4 ? 'surprised' : 'sad'); BH[1].show(ariH, 15, t);
  K.lens(HM, 46); K.orbit(HM.cam, V(1.8, 3.4, 0.2), 9.5, 20, 0.6);
}));
// 21 one hundred percent
S.push(shot(HM, (t, d, p) => {
  place(rosaH, 1.1, 0, 1.0, -0.6); K.hug(rosaH); rosaH.setExpr('happy'); BH[2].show(rosaH, 100, t, { dx: 0.5 });
  place(ariH, 0.1, 0, 1.2, 0.6); K.hug(ariH); ariH.setExpr('happy'); BH[1].show(ariH, Math.round(lerp(15, 100, ease(seg(p, 0.05, 0.55)))), t, { dx: -0.5, scale: 1.2 });
  K.lens(HM, 46); K.orbit(HM.cam, V(0.6, lerp(3.8, 4.4, ease(p)), 1.1), lerp(7, 10, ease(p)), 0, lerp(0.3, 1.0, p));
}, { push: 0 }));

export const scenes = K.finish(S);
