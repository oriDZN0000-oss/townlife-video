"""story.json + audio/scene_XX.wav -> timeline.json, mix.wav (voice + SFX + music) and ../subtitles.srt.

story.json fields used:
  lines[]            narration per scene
  captions           "word" (default: one word at a time, center screen, exact TTS timing) or "chunk"
  chunks[][]         subtitle chunks per scene (2-5 words each), used only when captions == "chunk"
  sfx[]              [scene_index, fraction_of_scene, kind] or [.., .., kind, {"gain": 1, "pan": -1..1, "space": "hall"}]
  ambience           a place per line (or one for the whole video), or a mix such as "street+rain"
  ambienceVolume     default 0.55 (higher = louder background);  sfxVolume default 1
  transitions        soft whoosh when the place changes (default true)
                     every effect and place: SOUNDS.md
  music.style        "nostalgic" (slow muffled music box + reverb; the sound of the top In-this-town videos), "bouncy" (drums + marimba), "chiptune" (8-bit game) or "lofi" (soft beat + keys)
  music.moods[]      per scene: fun sad warm storm hero mystery silent
  music.cut          fraction of the LAST scene where music hard-cuts for the cliffhanger (default 0.72)
  music.key          semitone transpose (default 0)
  music.file         a song file to use instead of generated music (relative to render/ or absolute).
                     Without it, a theme song in the skill's assets/music/theme.* is used for every video;
                     set music.useTheme=false to use the generated style instead. music.offset = start second.
"""
import json, os, wave
import numpy as np
import sounds   # v6 effects + background beds

HERE = os.path.dirname(os.path.abspath(__file__))
RATE = 44100
LEAD, TAIL, MIN_DUR = 0.15, 0.45, 3.5
ST = json.load(open(os.path.join(HERE, "story.json"), encoding="utf-8"))
LEAD, TAIL = ST.get("lead", LEAD), ST.get("tail", TAIL)  # gaps before/after each line (tighter = faster video)
rng = np.random.default_rng(7)


def read_wav(path):
    w = wave.open(path); sr, n = w.getframerate(), w.getnframes()
    d = np.frombuffer(w.readframes(n), dtype="<i2").astype(np.float64) / 32768.0
    if w.getnchannels() == 2: d = d.reshape(-1, 2).mean(1)
    return np.interp(np.arange(int(len(d) * RATE / sr)) * sr / RATE, np.arange(len(d)), d)


def T(sec): return np.arange(int(sec * RATE)) / RATE
def add(buf, start, sig, gain=1.0):
    i0 = int(start * RATE)
    if i0 >= len(buf) or i0 < 0: return
    sig = sig[: len(buf) - i0]; buf[i0:i0 + len(sig)] += sig * gain
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def noise(n): return rng.uniform(-1, 1, n)
def lp(x, k):  # one-pole low-pass, k in (0,1]
    y = np.empty_like(x); a = 0.0
    for i, v in enumerate(x): a += k * (v - a); y[i] = a
    return y


# ---------- instruments ----------
def kick(): t = T(0.35); f = 45 + 85 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / RATE) * np.exp(-t * 9)
def clap():
    t = T(0.22); n = np.diff(noise(len(t)), prepend=0)
    return n * (np.exp(-t * 25) + 0.6 * np.exp(-np.maximum(t - 0.012, 0) * 25) * (t > 0.012)) * 0.6
def hat(): t = T(0.05); return np.diff(noise(len(t)), prepend=0) * np.exp(-t * 90) * 0.5
def nz_snare(): t = T(0.12); return noise(len(t)) * np.exp(-t * 30) * 0.5  # chiptune noise snare
def pluck(m, d=0.45): t = T(d); f = hz(m); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(8 * np.pi * f * t) * np.exp(-t * 30)) * np.exp(-t * 7)
def square(m, d, duty=0.5, decay=4.0):
    t = T(d); ph = (hz(m) * t) % 1.0
    return np.where(ph < duty, 1.0, -1.0) * 0.5 * np.exp(-t * decay) * np.minimum(1, (d - t) / 0.01)
def tri(m, d):
    t = T(d); ph = (hz(m) * t) % 1.0
    return (4 * np.abs(ph - 0.5) - 1) * np.minimum(1, (d - t) / 0.01) * 0.8
