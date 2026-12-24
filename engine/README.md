# TownLife engine API (lib.js)

Import what you need in `scenes.js`:
```js
import { THREE, clamp, lerp, ease, seg, easeOutBack, rng, V, vlerp, mat, box, canvasTex, textTex, glowSprite,
  makeAvatar, ME, JAY, townsperson, lights, town, room, park, crowd, tree, cloud, balloon, ladder, hoop, ball,
  rain, confetti, cam, look } from './lib.js';
```

## Units and axes
y is up, and the ground is at y=0. An avatar is about 4.2 tall (head center ≈ 3.55), with its feet at the group origin, and faces +z when `rotation.y = 0`. Avatar groups use rotation order `YXZ`, so `rotation.y` is the heading and `rotation.x` the pitch (positive pitches the top forward).

## Helpers
- `seg(p, a, b)` maps p in [a,b] to [0,1] (clamped). `ease(x)` gives a smooth in-out curve, `easeOutBack(x)` a pop.
- `rng(seed)` is a deterministic random generator. Use it in factories, never `Math.random`.
- `mat(color, opts)` creates a cached MeshStandardMaterial. Pass `{unique:true}` for one you will animate, and `emissive` / `emissiveIntensity` for glow.
- `box(w,h,d, material, x,y,z, parent)` creates a shadowed box mesh.
- `textTex(text, {bg, fg, font, w, h})` makes a sign texture. `canvasTex(w,h,(ctx,w,h)=>{})` draws any texture.
- `glowSprite(rgba, size)` is a soft glow billboard.
- `cam(fov)` and `look(camera, posVec, targetVec)`.

## Avatars
`const av = makeAvatar({...ME})`, then `scene.add(av.group)`.
Options: `skin, hair (messy|short|long|puff|none), hairColor, brow, shirt, shirtDark, hoodie, hoodUp, sleeve (short|long), pants, shorts, shoes, cap, freckles, eye, seed, expr`.
Presets: `ME` (main hero), `JAY` (best friend). `townsperson(r, {skins, hairColors, extra})` makes a random townsperson; pass `skins` to theme a whole town (e.g. green skins for an alien town).

Every frame, call `av.reset()` first (it clears the pose and sets `y = baseY`), then `av.group.position.set(...)`, then poses:
- `walk(phase, amt)`, `wave(t, side)`, `sit(drop)`, `clap(t)`, `cheer(t)`
- `fly(t, pitch)` (superhero pose; set `group.rotation.y` to the heading; pitch 0 means flying straight up)
- `hover(t)`, `climb(t)`, `tumble(t, speed)` (blown or falling), `pull(t)` (tug of war)
- Direct control: `av.arms[0|1].rotation` (0 = right arm on the -x side, 1 = left arm), `av.legs[i].rotation`, `av.head.rotation` (x>0 looks down, x<0 looks up)
- `setExpr(e)` with e = smile happy talk sad teary deadpan confused surprised shock angry determined sleep wink cool (cool = pixel sunglasses). Alternate `talk` and `smile` to fake speech.
- Extra avatar options: `hair: "curly"` (voxel curls), `logo` (TownLife chest logo), `cargo` (pocket color), `soles` (sneaker sole color), `cuffs`, `eyeStyle: "block"`. Presets: `ME` (TownLife hero), `ME_CLASSIC`, `JAY`.
- `setSkin(color)` for color changes (sunburn, turning green, …)
- Attach props to `av.head` (hats: local y≈1.6 is the top of the head) or `av.arms[i]` (local y −1.3 is the hand)

## Environments (call one per scene; each sets the background and fog)
- `town(scene, {seed, mood: day|night|storm|sunset|golden|snow, snow, zmin, zmax, cross, roofDoors, tall})` builds a detailed street along z: road |x|<4 with curbs and a crosswalk at z=`cross`, sidewalks |x| 4–7 (top at y 0.16), houses at |x|=13 every 10 units with window frames, porches, chimneys, fences, bushes, flowers and mailboxes, plus distant hills. Night/snow moods light windows, porch lights and lamp glows. Returns `{houses:[{x,z,h,g}], lamps}`.
- `lights(scene, {mood, sun, target: V(), shadowSize})`: always add after `town` / `park`. Point `target` at the action.
- `room(scene, {wall, side, floor, ceiling, floorTex: wood|tiles, ambient, light, lightColor})` builds an interior with its back wall at z=−4.2. It adds its own lights.
- `park(scene, {seed})`: grass, trees and distant houses (add `lights`).
- `crowd(scene, n, seed, {lanes, zmin, zmax, skins, fly:[minY,maxY]})` returns `update(t)`, which moves walkers (or flyers) and returns the people array.

## Props and effects
**Roblox-style heads (default since 2026-12-07):** every avatar gets a round cylinder head with rounded top and bottom edges and the face painted on its front (`roblox: true` is the default; pass `roblox: false` for the old cube head). `eyeStyle: 'oval'` gives classic oval eyes with a highlight; the `ME` preset uses it. `av.face` is the head's front cylinder.

