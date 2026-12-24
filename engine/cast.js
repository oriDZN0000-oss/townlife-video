// TownLife supporting cast: random-looking NPCs from cast.json (never the user's ME hero).
//   import { member, randomCast, ROLES } from './cast.js';
//   const gran = member('grandma', 7);            // -> avatar (makeAvatar result), same look for the same seed
//   const kids = randomCast(42, 3, { roles: ['kid_girl', 'bully'] });   // -> [{role, name, age, voice, av}]
//   const opts = memberOpts('police', 3);         // raw makeAvatar options if you want to tweak before building
// Every role's 'vary' fields are picked from the seed, so a new seed = a new person.
import { makeAvatar, rng, DECOR } from './lib.js';
// printed uniforms per role; everyone else gets a random print (extra: { decor: 'star' | ... | null })
const UNIFORM = { mayor: 'suit', principal: 'suit', police: 'police', firefighter: 'fire', doctor: 'medic', nurse: 'medic', scientist: 'pocket', chef: 'chef', mailman: 'mail', shopkeeper: 'apron', farmer: 'overalls', bus_driver: 'zip', coach: 'split', librarian: 'pocket', teacher: 'pocket', dad: 'flannel' };

const DATA = await (await fetch('./cast.json')).json();
export const ROLES = Object.keys(DATA.roles);
export const CAST = DATA;

const pick = (r, a) => a[Math.floor(r() * a.length)];

export function memberOpts(role, seed = 1, extra = {}) {
  const R = DATA.roles[role];
  if (!R) throw new Error('unknown cast role ' + role + ' (have: ' + ROLES.join(', ') + ')');
  const r = rng(seed * 7919 + role.length * 131);
  const o = {
    roblox: false, eyeStyle: 'oval', eye: '#141414', brow: '#2a1a10',
    skin: pick(r, DATA.skins), hairColor: R.hairColor || pick(r, DATA.hairColors),
    shirt: pick(r, DATA.shirts), pants: pick(r, DATA.pants), shoes: pick(r, ['#ffffff', '#222222', '#e53935', '#3a86ff', '#f4f4f4']),
    sleeve: 'long', expr: 'smile', seed: Math.floor(r() * 1000),
    iris: pick(r, DATA.irises || ['#5a3418']),
  };
  for (const [k, choices] of Object.entries(R.look || {})) o[k] = pick(r, choices);
  for (const k of Object.keys(o)) {
    if (o[k] === '@shirt') o[k] = o.shirt;
    else if (o[k] === '@hair') o[k] = o.hairColor;
    else if (o[k] === '@jacket') o[k] = pick(r, DATA.jackets || ['#2b2d42']);
    else if (o[k] === null) delete o[k];
  }
  o.brow = o.hairColor === '#ececec' || o.hairColor === '#d8d8d8' ? '#9a9a9a' : '#2a1a10';
  o.decor = UNIFORM[role] || DECOR[(seed * 7 + role.length * 3) % DECOR.length];
  return { ...o, ...extra };
}

export function member(role, seed = 1, extra = {}) {
  const av = makeAvatar(memberOpts(role, seed, extra));
  const s = DATA.roles[role].scale; if (s) { av.baseScale = s; av.group.scale.setScalar(s); }
  av.role = role;
  return av;
}

export function info(role, seed = 1) {
  const R = DATA.roles[role], r = rng(seed * 104729 + 17);
  return { role, name: pick(r, R.names), age: R.age[0] + Math.floor(r() * (R.age[1] - R.age[0] + 1)), voice: R.voice, label: R.label };
}

// n random people. o.roles = roles that must be included first; o.exclude = roles to skip.
export function randomCast(seed, n = 3, o = {}) {
  const r = rng(seed * 31 + 5), want = [...(o.roles || [])], ex = new Set([...(o.exclude || []), ...want]);
  const pool = ROLES.filter(k => !ex.has(k));
  while (want.length < n && pool.length) want.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return want.map((role, i) => ({ ...info(role, seed + i), av: member(role, seed + i * 13) }));
}

// a crowd of plain townsfolk from random roles (kids and grown-ups mixed)
export function crowdOf(seed, n = 6, roles = ['kid_girl', 'kid_boy', 'bff', 'nerd', 'neighbor', 'mom', 'dad', 'teen_girl', 'skater']) {
  const r = rng(seed * 17 + 3);
  return Array.from({ length: n }, (_, i) => member(pick(r, roles), seed * 100 + i));
}