def bassline(m, d): t = T(d); f = hz(m); return (np.tanh(2.2 * np.sin(2 * np.pi * f * t)) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 3) * 0.55
def piano(m, d=2.0):
    t = T(d); f = hz(m)
    return sum(a * np.sin(2 * np.pi * k * f * t) * np.exp(-t * (1.6 + k)) for k, a in [(1, 1), (2, 0.4), (3, 0.18), (4, 0.08)]) * np.minimum(1, t / 0.004)
def pad(ms, d):
    t = T(d); s = np.zeros_like(t)
    for m in ms:
        for k, a in [(1, 1), (2, 0.35), (3, 0.15)]: s += a * np.sin(2 * np.pi * k * hz(m) * t + k)
    return s * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4) / len(ms) * 0.5
def strings_trem(ms, d):
    t = T(d); s = np.zeros_like(t)
    for m in ms:
        ph = (hz(m) * t) % 1.0; s += (2 * ph - 1)
    s = lp(s / len(ms), 0.08)
    return s * (0.6 + 0.4 * np.sin(2 * np.pi * 12 * t)) * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.2)
def timpani(m): t = T(1.2); return np.sin(2 * np.pi * hz(m) * t * (1 + 0.02 * np.exp(-t * 8))) * np.exp(-t * 3.5) + 0.2 * lp(noise(len(t)), 0.1) * np.exp(-t * 20)
def bell(m, d=2.5): t = T(d); f = hz(m); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 3)) * np.exp(-t * 1.8)


PROG = {  # (root midi, triad)
    "fun": [(60, [0, 4, 7]), (55, [0, 4, 7]), (57, [0, 3, 7]), (53, [0, 4, 7])],
    "sad": [(57, [0, 3, 7]), (53, [0, 4, 7]), (48, [0, 4, 7]), (55, [0, 4, 7])],
    "warm": [(53, [0, 4, 7]), (55, [0, 4, 7]), (60, [0, 4, 7]), (57, [0, 3, 7])],
    "storm": [(57, [0, 3, 7]), (57, [0, 3, 7]), (53, [0, 4, 7]), (52, [0, 4, 7])],
    "hero": [(60, [0, 4, 7]), (53, [0, 4, 7]), (55, [0, 4, 7]), (60, [0, 4, 7])],
    "mystery": [(57, [0, 3, 7]), (53, [0, 4, 11]), (57, [0, 3, 7]), (52, [0, 4, 8])],
}
MEL_FUN = [0, 2, 1, 2, 0, 1, 2, 1]
MEL_CHIP = [0, 1, 2, 1, 2, 3, 2, 1]


def fft_conv(x, h):
    n = 1 << int(np.ceil(np.log2(len(x) + len(h))))
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(h, n), n)[:len(x)]


def fft_lowpass(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / RATE)
    X *= 1 / np.sqrt(1 + (f / fc) ** 4); return np.fft.irfft(X, len(x))


def musicbox(m, d=3.0):
    t = T(d); f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.32 * np.sin(2 * np.pi * 3.0 * f * t) * np.exp(-t * 6) + 0.12 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 10)) * np.exp(-t * 1.5) * np.minimum(1, t / 0.003)


NOST = [(57, [0, 3, 7]), (53, [0, 4, 7, 11]), (48, [0, 4, 7]), (52, [0, 3, 7])]  # Am  Fmaj7  C  Em
NOST_ARP = [0, 2, 4, 2, 5, 4, 2, 1]


