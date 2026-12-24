import * as K from './townkit.js';
const { V, look } = K;
const PL = K.plaza({ text: 'CAST TEST', color: '#7b2ff7', extras: 0, seed: 5 });
const all = K.ROLES.map((role, i) => PL.cast(role, 1000 + i * 37));
const label = (txt) => { const sp = K.sprite(txt, '#fff', 3.2); PL.prop(sp); return sp; };
const labels = all.map(av => label(av.role));
const S = Array.from({ length: 16 }, (_, g) => g).map(g => K.shot(PL, (t, d, p) => {
  all.slice(g * 2, g * 2 + 2).forEach((av, i) => { K.place(av, (i - 0.5) * 2.0, 0, 0, 0); av.setExpr(i % 3 ? 'smile' : 'happy'); K.idle(av, t, i); const lb = labels[g * 2 + i]; lb.visible = true; lb.position.set((i - 0.5) * 2.0, 4.75, 0); lb.scale.set(1.5, 0.375, 1); });
  look(PL.cam, V(0, 3.0, 9.5), V(0, 2.6, 0));
}));
export const scenes = K.finish(S);
