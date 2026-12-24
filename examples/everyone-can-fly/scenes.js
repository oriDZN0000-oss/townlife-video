import {
  THREE, clamp, lerp, ease, seg, easeOutBack, rng, V, vlerp, mat, box, canvasTex, textTex, glowSprite,
  makeAvatar, ME, townsperson, lights, town, room, park, crowd, tree, cloud, balloon, ladder, hoop, ball,
  rain, confetti, cam, look,
} from './lib.js';

export const scenes = [];

function partyHat(av) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 14), mat('#ff4f8b')); h.position.set(0.15, 1.6, 0); h.rotation.z = -0.25; av.head.add(h); const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat('#ffd93b')); p.position.set(0.25, 2.02, 0); av.head.add(p); }
function rope(scene) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), mat('#d8b27a')); m.castShadow = true; scene.add(m); return m; }
function setRope(m, a, b) { const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }

// 1. Hook: sky full of flyers, I'm on the ground
scenes.push((() => {
  const scene = new THREE.Scene(); town(scene, { seed: 3 }); lights(scene, { shadowSize: 30 });
  const me = makeAvatar(ME); scene.add(me.group);
  const flyers = crowd(scene, 34, 12, { fly: [6, 18], lanes: [-6, -3, 0, 3, 6], zmin: -70, zmax: 30 });
  const walkers = crowd(scene, 0, 1);
  const c = cam(55);
  return { scene, camera: c, update(t, d) {
    const p = t / d; flyers(t + 4);
    me.reset(); me.group.position.set(0, 0, 0); me.head.rotation.x = p < 0.7 ? -0.55 : lerp(-0.55, 0, ease(seg(p, 0.7, 0.8)));
    me.setExpr(p < 0.72 ? 'surprised' : 'deadpan');
    const e = ease(seg(p, 0.05, 0.7));
    look(c, vlerp(V(0, 2.2, 11), V(0, 3.8, 6.4), e), vlerp(V(0, 16, -12), V(0, 3.3, 0), e));
  } };
})());

// 2. Doors are on the roof
scenes.push((() => {
  const scene = new THREE.Scene(); const T = town(scene, { seed: 8, roofDoors: true }); lights(scene, { shadowSize: 30, target: V(-6, 0, -8) });
  const house = T.houses.filter(h => h.x < 0).sort((a, b) => Math.abs(a.z + 9) - Math.abs(b.z + 9))[0];
  const me = makeAvatar(ME); scene.add(me.group);
  const r = rng(21); const f1 = townsperson(r), f2 = townsperson(r); scene.add(f1.group, f2.group);
  const flyers = crowd(scene, 12, 44, { fly: [9, 16], lanes: [-4, 0, 4], zmin: -60, zmax: 20 });
  const c = cam(52);
  return { scene, camera: c, update(t, d) {
    const p = t / d; flyers(t);
    me.reset(); me.group.position.set(-5.4, 0.16, house.z + 3.5); me.group.rotation.y = p < 0.8 ? -Math.PI / 2 - 0.4 : lerp(-Math.PI / 2 - 0.4, 0.3, ease(seg(p, 0.8, 0.92)));
    me.head.rotation.x = p < 0.8 ? -0.6 : 0; me.setExpr(p < 0.6 ? 'confused' : 'deadpan');
    const door = V(house.x + 1.4, house.h + 0.55, house.z);
    for (const [f, off] of [[f1, 0], [f2, 0.25]]) {
      const k = ease(seg(p, 0.05 + off, 0.6 + off));
      f.reset(); const pos = vlerp(V(-4.5, 2.0, house.z + 1.5), door, k); pos.y += Math.sin(k * Math.PI) * 3;
      f.group.position.copy(pos); f.group.rotation.y = -Math.PI / 2 - 0.5; f.fly(t, lerp(0.6, 1.2, k)); f.group.scale.setScalar(k > 0.96 ? 0.01 : 1); f.setExpr('happy');
    }
    const e = ease(seg(p, 0, 0.75));
    look(c, vlerp(V(3.5, 3.5, house.z + 12), V(1.0, 5.5, house.z + 10), e), vlerp(V(-6, 4, house.z), V(-8, house.h * 0.75, house.z), e));
    if (p > 0.82) look(c, V(-3.2, 3.9, house.z + 7.6), V(-5.2, 3.4, house.z + 3.5));
  } };
})());

