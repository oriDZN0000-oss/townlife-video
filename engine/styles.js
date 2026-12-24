// 14 visual styles. story.json "style": "<name>"; the same scenes.js renders in every style.
// flat = toon shading steps, fps = stepped animation, frag = GLSL run on the finished picture (c = colour, uv, px = one pixel).
import * as THREE from 'three';
const RAW = await fetch('story.json').then(r => r.json()).catch(() => ({}));
const ALIAS = { '': '3d', roblox: '3d', cartoon: '2d', flat: '2d', classic: 'old', oldroblox: 'old', '2008': 'old', supermario: 'mario', platformer: 'mario', '8bit': 'pixel', retro: 'pixel', bw: 'film', blackandwhite: 'film', silent: 'film', oldfilm: 'film', claymation: 'clay', stopmotion: 'clay', cyberpunk: 'neon', scary: 'horror', '80s': 'vhs', '90s': 'vhs', papercut: 'paper', pencil: 'sketch', drawing: 'sketch', manga: 'anime' };
const norm = s => { const k = String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); return ALIAS[k] ?? k; };
export const STYLES = {
  '3d': {},
  '2d': { tele: 4, noShadow: true, flat: [0.97, 1.03], fps: 15, frag: 'c = sat(c, 1.25); c = mix(c, vec3(.09,.06,.12), edge(uv, 3.6));' },
  old: { flat: [0.72, 0.88, 1.0], noShadow: true, frag: 'vec2 g = vec2(400.,711.); c = tex((floor(uv*g)+.5)/g); c = floor(c*28.+.5)/28.; c = sat(c, .92);' },
  mario: { hud: 'mario', frag: 'c = sat(c, 1.3); c = pow(c, vec3(.93)); c = mix(c, vec3(.16,.09,.12), .55*edge(uv, 1.8));' },
  pixel: { fps: 12, flat: [0.7, 1.0], frag: 'vec2 g = vec2(135.,240.); vec2 q = (floor(uv*g)+.5)/g; c = tex(q); float b = mod(floor(uv.x*g.x)+floor(uv.y*g.y),2.)-.5; c = sat(c,1.25); c = floor(c*6.+.5+b*.35)/6.; c = mix(c, vec3(.08,.06,.14), step(.5, edge(q, 7.))); ' },
  comic: { flat: [0.62, 0.86, 1.05], cap: 'font-family:"Comic Sans MS";text-transform:uppercase;color:#ffe53b', frag: 'c = sat(c,1.3); c = floor(c*7.+.5)/7.; float l = luma(c); vec2 h = mat2(.707,.707,-.707,.707)*(uv/px)/13.; float d = length(fract(h)-.5); c = mix(c, c*.68, smoothstep(.02,-.02, d-.52*(1.-smoothstep(.15,.85,l)))); c = mix(c, vec3(.03), edge(uv, 4.)); c *= vec3(1.,.985,.94);' },
  anime: { flat: [0.76, 1.06], bloom: 0.22, frag: 'float l = luma(c); c = mix(c*vec3(.86,.84,1.12), c*vec3(1.07,1.02,.98), smoothstep(.2,.7,l)); c = sat(c,1.16); c += vec3(1.,.72,.62)*.16*pow(clamp(uv.x*.6+uv.y-.55,0.,1.),1.5); c = mix(c, vec3(.27,.13,.2), edge(uv, 1.7));' },
  clay: { fps: 12, matte: true, frag: 'vec2 w = vec2(noise(uv*vec2(26.,46.)+floor(time*12.)*3.1), noise(uv*vec2(26.,46.)+9.+floor(time*12.)*3.1))-.5; c = tex(uv+w*px*5.); float a = noise(uv*vec2(60.,106.)), b = noise(uv*vec2(60.,106.)+vec2(.3,-.3)); c *= 1.+(a-b)*.2*step(dep(uv),60.); float f = noise(uv*vec2(20.,190.)); c *= 1.+(f-.5)*.07; c = sat(c,.94)*vec3(1.03,.995,.94);' },
  neon: { flat: [0.4, 0.75, 1.05], dim: 0.8, bloom: 0.25, frag: 'float l = luma(c); c = sat(c,1.2)*vec3(.62,.44,.92); c += pow(l,3.)*vec3(.12,.05,.22); vec3 k = mix(vec3(1.,.12,.78), vec3(.1,.95,1.), smoothstep(.2,.8,uv.y+.25*sin(uv.x*4.+time))); float g = 0.; for (int i=0;i<8;i++){ float a=float(i)*.785; g += edge(uv+vec2(cos(a),sin(a))*px*9., 2.); } c += k*g*.11; c = mix(c, k*1.15, edge(uv, 3.2));' },
  horror: {  frag: 'float l = luma(c); c = mix(vec3(l), c, .42)*vec3(.62,.82,.78); c = pow(c, vec3(1.2))*1.15; float v = length((uv-vec2(.5,.52))*vec2(1.25,1.)); c *= mix(.10,1.,smoothstep(.70,.2,v))*(.94+.06*sin(time*13.)*sin(time*3.7)); c += (hash(uv*900.+time)-.5)*.07;' },
  vhs: { hud: 'vhs', frag: 'float y = floor(uv.y*320.); vec2 u = uv; u.x += (hash(vec2(y,floor(time*24.)))-.5)*.003 + .012*smoothstep(.985,1.,sin(uv.y*7.+time*1.7)); c = vec3(tex(u+vec2(.0055,0.)).r, tex(u).g, tex(u-vec2(.0055,0.)).b); c = mix(c, tex(u+vec2(.004,0.)), .3); c *= .9+.1*sin(uv.y*1920.*1.05); c = c*.92+.05; c = sat(c,1.12); float tr = step(uv.y,.035)*hash(vec2(floor(uv.x*90.),y+time)); c = mix(c, vec3(.9), tr*.6); c += (hash(uv*700.+time)-.5)*.08;' },
  paper: { tele: 3, fps: 12, flat: [0.88, 1.03], frag: 'float d0 = dep(uv), o = 0., s = 0.; for (int i=0;i<12;i++){ float a=float(i)*.5236; o = max(o, step(dep(uv+vec2(cos(a),sin(a))*px*7.), d0*.93)); } s = step(dep(uv+vec2(-13.,15.)*px), d0*.93); c = sat(c,1.08); c = mix(c, c*.66, s*(1.-o)); c = mix(c, vec3(.99,.98,.95), o); c *= .95+.09*noise(uv*vec2(260.,460.))-.03*noise(uv*vec2(30.,54.));' },
  sketch: { fps: 8, flat: [0.6, 0.85, 1.05], frag: 'vec2 w = (vec2(noise(uv*vec2(14.,25.)+floor(time*8.)*5.), noise(uv*vec2(14.,25.)+7.+floor(time*8.)*5.))-.5)*px*7.; vec3 k = tex(uv+w); float l = luma(k); vec3 p = vec3(.975,.96,.92)-.05*noise(uv*vec2(240.,430.)); vec2 q = uv/px; float h1 = smoothstep(.35,.0,abs(fract((q.x+q.y)/13.)-.5)), h2 = smoothstep(.35,.0,abs(fract((q.x-q.y)/13.)-.5)); c = mix(p, p*sat(k,1.1), .55); c *= 1.-.42*h1*smoothstep(.62,.35,l); c *= 1.-.4*h2*smoothstep(.38,.15,l); c = mix(c, vec3(.17,.16,.2), .9*edge(uv+w, 2.3));' },
  film: { fps: 16, cap: 'font-family:Georgia,serif;font-weight:700;color:#fff', frag: 'float ft = floor(time*16.); vec2 u = uv+vec2(hash(vec2(ft,1.))-.5, hash(vec2(ft,2.))-.5)*px*4.; float l = luma(tex(u)); l = smoothstep(.04,.93,l); l *= .93+.09*hash(vec2(ft,3.)); l += (hash(uv*800.+ft)-.5)*.13; float sx = hash(vec2(floor(ft/5.),4.)); l += .28*smoothstep(.0014,0.,abs(uv.x-sx)); l -= .5*step(.9992,hash(floor(uv*vec2(120.,213.))+ft)); l *= smoothstep(.95,.35,length((uv-.5)*vec2(1.2,1.))); c = vec3(l)*vec3(1.05,.99,.88);' },
};
export const STYLE = (() => { const s = norm(new URLSearchParams(location.search).get('style') || RAW.style); if (!STYLES[s]) throw new Error('unknown style "' + s + '" (have: ' + Object.keys(STYLES).join(', ') + ')'); return s; })();