def nostalgic(scenes, total, m):
    """Slow, muffled, reverb-washed music box + felt piano: the 'slowed & muffled' nostalgic sound of the top
    In-this-town videos (original progression and melody, no samples)."""
    moods = m.get("moods") or ["sad"] * len(scenes); key = m.get("key", 0)
    bpm = m.get("bpm", 68); beat = 60 / bpm; bar_len = beat * 4
    def mood_at(x):
        for i, s in enumerate(scenes):
            if s["start"] <= x < s["start"] + s["dur"]: return moods[i]
        return moods[-1]
    out = np.zeros(int(total * RATE) + RATE * 4); t = 0.0; bar = 0
    while t < total:
        if mood_at(t + 0.01) == "silent": t += bar_len; bar += 1; continue
        root, tri3 = NOST[bar % 4]; root += key
        ext = [root + o for o in tri3] + [root + 12 + o for o in tri3]
        for e in range(8):
            mm = ext[NOST_ARP[e] % len(ext)] + 12
            add(out, t + e * beat / 2 + 0.012 * np.sin(bar * 3 + e), musicbox(mm, 2.6), 0.10 if e % 2 else 0.13)
        add(out, t, piano(root - 12, 3.5), 0.2); add(out, t + beat * 2, piano(root - 5, 2.5), 0.1)
        if bar % 2 == 1: add(out, t + beat * 3, musicbox(ext[-1] + 12, 2.0), 0.07)
        add(out, t, pad([root - 12 + o for o in tri3[:3]], bar_len + 0.6), 0.09)
        t += bar_len; bar += 1
    out = fft_lowpass(out, m.get("muffle", 1900))
    ir_t = T(2.8); ir = noise(len(ir_t)) * np.exp(-ir_t * 2.2); ir = fft_lowpass(ir, 3500); ir[0] = 0
    wet = fft_conv(out, ir); wet *= np.max(np.abs(out)) / (np.max(np.abs(wet)) + 1e-9)
    out = 0.62 * out + 0.55 * wet
    crackle = (rng.random(len(out)) > 0.99965) * noise(len(out)) * 0.15 + lp(noise(len(out)), 0.05) * 0.012 if m.get("vinyl", True) else 0
    out = out + crackle
    out = out[: int(total * RATE)]
    fade = int(2.5 * RATE); out[-fade:] *= np.linspace(1, 0, fade)
    return out / (np.max(np.abs(out)) + 1e-9) * 0.75


SKILL_MUSIC = os.path.join(os.path.expanduser("~"), ".claude", "skills", "townlife-video", "assets", "music")


def theme_file(m):
    """music.file (path) wins; otherwise the channel theme song in the skill's assets/music/ (theme.mp3/.wav/.m4a/...)."""
    f = m.get("file")
    if f: return f if os.path.isabs(f) else os.path.join(HERE, f)
    if m.get("style") and not m.get("useTheme", True): return None
    if os.path.isdir(SKILL_MUSIC):
        for n in sorted(os.listdir(SKILL_MUSIC)):
            if n.lower().startswith("theme.") and n.rsplit(".", 1)[-1].lower() in ("mp3", "wav", "m4a", "aac", "ogg", "flac", "webm", "opus"):
                return os.path.join(SKILL_MUSIC, n)
    return None


def song(path, total, m):
    """The user's own song file: decoded, started at music.offset seconds, looped to cover the video, faded out."""
    import subprocess, imageio_ffmpeg
    tmp = os.path.join(HERE, "_song.wav")
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-ss", str(m.get("offset", 0)), "-i", path,
                    "-ac", "1", "-ar", str(RATE), tmp], check=True)
    x = read_wav(tmp); os.remove(tmp)
    n = int(total * RATE)
    if len(x) < n:
        xf = int(1.5 * RATE); reps = [x]
        while sum(len(r) for r in reps) < n: reps.append(x)
        x = np.concatenate(reps)
    x = x[:n].copy()
    fi, fo = int(0.3 * RATE), int(2.5 * RATE)
    x[:fi] *= np.linspace(0, 1, fi); x[-fo:] *= np.linspace(1, 0, fo)
    # level by loudness (RMS), not peak: songs are dense, so this keeps the voice ~10 dB above the music
    return x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * m.get("songLevel", 0.05)