// 3. The ladder to school
scenes.push((() => {
  const scene = new THREE.Scene(); town(scene, { seed: 5 }); lights(scene, { shadowSize: 30, target: V(0, 6, -8) });
  const H = 44;
  box(14, H, 6, mat('#ffcf5a'), 0, H / 2, -10, scene);
  for (let y = 3; y < H - 1; y += 3) for (let x = -5; x <= 5; x += 2.5) if (Math.abs(x) > 1) box(1.4, 1.6, 0.1, mat('#9fd3ff', { roughness: 0.15 }), x, y, -6.95, scene);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshStandardMaterial({ map: textTex('SCHOOL', { bg: '#e53935', fg: '#ffffff' }) })); sign.position.set(0, 9.5, -6.9); scene.add(sign);
  ladder(scene, 0, -6.7, H - 2);
  const me = makeAvatar(ME); scene.add(me.group);
  const r = rng(31); const kids = [townsperson(r), townsperson(r), townsperson(r)]; kids.forEach(k => scene.add(k.group));
  const c = cam(52);
  return { scene, camera: c, update(t, d) {
    const p = t / d;
    const y = lerp(0.4, 7.5, ease(seg(p, 0, 1)));
    me.reset(); me.group.position.set(0, y, -6.2); me.group.rotation.y = Math.PI; me.climb(t);
    me.head.rotation.y = p > 0.55 ? -2.0 * ease(seg(p, 0.55, 0.65)) : 0; me.setExpr(p > 0.55 ? 'deadpan' : 'determined');
    kids.forEach((k, i) => {
      k.reset(); const ky = (t * (7 + i * 2) + i * 6) % 40 - 2; k.group.position.set(-5 + i * 1.5, ky, -5.2);
      k.group.rotation.y = 0; k.fly(t + i, 0); k.arms[1].rotation.x = 0; k.wave(t + i, 1); k.setExpr('happy');
    });
    look(c, V(lerp(6.5, 4.2, p), y + 3.0, -0.8), V(0, y + 2.6, -6.4));
  } };
})());

// 4. Basketball is not fair
scenes.push((() => {
  const scene = new THREE.Scene(); park(scene, { seed: 4 }); lights(scene, { target: V(0, 0, -3) });
  const court = new THREE.Mesh(new THREE.PlaneGeometry(14, 16), new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (c, w) => { c.fillStyle = '#3f8fd8'; c.fillRect(0, 0, w, w); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(20, 20, w - 40, w - 40); c.beginPath(); c.arc(w / 2, 20, 150, 0, Math.PI); c.stroke(); }) }));
  court.rotation.x = -Math.PI / 2; court.position.set(0, 0.02, -2); court.receiveShadow = true; scene.add(court);
  const rim = hoop(scene, 0, -6.5);
  const b = ball(scene);
  const r = rng(41); const dunker = townsperson(r); scene.add(dunker.group);
  const hovers = [townsperson(r), townsperson(r)]; hovers.forEach(h => scene.add(h.group));
  const me = makeAvatar(ME); scene.add(me.group);
  const c = cam(52);
  return { scene, camera: c, update(t, d) {
    const p = t / d;
    me.reset(); me.group.position.set(1.0, 0, -2.4); me.group.rotation.y = Math.PI * 0.85;
    const hop = Math.abs(Math.sin(t * 7)) * 0.7; me.group.position.y += p < 0.62 ? hop : 0;
    me.arms[0].rotation.x = me.arms[1].rotation.x = p < 0.62 ? -2.9 : 0; me.setExpr(p < 0.62 ? 'determined' : 'deadpan');
    if (p >= 0.62) me.group.rotation.y = lerp(Math.PI * 0.85, 0.2, ease(seg(p, 0.62, 0.7)));
    const k = ease(seg(p, 0.0, 0.5));
    dunker.reset(); const dp = vlerp(V(5, 3, 2), V(0.3, 7.6, -5.4), k); dp.y += Math.sin(k * Math.PI) * 2;
    dunker.group.position.copy(dp); dunker.group.rotation.y = -2.5; dunker.fly(t, lerp(1.0, 0.2, k)); dunker.setExpr('happy');
    if (p < 0.5) { b.position.set(dp.x, dp.y + 4.2, dp.z + 0.3); }
    else { const ft = (p - 0.5) * d; const by = 6.6 - 9.8 * ft * ft; b.position.set(0, by > 0.42 ? by : 0.42 + Math.abs(Math.sin(ft * 9)) * 1.2 * Math.exp(-ft * 2), -6.5 + ft * 1.5); }
    hovers.forEach((h, i) => { h.reset(); h.group.position.set(i ? -2.6 : 2.8, 4.5 + i, -4); h.group.rotation.y = i ? 0.5 : -0.5; h.hover(t + i); h.cheer(t + i); h.setExpr('happy'); });
    if (p < 0.64) look(c, V(-1.2, 4.2, 9.5), V(0.3, 5.0, -4));
    else look(c, V(1.6, 3.8, 3.4), V(1.0, 3.35, -2.4));
  } };
})());

