# TownLife sound library (v6, 2026-12-10)

`engine/sounds.py` makes every sound (no downloads): stereo, at a steady loudness, and with the echo of the place the shot is in.

## Effects: `"sfx": [[sceneIndex0, fraction, "kind"], ...]`
Optional 4th value: `[9, 0.0, "laugh", {"gain": 0.6, "pan": -0.5, "space": "hall"}]` (pan -1 left .. 1 right; space: out room class hall big dry).

| group | kinds |
|---|---|
| impacts | `boom` `thud` (body falls) `crash` `knock` `click` `drop` (deep bass drop) `stinger` (dramatic reveal) |
| movement | `whoosh` `swish` `whip` (fast turn) `footsteps` `run` `slide` (up) `slidedown` `boing` `scoot` (furniture hopping/dragging) `skid` (sudden stop) |
| doors, objects | `creak` `door` (opens) `doorclose` `doorbell` `schoolbell` `coin` `paper` `typing` `eat` `shutter` |
| magic, reveal | `sparkle` `magic` `poof` (something disappears) `chime` `ding` `success` `riser` (2 s build-up) `drumroll` |
| people (many voices) | `laugh` (a whole class) `giggle` (2-3 kids) `gasp` `aww` `cheer` `applause`, and `heartbeat` |
| comedy | `pop` `bubble` `gulp` `rimshot` `fail` `scratch` (record stop) `awkward` (crickets in silence) |
| tech | `ping` `ring` `alarm` `tick` `zap` `glitch` |
| world | `thunder` `rain` `wind` `rumble` `splash` `birds` `bark` `car` `horn` |

`boom` `stinger` `drop` `scratch` `awkward` also pull the music and the background down for a moment, so the beat lands.

**Sound design habits**
- Match what is SEEN, on the frame it happens: a step, a door, a thing that moves or vanishes. 1-2 effects per shot, at most 3.
- If people laugh, gasp or cheer on screen, use `laugh` / `gasp` / `cheer`, never a generic noise.
- Put loud effects in the gaps or at the start/end of a line, not on the key word. Use `gain` 0.5-0.7 when it must sit under speech.
- `riser` about 2 s before a twist, then `none` as the place and one `boom`/`stinger`. Silence makes the hit bigger.
- Same gag, same sound every time (Ep 16: a chair vanishes = `poof`, its owner lands = `thud`). End on one soft `chime`.

## Background places: `"ambience": ["street", "class", ...]`, one per line
Each is a soft base plus small random events, crossfaded between places, dipping under the voice. Mix two with `+`: `"street+rain"`.

| outside | `street` (breeze, birds, cars passing, a far dog) `outdoor` `park` (more birds) `playground` (kids, a swing) `beach` `wind` `rain` `night` (crickets, owl) |
|---|---|
| inside | `home` `room` `bedroom` (clock, quiet) `kitchen` `shop` `class` (chatter, desks, paper) `library` `hallway` (echo, steps, lockers) `cafe` (talk, cutlery) `gym` (balls, squeaks) `crowd` `attic` (hollow, creaks) |
| feeling | `tense` (low drone) `magic` (shimmer) `none` (silence for a twist) |

Volumes: `ambienceVolume` (default 0.55), `sfxVolume` (default 1). A soft whoosh is added when the place changes; `"transitions": false` turns it off.

## Your own recordings
Put a file named after the sound in `assets/sounds/fx/` (e.g. `laugh.mp3`) or `assets/sounds/bg/` (e.g. `street.wav`): it replaces the generated one in every new video. Use only sounds the channel is allowed to use.

## Tools
- `python tools/check_sounds.py` measures every sound (`--demo out.wav` also writes them one after another).
- `python tools/make_voices.py` rebuilds the 66 voice clips in `assets/sounds/voice/` behind the crowds, chatter and laughs.
- `STEMS=1 python build_audio.py` also saves the separate layers. Healthy balance: voice about -18 dB, effects -26 to -28, music -32, background -33.
- Older engine: `engine_backup_v5/`.

## Music
- The channel theme song `assets/music/theme.m4a` is used in every video automatically (`music: {style: "nostalgic", volume: 0.9}`).
- Generated styles if the theme is turned off (`useTheme: false`): `nostalgic` `bouncy` `chiptune` `lofi`; moods per scene: fun sad warm storm hero mystery silent.

## Voices
- Narrator: the user's choice, Brian higher and faster (`en-US-BrianNeural`, `+20%`, `+35Hz`): the default in voice.py.
- Characters speak in their own voices via `speakers` (see CAST.md).

## HUSS (speaker "huss", 2026-12-24)
`huss.py`: one high voice, fast triples (about 0.2 s apart, every 0.95 s), pitch arc 330 -> 470 -> 230 Hz, near silence around. Plays the user's chosen recording `assets/sounds/fx/huss.wav` (shout times in `huss.json`); fallback voice: `assets/sounds/huss_1..3.wav`. See the HUSS section in SKILL.md.

## Crowd chant (v5)
A line such as `"MAX! MAX! MAX!"` with speaker `"chant"`: 10 edge-tts voices shout every word on the beat (`chantBeat`, default 0.6 s) with stomps, a clap on the off-beat and a small hall echo. Word captions land exactly on each shout.