def music(scenes, total):
    m = ST.get("music", {}); style = m.get("style", "bouncy")
    tf = theme_file(m)
    if tf: print("music: song file", tf); return song(tf, total, m)
    if style == "nostalgic": return nostalgic(scenes, total, m)
    moods = m.get("moods") or ["fun"] * len(scenes)
    key = m.get("key", 0); bpm = m.get("bpm", 140 if style == "chiptune" else 104)
    beat = 60 / bpm; bar_len = beat * 4
    cut = scenes[-1]["start"] + scenes[-1]["dur"] * m.get("cut", 0.72)
    out = np.zeros(int(total * RATE)); t = 0.0; bar = 0
    def mood_at(x):
        for i, s in enumerate(scenes):
            if s["start"] <= x < s["start"] + s["dur"]: return moods[i]
        return moods[-1]
    while t < min(total, cut):
        mood = mood_at(t + 0.01)
        if mood == "silent": t += bar_len; bar += 1; continue
        root, tri3 = PROG[mood][bar % 4]; root += key
        chord = [root + o for o in tri3]
        def at(b): return t + b * beat
        if mood in ("fun", "hero", "warm"):
            inten = {"fun": 1.0, "hero": 1.15, "warm": 0.75}[mood]
            for b in range(4):
                if at(b) >= cut: break
                if b in (0, 2) or (mood == "hero" and b == 3): add(out, at(b), kick(), 0.55 * inten)
                if b in (1, 3): add(out, at(b), nz_snare() if style == "chiptune" else clap(), 0.35 * inten)
                for h in range(2): add(out, at(b) + h * beat / 2, hat(), 0.2 * inten * (1 if h else 0.6))
                if style == "chiptune":
                    add(out, at(b), tri(root - 12, beat * 0.45), 0.32); add(out, at(b) + beat / 2, tri(root, beat * 0.4), 0.22)
                else:
                    add(out, at(b) + (beat / 2 if b % 2 else 0), bassline(root - 12, beat * 0.45), 0.42)
            for e in range(8):
                if style == "chiptune":
                    idx = MEL_CHIP[(e + bar) % 8]; mm = (chord + [root + 12])[idx] + 12 + (12 if mood == "hero" and e % 4 == 0 else 0)
                    add(out, t + e * beat / 2, square(mm, beat * 0.45, duty=0.25 if bar % 2 else 0.5, decay=3), 0.12)
                elif style == "lofi":
                    if e % 2 == 0: add(out, t + e * beat / 2, piano(chord[MEL_FUN[e] % 3] + 12, 1.2), 0.12)
                else:
                    if e in (3, 7) and mood == "fun": continue
                    mm = root + 12 + tri3[MEL_FUN[e]] + (12 if mood != "fun" and e % 4 == 0 else 0)
                    add(out, t + e * beat / 2, pluck(mm), 0.16)
            if mood in ("warm", "hero"): add(out, t, pad(chord, bar_len), 0.13)
        elif mood == "sad":
            for k, mm in enumerate([root - 12, chord[1], chord[2], root + 12]):
                inst = square(mm + 12, 1.2, 0.5, 2.5) * 0.6 if style == "chiptune" else piano(mm, 2.4)
                add(out, t + k * beat, inst, 0.16)
            add(out, t, pad(chord, bar_len), 0.1)
        elif mood == "storm":
            add(out, t, strings_trem([root - 12, root, chord[1], chord[2]], bar_len), 0.22)
            add(out, t, timpani(root - 24), 0.5); add(out, t + beat * 2.5, timpani(root - 24), 0.35)
            for b in range(4):
                add(out, at(b), kick(), 0.25)
                if style == "chiptune": add(out, at(b) + beat / 2, square(root + 12 + (b % 2) * 3, beat * 0.3, 0.125, 6), 0.07)
        elif mood == "mystery":
            for k, mm in enumerate([chord[2] + 12, chord[1] + 12, root + 24]):
                add(out, t + k * beat * 1.3, bell(mm), 0.11)
            add(out, t, pad([root - 12] + chord, bar_len), 0.08)
        t += bar_len; bar += 1
    add(out, cut, kick(), 0.6); add(out, cut, pad([48 + key, 55 + key, 60 + key, 63 + key], 1.2), 0.18)
    return out



# ---------- v5 mix: stereo theme song, ambience beds, smooth ducking, loudness master ----------
def song_stereo(path, total, m):
    """The theme song in stereo: looped with a crossfade, a gentle dip where the voice lives (1-4 kHz) and a low cut."""
    import subprocess, imageio_ffmpeg
    tmp = os.path.join(HERE, "_song2.wav")
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-ss", str(m.get("offset", 0)), "-i", path,
                    "-ac", "2", "-ar", str(RATE), tmp], check=True)
    w = wave.open(tmp); d = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float64).reshape(-1, 2) / 32768.0; w.close(); os.remove(tmp)
    n = int(total * RATE); xf = int(1.2 * RATE); x = d.copy()
    while len(x) < n:   # crossfaded loop, no click at the seam
        r = np.linspace(0, 1, xf)[:, None]
        x = np.concatenate([x[:-xf], x[-xf:] * (1 - r) + d[:xf] * r, d[xf:]])
    x = x[:n].copy()
    F = np.fft.rfftfreq(n, 1 / RATE); X = np.fft.rfft(x, axis=0)
    g = np.ones_like(F)
    g *= 1 - 0.45 * np.exp(-((np.log2(np.maximum(F, 1) / 2200)) ** 2) / (2 * 0.7 ** 2))   # about -5 dB around 2.2 kHz
    g *= 1 / np.sqrt(1 + (70 / np.maximum(F, 1)) ** 4)                                     # low cut under 70 Hz
    x = np.fft.irfft(X * g[:, None], n=n, axis=0)
    fi, fo = int(0.25 * RATE), int(2.5 * RATE)
    x[:fi] *= np.linspace(0, 1, fi)[:, None]; x[-fo:] *= np.linspace(1, 0, fo)[:, None]
    return x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * m.get("songLevel", 0.05)