// 5. Birthday party on a cloud
scenes.push((() => {
  const scene = new THREE.Scene(); town(scene, { seed: 14 }); lights(scene, { shadowSize: 30, target: V(0, 0, 2) });
  const party = new THREE.Group(); party.position.set(0, 17, -12); scene.add(party);
  const cm = mat('#ffffff', { roughness: 0.9, emissive: '#ffffff', emissiveIntensity: 0.45 });
  box(13, 1.5, 8, cm, 0, 0, 0, party);
  for (const [x, z, s] of [[-6, 2, 1.6], [6, 2, 1.5], [-5, -3, 1.8], [5.5, -3, 1.7], [0, 3.6, 1.4]]) box(3 * s, 1.6 * s, 2.6 * s, cm, x, -0.4, z, party);
  box(3, 0.9, 1.6, mat('#ff8fb1'), 0, 1.2, -1, party);
  const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.7, 20), mat('#fff1b8')); cake.position.set(0, 2.0, -1); party.add(cake);
  ['#ff5a5f', '#3a86ff', '#ffd93b', '#06d6a0', '#f15bb5'].forEach((col, i) => balloon(party, -4.5 + i * 2.2, 5.2 + (i % 2) * 0.6, -2.6, col));
  const r = rng(51); const guests = Array.from({ length: 5 }, () => townsperson(r));
  guests.forEach((g, i) => { g.group.position.set(-4 + i * 2, 0.75, 0.6 + (i % 2) * 1.2); g.baseY = 0.75; party.add(g.group); partyHat(g); });
  const me = makeAvatar(ME); scene.add(me.group); partyHat(me);
  const myBalloon = balloon(scene, 1.6, 5.4, 2.4, '#ff5a5f');
  const c = cam(52);
  return { scene, camera: c, update(t, d) {
    const p = t / d;
    guests.forEach((g, i) => { g.reset(); g.cheer(t + i); g.setExpr('happy'); });
    me.reset(); me.group.position.set(0.6, 0, 2.4); me.arms[1].rotation.z = 0.6; me.setExpr('sad');
    myBalloon.position.y = 5.4 + Math.sin(t * 2) * 0.1;
    if (p < 0.5) { me.group.rotation.y = Math.PI; me.head.rotation.x = -0.5; look(c, V(-3.0, 4.5, 15), V(0, 13, -10)); }
    else { me.group.rotation.y = 0.15; me.head.rotation.x = -0.45; me.head.rotation.y = 0.0; look(c, vlerp(V(0.9, 2.6, 7.5), V(0.8, 2.9, 6.2), seg(p, 0.5, 1)), V(0.6, 3.6, 2.4)); }
  } };
})());

