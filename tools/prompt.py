"""TownLife idea + video-prompt generator.

  python prompt.py ideas [--n 4] [--seed N] [--dir .]     -> N fresh random ideas, each with a full VIDEO PROMPT
                                                           (stdout + townlife_prompts.md in --dir)
  python prompt.py prompt "In this town, ..." [--seed N]   -> a VIDEO PROMPT for the user's own premise
  python prompt.py used "In this town, ..."                -> remember a hook as made (also auto-detected from townlife_*/ folders)
  ... --style 3d|2d|old|mario|pixel|comic|anime|clay|neon|horror|vhs|paper|sketch|film   -> visual style (default 3d)
  python prompt.py cast [--seed N]                         -> just a random cast

Every run is random (seeded from the clock unless --seed is given): new premises, new supporting characters
(never the user's ME hero), names, ages, voices, sets, sound effects and camera style.
"""
import json, os, random, re, sys, time, glob

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.dirname(HERE)
IDEAS = json.load(open(os.path.join(HERE, "ideas.json"), encoding="utf-8"))["ideas"]
CAST = json.load(open(os.path.join(SKILL, "engine", "cast.json"), encoding="utf-8"))
HIST = os.path.join(HERE, "history.txt")

HERO_NAMES = ["Max", "Leo", "Sam", "Finn", "Noah", "Eli", "Ryan", "Adam", "Jake", "Theo", "Ari", "Danny", "Liam", "Owen"]
SETS = {
    "street": "street (sidewalks, houses, lamp posts) - day or golden hour",
    "home": "home interior (sofa, TV, kitchen) - day or night",
    "class": "classroom (desks, chalkboard, windows)",
    "room": "custom interior (shop / cafeteria / hospital / library: interior({kind:'<name>'}) + props)",
    "park": "park (trees, benches, path) - day or sunset",
    "plaza": "town plaza (big building front, crowd, banners)",
}
LIGHT = ["golden-hour sunset", "bright morning", "soft overcast", "warm evening", "blue night with window glow"]
CAMERA = ["slow push-ins on every punchline", "low-angle hero shots for big moments", "over-the-shoulder two-shots in dialogue",
          "a fast whip-pan into the twist", "a high wide shot to open each new place", "a slow orbit around the hero at the twist"]
MOODS = ["warm", "sad", "mystery", "hero", "fun"]


def norm(s): return re.sub(r"[^a-z ]", "", s.lower()).split()


def made_hooks(d):
    hooks = []
    if os.path.exists(HIST): hooks += [l.strip() for l in open(HIST, encoding="utf-8") if l.strip()]
    for p in glob.glob(os.path.join(d, "townlife_*", "render", "story.json")):
        try:
            st = json.load(open(p, encoding="utf-8")); hooks.append(st.get("lines", [""])[0]); hooks.append(st.get("title", ""))
        except Exception: pass
    return [norm(h) for h in hooks if h]


STOP = set("in this town the a an you your when every everyone is are of to and on it its with who what has have can only one their them they".split())


def key(words): return {w for w in words if w not in STOP and len(w) > 2}


def is_made(hook, made):
    k = key(norm(hook))
    return any(k and len(k & key(m)) / len(k | key(m)) >= 0.6 for m in made)


def cast_for(r, roles, n):
    roles = [x for x in roles if x in CAST["roles"]]
    pool = [k for k in CAST["roles"] if k not in roles]
    r.shuffle(pool)
    want = roles[:n] + pool[: max(0, n - len(roles))]
    out = []
    for i, role in enumerate(want):
        R = CAST["roles"][role]; seed = r.randint(1, 9999)
        out.append({"role": role, "seed": seed, "name": r.choice(R["names"]), "age": r.randint(*R["age"]), "label": R["label"], "voice": R["voice"]})
    return out


# the user asked for HUSS, in any spelling (huss, hus, האס, אסס, אס אס): fast shouts + basketball instead of the TOWN chant
HUSS = bool(re.search(r"\bhuss\b|\bhus+\W+hus+|האס|אסס|\bאס\W+אס\b", " ".join(sys.argv[1:]), re.I))


