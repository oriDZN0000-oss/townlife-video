# TownLife video skill for Claude Code

Makes finished "In this town, everyone ___" shorts (9:16 MP4) with blocky 3D characters, voices, music, sound effects and captions.

![Styles](assets/styles_sheet.jpg)

## Install
1. Download this repository (Code > Download ZIP) and unzip it.
2. Name the folder `townlife-video` and put it in:
   - Windows: `C:\Users\<your name>\.claude\skills\`
   - Mac: `~/.claude/skills/`
3. You need Python 3, Node.js, and Google Chrome or Edge.
4. Start a new Claude Code session and type `/townlife-video`.

The first video downloads a few free helpers (npm and pip), so the internet must be on.

## 14 styles
3D, 2D, old, platform world, pixel, comic, anime, clay, neon, horror, VHS, paper, sketch, black-and-white film.

## Not included
- **Theme song:** put your own in `assets/music/theme.m4a`. Without it, the engine makes its own music.
- **HUSS recording:** the skill uses its own synthetic shout. To use a recording, see `engine/huss.py`.

This is a fan project. It is not affiliated with Roblox, Nintendo or Anthropic.