// 6. Homemade wings
scenes.push((() => {
  const scene = new THREE.Scene(); park(scene, { seed: 9 }); lights(scene, { target: V(0, 0, 2) });
  box(1.6, 1.2, 1.6, mat('#c99a5e'), 0, 0.6, 0, scene);
  const me = makeAvatar(ME); scene.add(me.group);
  const wings = me.arms.map((a, i) => { const w = box(0.08, 1.2, 2.4, mat('#c99a5e'), (i ? 1 : -1) * 0.3, -0.7, -0.6, a); return w; });
  const r = rng(66); const fl = crowd(scene, 6, 91, { fly: [7, 12], lanes: [-6, 6], zmin: -40, zmax: 20 });
  const c = cam(50);
  return { scene, camera: c, update(t, d) {
    const p = t / d; fl(t);
    me.reset();
    const flap = Math.sin(t * (p < 0.42 ? 9 : 22));
    if (p < 0.42) { me.group.position.set(0, 1.2, 0); me.setExpr('determined'); }
    else if (p < 0.62) { const k = seg(p, 0.42, 0.62); me.group.position.set(0, 1.2 + Math.sin(k * Math.PI) * 1.6 - k * 1.2, k * 2.6); me.group.rotation.x = k * 1.2; me.setExpr('surprised'); }
    else { me.group.position.set(0, 0.34, 2.6); me.group.rotation.x = Math.PI / 2; me.setExpr('deadpan'); me.head.rotation.x = p > 0.8 ? -1.1 * ease(seg(p, 0.8, 0.9)) : 0; }
    const flying = p < 0.62;
    me.arms[0].rotation.z = flying ? -1.3 - 0.6 * flap : -0.2; me.arms[1].rotation.z = flying ? 1.3 + 0.6 * flap : 0.2;
    if (!flying) { me.arms[0].rotation.x = me.arms[1].rotation.x = -2.9; wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * 0.5; }); }
    if (p < 0.62) look(c, vlerp(V(7.5, 3.6, 4.5), V(6.5, 3.2, 6.5), seg(p, 0, 0.62)), V(0, 2.4, 1.2));
    else look(c, vlerp(V(5.0, 3.0, 10.5), V(2.4, 2.2, 10.0), ease(seg(p, 0.62, 0.9))), V(0, 0.6, 4.6));
  } };
})());

// 7. The storm
scenes.push((() => {
  const scene = new THREE.Scene(); town(scene, { seed: 3, mood: 'storm' }); lights(scene, { mood: 'storm', shadowSize: 30 });
  const rn = rain(scene, 700, 40, 0.45);
  const r = rng(71); const blown = Array.from({ length: 12 }, (_, i) => { const a = townsperson(r); a.setExpr('shock'); scene.add(a.group); return { a, y: 4 + r() * 8, z: -10 + r() * 12, sp: 9 + r() * 6, off: r() * 60, ph: r() * 6 }; });
  const me = makeAvatar(ME); scene.add(me.group);
  const c = cam(55);
  return { scene, camera: c, update(t, d) {
    const p = t / d; rn(t, 0, -4);
    blown.forEach(b => { b.a.reset(); b.a.group.position.set(-16 + ((t * b.sp * 0.6 + b.off) % 32), b.y + Math.sin(t * 2 + b.ph) * 1.5, b.z); b.a.tumble(t + b.ph, 5); b.a.group.rotation.y = Math.PI / 2; });
    me.reset(); me.group.position.set(-2.2, 0, 3.6); me.group.rotation.y = 0.5; me.arms[0].rotation.x = me.arms[1].rotation.x = -1.4; me.group.rotation.z = -0.12; me.setExpr('shock');
    look(c, vlerp(V(2, 3.4, 13), V(0.5, 3.8, 11), ease(p)), V(-1.5, 4.6, -4));
  }, dom(t, d) { const p = t / d; const f = Math.max(Math.max(0, 1 - Math.abs(p - 0.1) * 25), Math.max(0, 1 - Math.abs(p - 0.62) * 30)); return { flash: f * 0.85, shake: 3, tint: 'rgba(20,30,60,0.18)' }; } };
})());