**v2 look (added for the Glowing Footprints video):**
- Avatars are built from rounded (bevelled) glossy plastic parts with block eyes that have a highlight. New avatar options: `blush`, `glasses` (color), `mustache` (color), `strings` (hoodie drawstrings color), `belt`, `bag`, `hair: 'side' | 'bun'`. `sit()` hides the white soles.
- `rbox(w,h,d,material,x,y,z,parent,r)` is a rounded box with real dimensions; `pmat(color, opts)` is the glossy plastic material. `box()`/`mat()` are unchanged.
- `tree(scene,x,z,s,{snow,seed})` is a layered soft tree; `pine(scene,x,z,s,snowy)` is a pine for forests.
- `dog(scene,color,{collar})` returns `{group, head, tail, legs, pose(t, walking, wag)}`.
- `trail(scene, color, [[x,z],...], {stride, size, gap, boost, y, yf})` makes glowing footprints along a path; `.set(reveal 0..1, opacity, tailFade)` reveals them. Use `yf: x => (|x| in 4..7.1 ? 0.185 : 0.03)` on town sidewalks.
- `snow(scene, n, area, h)` returns `update(t, cx, cz)`.
- `lights()` adds a rim light, and has moods `golden` and `snow`.
- The runtime renders with an environment map, ACES tone mapping and bloom. A scene entry can set `bloom` (default 0.4, scaled by 0.55), `bloomThreshold` (0.92) and `env` (environment intensity, 0.35). Emissive materials and colors above 1 glow.
- `scene.html` has an importmap (`three`, `three/addons/`), so `lib.js` can import three.js addons.
- A full v2 example is in `examples/glowing-footprints/`. The previous engine is kept in `engine_backup_v1/`.

`tree(scene,x,z,s)`, `cloud(scene,x,y,z,s)`, `balloon(parent,x,y,z,color)`, `ladder(scene,x,z,h)`, `hoop(scene,x,z)` (returns the rim at y 6.6), `ball(scene)`,
`rain(scene,n,area,wind)` returns `update(t,cx,cz)`, `confetti(scene,n,seed,[w,d])` returns `update(timeSinceStart, cx,cy,cz)`.

## DOM effects
Return them from `dom(t, dur)`: `{ flash: 0..1 (white flash), shake: px, tint: 'rgba(...)', photo: scale (shows the frame as a tilted printed photo) }`.

## Scripts
- `voice.py`: story.json → audio/scene_XX.wav (edge-tts neural voice)
- `sounds.py`: v6 effects and background places, used by build_audio.py (see ../SOUNDS.md)
- `build_audio.py`: timeline.json, mix.wav, ../subtitles.srt (voice + SFX + music with ducking)
- `render.js preview s:f ...` writes sheet.jpg. `render.js video` writes ../<output>.mp4

## Hero look v3 (2026-12-08)
- `ME` now uses `roblox: false` (rounded square head) and `hair: 'voxel'`: an InstancedMesh of small rounded cubes in 4 close shades, fitted to the head, fringe over the forehead. The user found the old big `curly` hair cloud ugly. The old file is kept as `lib.js.bak_roundhead`.
- To recolor voxel hair (mood hair), scale `instanceColor` of the head's InstancedMesh (see `ownHair` in townlife_every_town/scenes.js).
- Oval eyes and brows are slightly bigger; the back hood piece is lower so no dark band shows under the chin.

## Bright reference look (2026-12-08)
- story.json `look`: `"bright"` (default: neutral tone mapping, no bloom unless a scene sets `bloom`, no vignette, matte plastic) or `"cinematic"` (the old ACES + bloom look).
- story.json `captionStyle`: `"small"` (default: small white word in the middle, like the top channels) or `"big"`.
- `ME` is now the user's character (yellow skin, voxel curls, purple bowler, striped shirt, script townLife logo). The old hoodie hero is `ME_HOODIE`.
- Avatar options: `stripes: [colorA, colorB]` (striped shirt and sleeves), `logo: 'script'`, `bowler: color`, `tophat: color`, `hatBand`, `hatY`. `av.setHat(k)` scales the hat crown height (1 = normal) for growing-hat gags; `av.hat` is the hat group.
- `stripeMat(cols, n)` is exported.
- build_audio.py `music.style: "nostalgic"`: slow muffled music box + piano + reverb + vinyl (options `bpm` 68, `muffle` Hz 1900, `vinyl` true). It ignores moods except `silent` and fades out at the end.
- Framing lessons: with crowds, keep the camera above or outside the crowd (hats near the lens fill the frame); for two people talking, put the camera to the side of the line between them, never behind a head; tall hats need wider or higher cameras.

## Polish pass lessons (2026-12-08, "better the all")
- Pacing: story.json `rate` "+25%", `lead` 0.08, `tail` 0.22, `minDur` 1.7 and `endHold` 1.6 (extra seconds on the last shot) took the 33-line story from 112 s to 100 s.
- Every shot gets a gentle push-in: wrap each scene's update and move the camera along its view direction by `push` (default 0.06 × 10 units over the shot). See the end of examples/hat-lies/scenes.js.
- Give extras idle life (`idle(av, t, ph)`: head turns, weight shift, arm sway) and talking characters a head bob (`talk()`); frozen extras read as fake.
- Check every shot in a dense contact sheet of the final MP4 (`ffmpeg -vf fps=1/3.5,scale=180:320,tile=8x4`): it caught an empty hug shot that the single-frame previews missed.
- A camera that drifts outside a room shows a blank wall: keep interior cameras inside the side walls (|x| < 10) and widen the lens (fov 50–54) instead of backing out.
- In a hug or reveal, have the emotional character face the camera and bring the other in from the side.