def env_follow(x, att, rel):
    """smooth 0..1 gain curve: fast attack, slow release (no pumping)"""
    a, b = np.exp(-1 / (att * RATE)), np.exp(-1 / (rel * RATE)); y = np.empty_like(x); v = x[0]
    step = 64
    for i in range(0, len(x), step):
        tgt = x[i]; k = a if tgt < v else b; v = tgt + (v - tgt) * k ** step; y[i:i + step] = v
    return y


def master(st):
    """soft-knee limiter + loudness to about -14 LUFS-ish (RMS target), peak <= -1 dBFS"""
    rms = np.sqrt(np.mean(st ** 2)) + 1e-9; st = st * (0.16 / rms)
    st = np.tanh(st * 1.15) / np.tanh(1.15)
    return st / max(1.0, np.abs(st).max() / 0.89)


HOLES = {"boom": 0.9, "stinger": 1.3, "drop": 1.2, "scratch": 1.1, "awkward": 1.9}   # seconds


def fmt(t):
    ms = int(round(t * 1000)); return "%02d:%02d:%02d,%03d" % (ms // 3600000, ms // 60000 % 60, ms // 1000 % 60, ms % 1000)


def is_huss(i): s = ST.get("speakers", []); return i < len(s) and s[i] == "huss"


def main():
    voices = [read_wav(os.path.join(HERE, "audio", "scene_%02d.wav" % (i + 1))) for i in range(len(ST["lines"]))]
    scenes, subs, t = [], [], 0.0
    for i, v in enumerate(voices):
        vd = len(v) / RATE; hs = is_huss(i); dur = max(1.0 if hs else ST.get("minDur", MIN_DUR), LEAD + vd + TAIL)
        if i == len(voices) - 1: dur += ST.get("endHold", 0)  # let the final image breathe
        scenes.append({"start": round(t, 3), "dur": round(dur, 3), "voice": round(vd, 3)})
        wpath = os.path.join(HERE, "audio", "scene_%02d.words.json" % (i + 1))
        if ST.get("captions", "word") == "word" and os.path.exists(wpath):
            words = [w for w in json.load(open(wpath)) if w["w"].strip()]
            # attach punctuation from the script line to each spoken word
            toks = ST["lines"][i].split(); ti = 0
            for k, wd in enumerate(words):
                txt = wd["w"]
                for j in range(ti, min(ti + 4, len(toks))):
                    if txt.lower().strip(".,!?\"'") in toks[j].lower(): txt = toks[j]; ti = j + 1; break
                s0 = t if k == 0 else t + LEAD + wd["t"]
                e0 = t + dur if k == len(words) - 1 else t + LEAD + words[k + 1]["t"]
                if hs: e0 = min(e0, s0 + 0.34)      # the word pops with every shout, nothing in the pause
                subs.append({"start": round(s0, 3), "end": round(e0, 3), "text": txt})
        else:
            chunks = ST["chunks"][i]; w = [len(c) + 6 for c in chunks]; tot = sum(w); cs = t + LEAD
            for k, c in enumerate(chunks):
                ce = cs + vd * w[k] / tot
                subs.append({"start": round(t if k == 0 else cs, 3), "end": round(t + dur if k == len(chunks) - 1 else ce, 3), "text": c})
                cs = ce
        t += dur
    total = t; N = int(total * RATE)
    voice = np.zeros(N); gate = np.zeros(N)
    for i, v in enumerate(voices):
        st = scenes[i]["start"] + LEAD; add(voice, st, v, ST.get("hussGain", 1.35) if is_huss(i) else 0.95)
        gate[int(st * RATE):int((st + len(v) / RATE) * RATE)] = 1
    M = ST.get("music", {})
    duck = 1 - (1 - M.get("duck", 0.42)) * env_follow(gate, 0.06, 0.45)       # music dips under the voice, swells in the gaps
    # places: one background per line; effects echo in the space of their shot
    amb = ST.get("ambience") or "none"
    kinds = [amb] * len(scenes) if isinstance(amb, str) else (list(amb) + [amb[-1]] * len(scenes))[:len(scenes)]
    fx, hole, sv, times = np.zeros((N, 2)), np.ones(N), ST.get("sfxVolume", 1.0), []
    for k, (sc, frac, kind, *o) in enumerate(ST.get("sfx", [])):
        o = o[0] if o else {}; at = scenes[sc]["start"] + scenes[sc]["dur"] * frac; times.append(at)
        sp = o.get("space") or sounds.SPACE_OF.get((kinds[sc] or "none").split("+")[0], "room")
        sounds.put(fx, at, sounds.fx(kind, sp, o.get("pan", 0), 11 + k), o.get("gain", 1) * sv)      # a new seed each time: no two pops alike
        if kind in HOLES:                                                                           # big moments: the music and the place drop away
            t0, d, g = int(at * RATE), int(HOLES[kind] * RATE), 0.25; b0 = min(N, t0 + d); hole[t0:b0] = np.minimum(hole[t0:b0], g + (1 - g) * (np.arange(b0 - t0) / d) ** 3)
    for i, sc in enumerate(scenes):         # HUSS: music and background almost disappear, so the shouts hit alone
        if is_huss(i): a, b = int(max(0, sc["start"] - 0.04) * RATE), int((sc["start"] + LEAD + sc["voice"] + 0.12) * RATE); hole[a:b] = np.minimum(hole[a:b], 0.1)
    if ST.get("transitions", True):
        for i in range(1, len(scenes)):
            at = scenes[i]["start"]
            if kinds[i] != kinds[i - 1] and "none" not in (kinds[i], kinds[i - 1]) and all(abs(x - at) > 0.35 for x in times): sounds.put(fx, at - 0.16, sounds.fx("swish", "dry", 0, i), 0.4 * sv)
    tf = theme_file(M)
    if tf: print("music: song file (stereo)", tf); mus = song_stereo(tf, total, M)
    else: m1 = music(scenes, total); mus = np.stack([m1, m1], 1)
    mus *= (duck * hole * M.get("volume", 0.85))[:, None]
    # background beds, crossfaded between places; they dip a little under the voice and rise in the gaps
    bed, xf = np.zeros((N, 2)), int(0.18 * RATE)
    for j, kind in enumerate(sorted({q for k in kinds for q in (k or "none").split("+")} - {"none"})):
        g = np.zeros(N)
        for i, sc in enumerate(scenes):
            if kind in (kinds[i] or "none").split("+"): g[int(sc["start"] * RATE):int((sc["start"] + sc["dur"]) * RATE) + 1] = 1
        c = np.cumsum(np.concatenate([np.full(xf, g[0]), g, np.full(xf, g[-1])])); g = (c[2 * xf:] - c[:-2 * xf]) / (2 * xf)
        bed += sounds.bed(kind, N, 3 + j) * g[:N, None]
    bed *= (ST.get("ambienceVolume", 0.55) / 0.55 * 1.4 * hole * (1 - 0.35 * env_follow(gate, 0.1, 0.6)))[:, None]
    fx *= (1 - 0.25 * env_follow(gate, 0.05, 0.25))[:, None]
    vc = np.stack([voice, voice], 1)
    if os.environ.get("STEMS"): np.savez(os.path.join(HERE, "stems.npz"), voice=vc.astype("f4"), fx=fx.astype("f4"), mus=mus.astype("f4"), bed=bed.astype("f4"), gate=gate.astype("f4"))
    mix = master(vc + fx + mus + bed)
    with wave.open(os.path.join(HERE, "mix.wav"), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(RATE); w.writeframes((mix * 32767).astype("<i2").tobytes())
    json.dump({"total": round(total, 3), "scenes": scenes, "subs": subs}, open(os.path.join(HERE, "timeline.json"), "w"), indent=1)
    with open(os.path.join(HERE, "..", "subtitles.srt"), "w", encoding="utf-8") as f:
        for k, s in enumerate(subs): f.write("%d\n%s --> %s\n%s\n\n" % (k + 1, fmt(s["start"]), fmt(s["end"]), s["text"]))
    print("audio: %.2fs, %d scenes, %d subtitle lines" % (total, len(scenes), len(subs)))
    for i, s in enumerate(scenes): print("  scene %d  start %.2f  dur %.2f" % (i + 1, s["start"], s["dur"]))


if __name__ == "__main__":
    main()