// 8. Pulling everyone down
scenes.push((() => {
  const scene = new THREE.Scene(); town(scene, { seed: 3, mood: 'storm' }); lights(scene, { mood: 'storm', shadowSize: 30 });
  const rn = rain(scene, 600, 40, 0.45);
  const rp = rope(scene);
  const r = rng(81); const hang = Array.from({ length: 4 }, () => { const a = townsperson(r); scene.add(a.group); return a; });
  const me = makeAvatar(ME); scene.add(me.group);
  const c = cam(55);
  return { scene, camera: c, update(t, d) {
    const p = t / d; rn(t, 0, -3);
    me.reset(); me.group.position.set(0.6, 0, 1.0); me.group.rotation.y = Math.PI - 0.35; me.pull(t); me.setExpr('determined');
    const A = V(0.15, 4.4, -0.2);
    const pullK = ease(seg(p, 0.35, 0.95));
    const B = vlerp(V(-6, 17, -12), V(-3.5, 5.5, -6), pullK);
    setRope(rp, A, B);
    hang.forEach((a, i) => {
      const f = 0.4 + i * 0.18; const P = vlerp(A, B, f);
      a.reset(); a.group.position.set(P.x, Math.max(0, P.y - 4.25), P.z); a.group.rotation.y = 0.6;
      a.arms[0].rotation.x = a.arms[1].rotation.x = -Math.PI; a.legs[0].rotation.x = 0.5 * Math.sin(t * 6 + i); a.legs[1].rotation.x = -0.5 * Math.sin(t * 6 + i);
      a.group.rotation.z = 0.25 * Math.sin(t * 3 + i) * (1 - pullK * 0.7);
      a.setExpr(pullK > 0.8 ? 'happy' : 'shock');
    });
    look(c, vlerp(V(6.5, 3.4, 9), V(6.0, 3.4, 9.5), ease(p)), vlerp(V(-2, 7.5, -5), V(-1.5, 3.4, -3), ease(p)));
  }, dom(t, d) { const p = t / d; return { flash: Math.max(0, 1 - Math.abs(p - 0.17) * 25) * 0.85, shake: 2.5 * (1 - p), tint: 'rgba(20,30,60,0.15)' }; } };
})());

// 9. The Anchor
scenes.push((() => {
  const scene = new THREE.Scene(); town(scene, { seed: 3 }); lights(scene, { shadowSize: 30 });
  const me = makeAvatar(ME); scene.add(me.group);
  const r = rng(91);
  const lifters = Array.from({ length: 4 }, () => { const a = townsperson(r); scene.add(a.group); return a; });
  const bannerHolders = [townsperson(r), townsperson(r)]; bannerHolders.forEach(a => scene.add(a.group));
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.8), new THREE.MeshStandardMaterial({ map: textTex('THE ANCHOR', { bg: '#ffd93b', fg: '#e53935', font: '900 130px "Arial Black", Arial' }), side: THREE.DoubleSide })); scene.add(banner);
  const ground = crowd(scene, 14, 93, { lanes: [-5.2, 5.2, -3, 3], zmin: -14, zmax: -2 });
  const conf = confetti(scene, 200, 7, [16, 8]);
  const c = cam(55);
  return { scene, camera: c, update(t, d) {
    const p = t / d;
    const people = ground(0); people.forEach((q, i) => { q.av.reset(); q.av.group.position.set(q.x, 0, q.z0); q.av.group.rotation.y = 0; q.av.cheer(t + i); q.av.setExpr('happy'); });
    const y = lerp(0, 6, ease(seg(p, 0.05, 0.6)));
    me.reset(); me.group.position.set(0, y + 0.3, 0); me.cheer(t); me.group.position.y = y + 0.3; me.setExpr('happy');
    lifters.forEach((a, i) => { a.reset(); const ang = i * Math.PI / 2 + 0.6; a.group.position.set(Math.cos(ang) * 1.6, y - 1.6 + 0.2 * Math.sin(t * 3 + i), Math.sin(ang) * 1.6); a.group.rotation.y = -ang + Math.PI / 2; a.arms[0].rotation.x = a.arms[1].rotation.x = -2.5; a.setExpr('happy'); });
    const by = y + 6.2;
    bannerHolders.forEach((a, i) => { a.reset(); a.group.position.set(i ? 3.8 : -3.8, by - 3.6, -1); a.hover(t + i); a.arms[i ? 0 : 1].rotation.z = (i ? -1 : 1) * 2.4; a.setExpr('happy'); });
    banner.position.set(0, by, -1); banner.rotation.z = Math.sin(t * 2) * 0.04;
    conf(t - 0.2, 0, y, 0);
    look(c, V(0, y + 3.6, 15), V(0, y + 3.8, 0));
  } };
})());