const LIB = `
uniform sampler2D tDiffuse, tN, tD; uniform float time, near, far; varying vec2 vUv; const vec2 px = vec2(1./1080., 1./1920.);
vec3 tex(vec2 u){ return texture2D(tDiffuse, clamp(u, .001, .999)).rgb; }
float luma(vec3 c){ return dot(c, vec3(.299,.587,.114)); } vec3 sat(vec3 c, float k){ return clamp(mix(vec3(luma(c)), c, k), 0., 1.); }
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float dep(vec2 u){ float z = texture2D(tD, clamp(u,.001,.999)).x*2.-1.; return min(90., 2.*near*far/(far+near-z*(far-near))); }
float edge(vec2 u, float r){ float d = dep(u), e = 0.; vec3 n = texture2D(tN,u).xyz; for (int i=0;i<4;i++){ vec2 o = (i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1))*px*r; float q = dep(u+o); e = max(e, smoothstep(.035,.07, (q-d)/d)); e = max(e, .8*smoothstep(.55,.95, distance(n, texture2D(tN,u+o).xyz))*step(abs(q-d)/d,.3)); } return e*smoothstep(80.,30.,d); }
`;
// toon steps: keeps each material (and its live colour changes) and only snaps the amount of light
function toon(m, steps) {
  if (!m || m._toon || !(m.isMeshStandardMaterial)) return; m._toon = true; m.roughness = 1; m.envMapIntensity = 0;
  const n = steps.length, code = steps.map((v, i) => i ? `k = mix(k, ${v.toFixed(3)}, smoothstep(${(0.30 + 0.38 * i / n).toFixed(3)}, ${(0.33 + 0.38 * i / n).toFixed(3)}, li));` : `float k = ${v.toFixed(3)};`).join(' ');
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float ld = max(.004, dot(diffuseColor.rgb, vec3(.3,.59,.11))); float li = dot(outgoingLight, vec3(.3,.59,.11))/ld; ${code} outgoingLight = diffuseColor.rgb*k + totalEmissiveRadiance; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'toon' + steps.join(); m.needsUpdate = true;
}
// prepares the scenes and returns { step(t), pass(scene, camera, t) } or null for plain 3d
export function applyStyle(renderer, scenes, ShaderPass, composer) {
  const Y = STYLES[STYLE]; if (STYLE === '3d') return null;
  const cut = new THREE.Plane(); if (Y.tele) renderer.localClippingEnabled = true;
  const floor = o => o.isMesh && !o.isInstancedMesh && ((o.geometry.type === 'PlaneGeometry' && Math.abs(o.rotation.x + Math.PI / 2) < 0.01) || (o.scale.y <= 0.2 && o.position.y < 0.3 && o.scale.x * o.scale.z > 20));
  const seen = new Set(), hide = new Map();
  for (const S of scenes) { if (seen.has(S.scene)) continue; seen.add(S.scene); const h = [];
    S.scene.traverse(o => { if (o.isLight && Y.dim) o.intensity *= Y.dim; if (o.isLight && Y.noShadow) o.castShadow = false;
      if (Y.tele && o.material && !Array.isArray(o.material)) { if (floor(o)) { if (o.material.clippingPlanes || o.scale.y <= 0.2) { o.material = o.material.clone(); o.material.clippingPlanes = null; } o.material._floor = true; } else if (!o.isSprite && !o.material._floor) o.material.clippingPlanes = [cut]; }
      const M = o.material ? [].concat(o.material) : []; for (const m of M) { if (Y.flat) toon(m, Y.flat); if (Y.matte && m.isMeshStandardMaterial) { m.roughness = 1; m.envMapIntensity = 0.3; if ('clearcoat' in m) m.clearcoat = 0; } }
      if (o.isSprite || M.some(m => m.transparent)) h.push(o); }); hide.set(S.scene, h); }
  const nrt = new THREE.WebGLRenderTarget(1080, 1920, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); nrt.depthTexture = new THREE.DepthTexture(1080, 1920); nrt.depthTexture.type = THREE.UnsignedIntType;
  const nm = new THREE.MeshNormalMaterial(); if (Y.tele) nm.clippingPlanes = [cut];
  const sp = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tN: { value: nrt.texture }, tD: { value: nrt.depthTexture }, time: { value: 0 }, near: { value: 0.1 }, far: { value: 500 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: LIB + `void main(){ vec2 uv = vUv; vec3 c = tex(uv); ${Y.frag} gl_FragColor = vec4(clamp(c,0.,1.),1.); }` });
  composer.addPass(sp);
  const sub = document.getElementById('sub'); if (Y.cap) sub.style.cssText += ';' + Y.cap;
  const hud = document.createElement('div'); document.getElementById('stage').insertBefore(hud, sub);
  hud.style.cssText = 'position:absolute;left:24px;right:24px;top:22px;display:flex;justify-content:space-between;font:700 24px Consolas,monospace;color:#fff;-webkit-text-stroke:5px #1b1020;paint-order:stroke fill;';
  let tc = null, fog = null; const moved = [], A = new THREE.Vector3(), F = new THREE.Vector3();
  // near-flat picture (2d, paper): the camera moves far back with a long lens; what was behind it stays clipped away
  const flatCam = (scene, cam) => { cam.updateMatrixWorld(); cam.getWorldDirection(F); let d0 = 10, best = 1e9; scene.traverseVisible(o => { if (!o.userData.avatar) return; o.getWorldPosition(A); A.y += 2.6; A.sub(cam.position); const z = A.dot(F); if (z < 1.5) return; const off = Math.sqrt(Math.max(0, A.lengthSq() - z * z)) / z + z * 0.01; if (off < best) { best = off; d0 = z; } });
    tc = cam.clone(); const D = d0 * (Y.tele - 1); tc.position.addScaledVector(F, -D); tc.near = 0.5; if (scene.fog) { fog = [scene.fog, scene.fog.near, scene.fog.far]; scene.fog.near += D; scene.fog.far += D; } cut.setFromNormalAndCoplanarPoint(F, A.copy(cam.position).addScaledVector(F, 0.4)); tc.far = cam.far + D; tc.fov = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) / Y.tele) * 180 / Math.PI; if (cam.view) tc.view = { ...cam.view }; tc.updateProjectionMatrix(); tc.updateMatrixWorld();
    scene.traverseVisible(o => { if (!o.isSprite || o.material.depthTest) return; o.getWorldPosition(A); A.sub(cam.position); const z = A.dot(F); if (z < 0.2 || o.parent !== scene) return; const m = (z + D) / (z * Y.tele); moved.push([o, o.position.clone(), o.scale.clone()]); o.position.copy(cam.position).addScaledVector(F, z).addScaledVector(A.addScaledVector(F, -z), m); o.scale.multiplyScalar(m); });   // labels keep their place on screen
    return tc; };
  return {
    camera: (scene, cam) => Y.tele ? flatCam(scene, cam) : cam,
    bloom: Y.bloom, step: t => { if (fog) { fog[0].near = fog[1]; fog[0].far = fog[2]; fog = null; } while (moved.length) { const [o, p, s] = moved.pop(); o.position.copy(p); o.scale.copy(s); } return Y.fps ? Math.floor(t * Y.fps + 1e-6) / Y.fps : t; },
    before(scene, cam, t) {
      const h = hide.get(scene), v = h.map(o => o.visible); h.forEach(o => o.visible = false); const bg = scene.background, sh = renderer.shadowMap.autoUpdate;
      scene.background = null; scene.overrideMaterial = nm; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(nrt); renderer.setClearColor('#8080ff', 1); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
      scene.overrideMaterial = null; scene.background = bg; renderer.shadowMap.autoUpdate = sh; h.forEach((o, i) => o.visible = v[i]);
      sp.uniforms.time.value = t; sp.uniforms.near.value = cam.near; sp.uniforms.far.value = cam.far;
      const z = (n, k) => String(Math.floor(n)).padStart(k, '0');
      if (Y.hud === 'mario') hud.innerHTML = `<span>TOWN<br>${z(t * 50, 6)}</span><span><span style="color:#ffd21f">●</span>×${z(t * 0.9, 2)}</span><span>LEVEL<br>&nbsp;1-1</span><span>TIME<br>&nbsp;${z(300 - t, 3)}</span>`;
      if (Y.hud === 'vhs') hud.innerHTML = `<span>PLAY ►</span><span>SP ${z(t / 3600, 1)}:${z(t / 60 % 60, 2)}:${z(t % 60, 2)}</span>`;
    },
  };
}