# visual style: --style <name>, or a style word in the request (English or Hebrew). Names = engine/styles.js
STYLES = {"3d": r"\b3d\b|תלת", "2d": r"\b2d\b|דו.?ממד", "mario": r"mario|מריו|platformer", "film": r"old film|black.?and.?white|silent film|שחור.?לבן|סרט ישן", "old": r"\bold\b(?! (?:man|woman|lady|people|house|film))|ישן", "pixel": r"pixel|8.?bit|פיקסל",
          "comic": r"comic|קומיקס", "anime": r"anime|manga|אנימה", "clay": r"\bclay|פלסטלינה", "neon": r"neon|cyberpunk|ניאון", "horror": r"horror style|אימה", "vhs": r"\bvhs\b|\b[89]0s\b", "paper": r"paper style|paper.?cut|נייר", "sketch": r"sketch|pencil|עיפרון|ציור"}


def pick_style():
    a = sys.argv[1:]
    if "--style" in a and a.index("--style") + 1 < len(a):
        v = " ".join(a[a.index("--style") + 1:a.index("--style") + 2]).lower().replace("super", "").strip()
        if v in STYLES: return v
        return next((k for k, p in STYLES.items() if re.search(p, v)), None) or sys.exit("unknown style; have: " + ", ".join(STYLES))
    text = " ".join(x for x in a if not re.match(r"\s*in this town", x, re.I))      # words inside the hook itself do not pick a style
    return next((k for k, p in STYLES.items() if re.search(p, text, re.I)), "3d")


def video_prompt(idea, r):
    mode = idea.get("mode", "story")
    hero = r.choice(HERO_NAMES)
    cast = cast_for(r, idea.get("roles", []), r.choice([3, 3, 4]))
    sets = idea.get("sets") or r.sample(list(SETS), 3)
    extra_set = r.choice([s for s in SETS if s not in sets])
    sfx = list(dict.fromkeys(idea.get("sfx", []) + r.sample(["whoosh", "pop", "poof", "laugh", "giggle", "gasp", "aww", "door", "footsteps", "run", "stinger", "awkward", "scoot", "success"], 4)))
    light = r.sample(LIGHT, 2); cam = r.sample(CAMERA, 2)
    crowd_seed = r.randint(1, 9999)
    speakers = [c for c in cast if c["role"] not in ("mom", "dad")][:2] or cast[:1]
    L = []
    L.append("# TownLife VIDEO PROMPT")
    L.append(f"**Hook (line 1 + post caption):** {idea['hook']}")
    L.append(f"**Twist:** {idea.get('twist', 'invent a twist that recontextualizes the planted clues')}")
    if mode == "story":
        L.append("**Mode:** story, 21-24 lines, about 55-65 s, emotional twist + clue-payoff montage, quiet final image")
    else:
        L.append("**Mode:** comedy, 12-16 lines, about 35-50 s, gag beats, hero twist, ends on 'Part 2?'")
    L.append(f"**Hero / narrator:** the user's own TownLife character (ME preset), first person, named **{hero}**, age 12. Show his face at every punchline.")
    L.append("**Supporting cast (random, from engine/cast.js; never the hero):**")
    for c in cast:
        L.append(f"- {c['label']}: **{c['name']}** ({c['age']}) -> `member('{c['role']}', {c['seed']})`, voice {c['voice'][0]} {c['voice'][1]} {c['voice'][2]}")
    L.append(f"- background crowd: `crowdOf({crowd_seed}, 6)`")
    L.append("**Sets:** " + "; ".join(SETS[s] for s in sets) + f"; optional extra: {SETS[extra_set]}")
    L.append(f"**Lighting:** {light[0]} for the setup, {light[1]} for the twist. **Camera:** {cam[0]}; {cam[1]}.")
    L.append("**Voice:** narrator = Brian (en-US-BrianNeural, +20%, +35Hz). "
             f"Give 1-3 short lines to {', '.join(c['name'] for c in speakers)} via story.json `speakers` (role keys: {', '.join(c['role'] for c in speakers)}).")
    L.append("**Music:** the user's theme song (assets/music/theme.m4a, used automatically), `music: {style: 'nostalgic', volume: 0.9}`, "
             f"moods per scene from: {', '.join(r.sample(MOODS, 3))}.")
    L.append(f"**Sound effects (SOUNDS.md):** {', '.join(sfx)} - 1-2 per shot, matching what is seen at that moment; riser + silence + boom/stinger on the twist, a soft chime at the end.")
    L.append("**Ambience:** set `ambience` per line to match each set (street park playground beach rain night / home bedroom kitchen shop class library hallway cafe gym crowd attic / tense magic none; mix with +).")
    if HUSS: L.append("**HUSS! HUSS! HUSS!:** SKILL.md HUSS section: line \"HUSS! HUSS! HUSS! HUSS! HUSS! HUSS!\" with speaker `huss`, K.basketball + K.hussDribble (a slam on every shout); after the hook, at the big moment and near the end.")
    else: L.append(f"**Crowd chant:** the channel's signature chant \"TOWN! TOWN! TOWN!\" at the hero's big moment (speaker `chant`, K.chantCrowd + K.chantText 'TOWN!').")
    L.append("**Story beats:** 1) hook + rule stated flat  2) two quick rule examples + a visible token  3) personal setup with names, ages, numbers  "
             "4) 3-4 planted clues incl. a repeated ritual  5) the incident  6) the twist  7) one-line payoff per clue  8) quiet final image.")
    L.append(f"**Visual style:** `{pick_style()}` -> story.json `\"style\": \"{pick_style()}\"` (SKILL.md, Visual styles)." + (" Use K.platformSet() for the main place." if pick_style() == "mario" else ""))
    L.append("**Style:** look bright, captions word / small, 9:16 1080x1920 30 fps, TOWNLIFE outro, English only.")
    L.append("**Post:** caption = hook line + #roblox #inthistown #shortstory #robloxstory")
    return "\n".join(L)