// 10. Woke up floating
scenes.push((() => {
  const scene = new THREE.Scene();
  room(scene, { wall: '#2b3263', side: '#262c58', floor: '#4b3f63', ceiling: '#22284f', floorTex: 'wood', ambient: 0.55, light: 0.5, lightColor: '#9fb4ff' });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (c, w) => { c.fillStyle = '#121a45'; c.fillRect(0, 0, w, w); c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(170, 80, 34, 0, 7); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 20; i++) c.fillRect((i * 53) % w, (i * 97) % 200, 3, 3); c.strokeStyle = '#8a6a4a'; c.lineWidth = 14; c.strokeRect(0, 0, w, w); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, w); c.moveTo(0, w / 2); c.lineTo(w, w / 2); c.stroke(); }) }));
  win.position.set(3.5, 5.2, -4.0); scene.add(win);
  const moon = new THREE.DirectionalLight('#b8c8ff', 0.9); moon.position.set(4, 8, 3); scene.add(moon);
  box(3.2, 0.8, 4.6, mat('#8b5a3c'), 0, 0.4, -0.6, scene); box(3.0, 0.5, 4.4, mat('#ffffff'), 0, 1.05, -0.6, scene); box(3.2, 2.0, 0.3, mat('#8b5a3c'), 0, 1.4, -3.0, scene);
  box(1.6, 0.4, 0.9, mat('#e8eefc'), 0, 1.5, -2.4, scene);
  const blanket = box(3.1, 0.25, 2.6, mat('#3a86ff'), 0, 1.45, 0.4, scene);
  const me = makeAvatar(ME); scene.add(me.group);
  const glow = glowSprite('rgba(170,200,255,0.9)', 5); scene.add(glow);
  const sparkle = Array.from({ length: 14 }, (_, i) => { const s = glowSprite('rgba(255,255,220,1)', 0.35); scene.add(s); return s; });
  const c = cam(50);
  return { scene, camera: c, update(t, d) {
    const p = t / d;
    const rise = ease(seg(p, 0.3, 0.85));
    const y = 1.55 + rise * 2.4;
    me.reset(); me.group.position.set(0, y, 1.0); me.group.rotation.x = -Math.PI / 2; me.group.rotation.z = 0.05 * Math.sin(t * 2) * rise;
    me.setExpr(p < 0.45 ? 'sleep' : 'shock');
    blanket.position.y = 1.45 + rise * 0.3; blanket.rotation.x = -rise * 0.25;
    glow.position.set(0, y - 0.6, -0.8); glow.material.opacity = rise;
    sparkle.forEach((s, i) => { const a = i / sparkle.length * Math.PI * 2 + t; s.position.set(Math.cos(a) * 1.8, y + 0.2 + Math.sin(t * 3 + i) * 0.3, -0.8 + Math.sin(a) * 2.2); s.material.opacity = rise; });
    if (p < 0.5) look(c, vlerp(V(6.5, 4.2, 4.0), V(5.0, 4.4, 2.2), seg(p, 0, 0.5)), V(0, 1.6, -0.8));
    else look(c, V(0.6, y + 3.4, -0.6), V(0, y + 0.35, -1.85));
  } };
})());
