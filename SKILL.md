---
name: townlife-video
description: Create a finished "TownLife" short video ("In this town, everyone ___") as a real MP4, rendered locally with blocky 3D Roblox-style characters, the user's own hero, a random supporting cast from a 32-role character library, a 40-sound effects library, the channel theme song, an English neural narrator plus per-character voices, and burned-in English subtitles. EVERY time it is invoked it first runs the idea generator and gives a ready VIDEO PROMPT (random premises, random cast, sets, sounds, camera) to build from. Use whenever the user invokes /townlife-video, says "townlife", "town life video", "in this town everyone...", "בעיר הזאת כולם...", asks for a TownLife video in a style (3D, 2D, old, Super Mario, pixel, comic, anime, clay, neon, horror, VHS, paper, sketch, film), asks for ideas, "another one"/"part 2" of a TownLife video, gives a short premise, or asks for a video with "huss huss huss" / "אסס אסס אסס" (fast HUSS shouts with a basketball). The user's premise may be in Hebrew; ALL video content is in English.
---

# TownLife Video Generator

Deliver a **finished MP4** rendered on this machine. All video content (voice, subtitles, signs) is **English**; talk to the user in their language (Hebrew if they write Hebrew). Apart from the ideas step, don't ask questions: pick strong defaults and go.

## Step 0 (every time): generate ideas and a VIDEO PROMPT

Always start here, before writing any story:
```bash
python <skill>/tools/prompt.py ideas --n 4 --dir .             # no premise given: 4 fresh random ideas, each with a full prompt
python <skill>/tools/prompt.py prompt "In this town, ..."       # the user gave a premise: a prompt for it
```
- Each run is random (new premise picks, new cast, names, ages, voices, sets, lighting, camera, sound effects). It skips hooks already made (`tools/history.txt` + `townlife_*/render/story.json` in the working folder) and writes `townlife_prompts.md`.
- **No premise given:** ask with AskUserQuestion, one question, 4 options. Label = the hook in English; description = the twist in one line in the user's language. Put the strongest first with "(Recommended)". The user may type their own idea under "Other" (then run `prompt "<it>"`).
- **Show the chosen VIDEO PROMPT to the user** in a code block (they want to see it each time), then build the video from it. The prompt is a brief, not a cage: improve the story, but keep its cast, sets and sounds unless they don't fit.
- When the video is done: `python <skill>/tools/prompt.py used "<hook>"`.
- **Visual style:** if the user already named one (3D, 2D, old, Super Mario, pixel ...) use it and don't ask. Otherwise add ONE more question to the same AskUserQuestion: "Which style?" with 3D (Recommended), 2D, Old, Super Mario, and say in the question that they can type any of the other 10 (pixel, comic, anime, clay, neon, horror, VHS, paper, sketch, black-and-white film). Pass it as `--style <name>`; see "Visual styles".
- **User asked for HUSS:** add `--huss` to the ideas / prompt command, and follow the HUSS section below.
- To add ideas, append to `tools/ideas.json` (`hook`, `twist`, `mode`, `sets`, `roles`, `sfx`).

## Fixed style (the user's choices, 2026-12-08)

- **Hero = the user's own character**, the `ME` preset (reference `assets/townlife_hero_ref_v3.webp`): yellow skin, square head, brown voxel curls, purple bowler hat, purple/black striped shirt with the yellow script "townLife" logo and crown. He is the first-person narrator of every video; give him a fitting first name (the prompt suggests one). He is **never** part of the random cast. Old heroes: `ME_HOODIE`, `ME_CLASSIC` (only if asked).
- **Supporting characters come from the cast library**, random every video (see below). Don't hand-build NPCs unless the story needs something special.
- **Narrator voice:** `en-US-BrianNeural`, `rate "+20%"`, `pitch "+35Hz"` (the voice.py default). Characters can speak their own lines in their own voices (`speakers`).
- **Theme song in every video:** `assets/music/theme.m4a` (not included in this public copy: add your own; without it the engine makes music; used automatically by build_audio.py) with `music: {style: "nostalgic", volume: 0.9}`.
- **Look:** `"look": "bright"`: sunny saturated daylight, pastel houses, matte toy plastic, no bloom. Night only when the story needs it.
- **Captions:** one word at a time, `"captions": "word"`, `"captionStyle": "small"` (small bold white word with a thin black outline, middle of the frame). `highlights` turn words yellow.
- **Format:** 9:16, 1080x1920, 30 fps.