def main():
    a = sys.argv[1:]
    cmd = a[0] if a else "ideas"
    def opt(k, d=None):
        return a[a.index(k) + 1] if k in a and a.index(k) + 1 < len(a) else d
    seed = int(opt("--seed", int(time.time() * 1000) % 1000000)); r = random.Random(seed)
    d = opt("--dir", os.getcwd())
    if cmd == "used":
        open(HIST, "a", encoding="utf-8").write(a[1].strip() + "\n"); print("remembered:", a[1]); return
    if cmd == "cast":
        for c in cast_for(r, [], 4): print(c)
        return
    if cmd == "prompt":
        hook = a[1] if len(a) > 1 and not a[1].startswith("--") else r.choice(IDEAS)["hook"]
        idea = next((i for i in IDEAS if norm(i["hook"]) == norm(hook)), {"hook": hook, "mode": "story"})
        print(video_prompt(idea, r)); return
    n = int(opt("--n", 4))
    made = made_hooks(d)
    fresh = [i for i in IDEAS if not is_made(i["hook"], made)]
    r.shuffle(fresh)
    story = [i for i in fresh if i.get("mode") == "story"]; comedy = [i for i in fresh if i.get("mode") == "comedy"]
    pick = story[: max(1, n - 1)] + comedy[:1]
    pick = (pick + [i for i in fresh if i not in pick])[:n]
    out = [f"<!-- seed {seed}; {len(fresh)} unused ideas left of {len(IDEAS)} -->"]
    for k, idea in enumerate(pick, 1):
        out.append(f"\n## Idea {k}: {idea['hook']}\n")
        out.append(video_prompt(idea, random.Random(seed + k)))
    text = "\n".join(out)
    open(os.path.join(d, "townlife_prompts.md"), "w", encoding="utf-8").write(text)
    print(text)


if __name__ == "__main__":
    main()