## Format that works (10 shorts made and posted 2026-12-08)

- **Story mode (default):** 21-24 lines, about 51-65 s. `minDur 1.7`, `lead 0.08`, `tail 0.22`, `endHold 1.6`. One shot per line, a cut every 2-3 s.
  Beats: hook + rule stated flat → 2 quick rule examples + a visible token → personal setup (names, ages, numbers) → 3-4 planted clues incl. a repeated ritual → the incident → the twist → one-line payoff per clue → a quiet emotional final image.
- **Comedy mode:** 12-16 lines, 35-50 s, gag beats, hero twist, "Part 2?" ending; `rimshot` / `fail` / `scratch` on punchlines.
- The hook is line 1 and the post caption. Emotional endings earn shares.
- Studied references: viral "guardian angel" story (twist + clue-payoff montage), blueZ / Neyro "Huss" / HUSS HERO (bright look, crowds, hats, fast narration). Use the format, never their stories or lines.

## Cast library (32 roles): `engine/cast.json`, `engine/cast.js`, `CAST.md`, `assets/cast_sheet.jpg`

Roles: kid_girl kid_boy little_sis little_bro bff bully nerd rich_kid gamer teen_girl mom dad grandma grandpa teacher principal mayor police firefighter doctor nurse chef mailman shopkeeper coach scientist farmer artist bus_driver librarian neighbor skater.
Each role has a base look; hair, colors, hats, glasses and skin change with the seed, so a new seed = a new person.
```js
import * as K from './townkit.js';
const ST = K.street({ seed: 41, extras: 6 });
const gran = ST.cast('grandma', 4182);        // registered in the set (reset/hidden per shot like set.add)
const kids = ST.crowd(77, 6);                 // a crowd of random kids and grown-ups
// also: K.member(role, seed), K.memberOpts(role, seed) (raw options to tweak), K.info(role, seed) (name, age, voice)
```
The VIDEO PROMPT already lists `member('<role>', <seed>)` for each character: use those seeds.

## Engine v5 upgrades (2026-12-08)

- **Characters:** every cast hair style is now voxel hair like the hero's (short side messy spiky curly long bob bun ponytail puff), eyes with a coloured iris and two highlights, lashes on female roles, shirt hem and neckline, white shoe soles, optional open jackets (`jacket`). Old flat hair: `hairV: false`.
- **Sound:** the theme song now plays in **stereo**, loops with a crossfade, gets a gentle EQ dip where the voice sits, and ducks smoothly under the voice (swells back in the gaps). The final mix is mastered (soft limiter, steady loudness).
- **Backgrounds:** always set `ambience`, one place per line (see the sound library below).
- **Crowd chant ("NAME! NAME! NAME!")**: a line like `"MAX! MAX! MAX!"` with `speakers[i] = "chant"` → a crowd of 10 voices shouting each word on the beat with stomps, claps and a hall echo (`chantBeat`, default 0.6 s). Visuals: `K.chantCrowd(set, t, 0.6)` (the set's crowd pumps fists on the beat), `K.pump(av, t, 0.6)`, `K.chantText(set).show(t, 'MAX!', x, y, z, 0.6)` (a big yellow name that slams in on every shout). Put the chant words in `highlights`. **The channel's signature chant is `TOWN! TOWN! TOWN!`** (the user's choice, 2026-12-08): use it in every video (unless they asked for HUSS) at the hero's big moment (and on 1-2 rule examples). Never copy another channel's character. **Exception, the user's choice (2026-12-24): when they ask for HUSS, use the HUSS section below instead of the TOWN chant.**
- Worked example: `examples/chant-name/` (15 lines, 39 s: rule examples with chants, the hero's payoff chant).

## Visual styles (the user's request, 2026-12-24): `engine/styles.js`, picture `assets/styles_sheet.jpg`

One word in story.json, `"style": "<name>"`, turns the whole video into that style; scenes.js stays the same. No key = `3d`.

| name | user may say | look |
|---|---|---|
| `3d` | 3D, Roblox | the normal shiny Roblox look |
| `2d` | 2D, cartoon | flat colours, thick outlines, no depth, 15 fps |
| `old` | old, ישן | old Roblox (2008): round heads, plain clothes, no shadows, low resolution |
| `mario` | super mario, מריו | platform world: blocks, coins, pipes, score bar on top |
| `pixel` | pixel, 8-bit | big pixels, few colours |
| `comic` | comic | thick ink and printed dots |
| `anime` | anime | soft cel shading, warm light |
| `clay` | clay, פלסטלינה | clay stop-motion, 12 fps |
| `neon` | neon, cyberpunk | purple night, glowing outlines |
| `horror` | horror, אימה | dark, cold, flashlight circle |
| `vhs` | VHS, 80s, 90s | home-video tape with a PLAY clock |
| `paper` | paper | paper cut-outs with white borders |
| `sketch` | pencil, sketch | pencil drawing |
| `film` | black and white, old film | silent-film look |

- **mario:** build the main place with `const PW = K.platformSet({ seed })` (characters walk along x, z = 0; blocks at y 6, pipes at x ±6.5, stairs from x 11, flag at x 19); street, park and plaza get blocks, coins and pipes by themselves. Extra pieces: `K.block(scene, 'brick' | 'bonus', x, y, z)`, `K.platforms(set, x, y, z)`, `K.pipe(scene, x, y, z, h)`. Only our own characters and pieces: no Nintendo characters, names, logos, music or sounds in the video, title or hashtags.
- Preview a finished story in another style without editing it: `STYLE=comic node render.js preview 1:0.5`. In 2d and paper, check big labels don't cover a face.

## Roblox look v7 (the user's request, 2026-12-24)

- **Characters:** thick block arms and legs, the head right on the body, rounded head, printed shirts. `decor`: band star number flannel zip pocket bolt heart split smiley, uniforms suit police medic chef fire overalls apron mail (automatic per role; `{ decor: null }` = plain). The hero has the half-closed smug eyes of his reference picture: `eyeStyle: 'smug'`.
- **World:** studs on grass, plazas and bushes, brick trees. `K.studMat(color, planeSize, step)`, `K.brick(w, h, d, mat, x, y, z, parent)`, `K.studs(...)`. Build new props from boxes and bricks, not smooth shapes.
- **Ready props:** `K.item(kind)` / `K.hold(av, kind)` in the hand: coin cash gem trophy gift soda burger pizza sword key book chest crate brick. Register with `set.prop(K.item('trophy'))`.
- Previous engine: `engine_backup_v7/`.

## HUSS! HUSS! HUSS! (the user's choice, 2026-12-24)

**Trigger:** the user writes "huss huss huss" in any spelling or language ("HUSS", "hus hus", "האס האס האס", "אסס אסס אסס", "אס אס אס"). Then ALWAYS make it like this, never as the slow crowd chant.
Style only: our own sound and characters, never their audio, hero or story.

- **Sound:** one voice barking fast triples: 3 shouts about 0.2 s apart, a short pause, 3 more (a triple every 0.95 s). A high, childlike voice; each shout ~0.12 s with a pitch arc 330 -> 470 -> 230 Hz, about twice as loud as the narrator. Music and background almost vanish.
- **story.json:** its own line `"HUSS! HUSS! HUSS! HUSS! HUSS! HUSS!"` (6 = two triples, the default; 3 = one quick triple) with `speakers[i] = "huss"`. Timing, silence and captions are automatic (`huss.py`; loudness `hussGain`, default 1.35). **Always use the recording the user chose** (2026-12-24, myinstants.com "Huss Huss Huss"): `assets/sounds/fx/huss.wav`, six shouts, times in `huss.json`; `engine/huss.py` plays it automatically on every `huss` line, so write HUSS lines with 6 shouts (or 3). The synthetic voice is only the fallback if the file is missing. No sfx on top of the shouts; put a boom or eruption right after the last one.
- **Picture:** the hero slams a basketball on every shout and holds it in the pause: `const ball = K.basketball(SET);` then in the shot `K.place(av, ...); const h = K.hussDribble(av, ball, t);`. Whole body in frame, camera a bit low; night and alone for a lonely story. Angry version: after hussDribble `av.setExpr(h.on ? 'angry' : 'determined')`, camera shake `10 * K.hussHit(t).hit`, people around `K.hussPump(f, t)`.
- For a line with another number of shouts pass n: `hussDribble(av, ball, t, 3)`, `hussHit(t, 3)`, `hussPump(f, t, 3)`.
- **Where:** right after the hook, at the big moment, and once near the end (2-3 times per video). Hashtag `#husshusshuss`.
- Worked example: `examples/volcano-heads/` (lines 5, 17, 27; the volcano sounds are its own).

## Sound library v6 (2026-12-10): read `SOUNDS.md` before writing `sfx`

`engine/sounds.py`: 63 stereo effects and 22 living background places, each effect with the echo of its place. Crowds, laughs, gasps and cheers are built from many voices. The user asked for better background sounds and effects, so design the sound of every shot:
- `"ambience"`: one place per line: street outdoor park playground beach wind rain night / home room bedroom kitchen shop class library hallway cafe gym crowd attic / tense magic none. Mix with `+` (`"street+rain"`).
- `"sfx": [[sceneIndex0, fraction, "kind"], ...]`, optional 4th value `{"gain": 0.6, "pan": -0.5}`: 1-2 per shot, matching what is seen at that moment (footsteps, door, scoot, poof, thud, laugh, gasp ...). `riser` then `none` + `boom`/`stinger` for the twist; a soft `chime` on the last image.
- The user's own recordings in `assets/sounds/fx|bg/<kind>.*` replace the generated ones.
- Worked example: `examples/empty-chair/` (Ep 16).

## Voices: narrator + characters

`"speakers": ["ME", "ME", "grandma", "ME", "bully", ...]` (one per line; `ME` or missing = narrator). A role from the cast speaks in its own voice (`cast.json`); extra voices: `announcer`, `robot`, `mystery`; or an explicit `["en-US-AnaNeural", "+10%", "+20Hz"]`. Use 1-3 character lines per video, short ones.

## Content rules

- Premises about skin color, ethnicity, religion, gender, body type or disability: a story about **being different and belonging**. Never mock or stereotype a group. Humor comes from the situation.
- Family-friendly (13+). No graphic violence; no dangerous copyable stunts.

## Pipeline

Engine: `engine/` (API in `engine/README.md`). `engine/townkit.js` has ready sets and helpers: `street`, `interior` (kind `home` | `class` | any name for an empty room), `parkSet`, `plaza`, `K.shot`, `K.orbit(cam, target, dist, yawDeg, up)`, `K.lens`, `K.finish` (adds an fov push; `{push:0}` on the last shot), poses (`place talk idle point thumbs hug facepalm shrug hands run jump`), `sprite`, `emoji`, `signPlane`, `phone`, `rainCloud`, `set.cast`, `set.crowd`.
Worked examples, newest first: `examples/empty-chair/` (v6 sound, 27 lines), `examples/chant-name/` (v5), `examples/glow-cheeks/`, `examples/battery/` (townkit + presets, 21 lines, 7 sets), `examples/hat-lies/`, `examples/cast-lineup/` (all 32 roles), older `glowing-footprints/`, `everyone-can-fly/`.

### 1. Folder
```bash
mkdir -p townlife_<slug>/render && cp <skill>/engine/*.js <skill>/engine/*.py <skill>/engine/*.json <skill>/engine/scene.html townlife_<slug>/render/
cp -r townlife_<older>/render/node_modules townlife_<slug>/render/     # if an older folder exists; else: npm install --no-audit --no-fund
python -m pip install --quiet edge-tts imageio-ffmpeg numpy
```
ffmpeg comes from `imageio-ffmpeg` (not `ffmpeg-static`). Rendering uses installed Chrome/Edge via puppeteer-core.

### 2. `render/story.json`
`title`, `output`, `lines[]`, `speakers[]` (optional; `"chant"` for crowd chants), `ambience[]`, `chantBeat`, `captions "word"`, `captionStyle "small"`, `look "bright"`, `minDur 1.7`, `lead 0.08`, `tail 0.22`, `endHold 1.6`, `highlights[]`, `sfx[]`, `music {style: "nostalgic", volume: 0.9}`. Voice fields only to override the narrator.

### 3. Audio
```bash
python voice.py          # narrator + character voices -> audio/scene_XX.wav + words.json (needs internet)
python build_audio.py    # -> timeline.json, mix.wav, ../subtitles.srt (theme song + sfx mixed in)
```

### 4. `render/scenes.js`
One entry per line, in order (`K.shot(set, (t, d, p, set) => {...})`). Build sets once; in each shot place and pose avatars; drive motion from `t` and `p` only (no randomness at render time).

Framing rules learned the hard way:
- Portrait frame is narrow: half-width ≈ 0.205 × distance at fov 40 (0.29 × at fov 54). Keep two characters inside it; center the target, back up or widen the lens.
- Faces above the caption line (captions sit at the middle). Show the hero's face at every punchline.
- Interiors: back wall z≈-4, front wall z=15, side walls |x|<10: keep the camera inside. Home: the TV at (-6.5, 3.4, 9) blocks sofa shots, hide it. Plaza: building front at z=-6.5. Street: right sidewalk x 4..7 at y=SW, lamp posts at z multiples of 18. Party/park: tables hide characters behind them.
- Sitting: bench/chair `place(y 0.25) + sit(0.45)`; sofa `place(x, 0.7, 4.3) + sit(0.45)`.
- Props attached to avatars (`K.phone`, crowns, glows) are NOT hidden by reset: hide them in a shot wrapper. Avatar front faces +z; `ry` turns it.
- Keep cameras out of trees, posts and walls; in two-shots put the second character beside, not in front of, the face.

### 5. Preview, fix, render
```bash
node render.js preview 1:0.5 4:0.8 9:0.3 ...   # -> sheet.jpg; read it, fix, repeat until every shot reads
node render.js video > render.log 2>&1          # background; ~1-3 min per 10 s
```
Verify: ffprobe duration + streams, and a contact sheet `ffmpeg -i out.mp4 -vf fps=1/2.5,scale=150:267,tile=8x3 -frames:v 1 sheet.jpg`. Then SendUserFile.
Brand bookends (optional): `assets/brand/townlife_intro.mp4` (3.6 s) / `townlife_outro.mp4` (4.6 s), concat filter; shift the srt +3.6 s if the intro is used. Brand colors: ink #0E0A16, plum #1E1036, purple #7B2FF7, violet #A970FF, yellow #FFC21A.

### 6. Package (in `townlife_<slug>/`)
`script.md` (hook, cast, scene table), `voiceover.txt`, `subtitles.srt`, `edit_guide.md` (caption + hashtags).

## Reply to the user
In their language: the hook, a 3-4 line summary, the MP4 (SendUserFile), the voice/music used, and an offer: change something, make Part 2, or post it.

## Posting (only when the user asks)
Claude in Chrome, the user's signed-in TikTok Studio / YouTube Studio. The upload tool takes ≤10 MB per file: make 720x1280 two-pass copies (~9.2 MB). TikTok: tiktokstudio/upload → file input → caption (hook + `#roblox #inthistown #shortstory #robloxstory`) → Post → "Post now". YouTube: title = hook + ` #shorts`, "not made for kids", Public; a "Daily upload limit reached" banner means the user must verify by phone themselves (never enter it) or wait 24 h.

## Changes on request
- **Voice:** `voice`/`rate`/`pitch` or `speakers` → `voice.py` → `build_audio.py` → re-render.
- **Music/sfx only:** edit → `build_audio.py` → swap audio: `ffmpeg -i out.mp4 -i render/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest new.mp4`.
- **Part 2:** new folder, same hero, cast seeds and music, continue from the cliffhanger.
