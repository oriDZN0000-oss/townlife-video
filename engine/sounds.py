"""TownLife sound engine v6: stereo effects, living background beds, room echo. numpy only. See SOUNDS.md.
fx(kind, space, pan, seed) -> (n, 2)     bed(kind, n, seed) -> (n, 2)
A real recording always wins: put <kind>.wav/.mp3/.m4a in the skill's assets/sounds/fx/ or assets/sounds/bg/."""
import functools, glob, os, subprocess, wave
import numpy as np

RATE = 44100
LIB = os.path.join(os.path.expanduser("~"), ".claude", "skills", "townlife-video", "assets", "sounds")
TAU = 2 * np.pi


# ---------- tools ----------
def T(d): return np.arange(int(d * RATE)) / RATE
def R(seed): return np.random.default_rng(seed)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def sweep(f): return np.sin(TAU * np.cumsum(f) / RATE)
def unit(x): return x / (np.abs(x).max() + 1e-9)


def fade(x, a=0.004, b=0.03):
    x = np.array(x, float); na, nb = min(len(x), int(a * RATE)), min(len(x), int(b * RATE)); sh = (-1,) + (1,) * (x.ndim - 1)
    if na: x[:na] *= np.linspace(0, 1, na).reshape(sh)
    if nb: x[-nb:] *= np.linspace(1, 0, nb).reshape(sh)
    return x


def put(buf, at, sig, g=1.0, pan=0.0):
    """mix mono or stereo sig into a stereo buffer; pan -1..1 (equal power)"""
    i = int(at * RATE)
    if i < 0 or i >= len(buf): return
    sig = sig[:len(buf) - i]
    if sig.ndim == 1: a = (pan + 1) * np.pi / 4; sig = np.stack([sig * np.cos(a), sig * np.sin(a)], 1) * 1.2
    buf[i:i + len(sig)] += sig * g


def mono(d): return np.zeros(int(d * RATE))


def put1(buf, at, sig, g=1.0):
    i = int(at * RATE)
    if 0 <= i < len(buf): sig = sig[:len(buf) - i]; buf[i:i + len(sig)] += sig * g


def band(x, lo=20, hi=20000, o=2):
    """smooth band-pass (zero phase), works on (n,) and (n,2)"""
    n = len(x); m = 1 << int(np.ceil(np.log2(n + 2048))); F = np.maximum(np.fft.rfftfreq(m, 1 / RATE), 1e-3)
    g = 1 / np.sqrt(1 + (lo / F) ** (2 * o)) / np.sqrt(1 + (F / hi) ** (2 * o))
    return np.fft.irfft(np.fft.rfft(x, m, axis=0) * (g if x.ndim == 1 else g[:, None]), m, axis=0)[:n]


def nz(d, lo, hi, seed): return unit(band(R(seed).standard_normal(int(d * RATE)), lo, hi))


def modal(d, modes):
    """a struck object: modes = [(Hz, decay 1/s, amp), ...]"""
    t = T(d); return sum(a * np.sin(TAU * f * t + i) * np.exp(-t * k) for i, (f, k, a) in enumerate(modes)) * np.minimum(1, t / 0.0008)


def slow(n, period, seed, lo=0.0):
    """slow random 'breathing' curve between lo and 1"""
    k = max(4, int(n / RATE / period) + 3); p = R(seed).uniform(lo, 1, k); x = np.linspace(0, k - 1.001, n); i = x.astype(int); u = x - i; u = u * u * (3 - 2 * u)
    return p[i] * (1 - u) + p[np.minimum(i + 1, k - 1)] * u


def stretch(x, k, g=0.05):
    """granular time-stretch (keeps the pitch)"""
    w = int(g * RATE); h = w // 2; win = np.hanning(w); m = max(1, int(len(x) * k / h)); out = np.zeros(m * h + w); r = R(5)
    for i in range(m):
        s = int(np.clip(i * h / k + r.integers(-w // 6, w // 6 + 1), 0, max(0, len(x) - w))); q = x[s:s + w]; out[i * h:i * h + len(q)] += q * win[:len(q)]
    return out


def vary(x, k): return np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)   # k>1: higher and faster


# ---------- spaces: every effect sits in the room it happens in ----------
SPACES = {"out": (0.35, 14, 5000, 0.05), "room": (0.4, 13, 5500, 0.17), "class": (0.6, 9, 5000, 0.2), "hall": (1.5, 4.2, 4200, 0.34), "big": (2.6, 2.4, 3200, 0.45), "dry": None}
SPACE_OF = {"street": "out", "outdoor": "out", "park": "out", "night": "out", "rain": "out", "beach": "out", "playground": "out", "wind": "out",
            "room": "room", "home": "room", "bedroom": "room", "shop": "room", "kitchen": "room", "class": "class", "cafe": "class", "library": "class",
            "hallway": "hall", "crowd": "hall", "attic": "hall", "gym": "hall", "tense": "big", "magic": "big", "none": "big"}


@functools.lru_cache(None)
def _ir(space):
    d, k, hi, wet = SPACES[space]; t = T(d); x = np.stack([R(3).standard_normal(len(t)), R(4).standard_normal(len(t))], 1) * np.exp(-t * k)[:, None]; x[:int(0.006 * RATE)] = 0
    x = band(x, 180, hi); x /= np.sqrt((x ** 2).sum(0))
    for i, ms in enumerate((11, 17, 23, 31)): x[int(ms / 1000 * RATE), i % 2] += 0.45 * 0.75 ** i
    return x


def reverb(x, space, amount=1.0):
    if x.ndim == 1: x = np.stack([x, x], 1)
    if not SPACES.get(space): return x
    ir = _ir(space); n = len(x) + len(ir); m = 1 << int(np.ceil(np.log2(n)))
    out = np.fft.irfft(np.fft.rfft(x, m, axis=0) * np.fft.rfft(ir, m, axis=0), m, axis=0)[:n] * SPACES[space][3] * amount
    out[:len(x)] += x; return out


# ---------- files: user recordings and the voice clips ----------
def _load(path, ch=1):
    if not path.endswith(".wav") or ch == 2:
        import imageio_ffmpeg
        raw = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-i", path, "-f", "s16le", "-ac", str(ch), "-ar", str(RATE), "-"], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, "<i2") / 32768.0; return x.reshape(-1, 2) if ch == 2 else x
    w = wave.open(path); x = np.frombuffer(w.readframes(w.getnframes()), "<i2") / 32768.0; sr = w.getframerate(); w.close()
    return np.interp(np.arange(int(len(x) * RATE / sr)) * sr / RATE, np.arange(len(x)), x)


def user_file(group, kind):
    f = [p for p in sorted(glob.glob(os.path.join(LIB, group, kind + ".*"))) if p.rsplit(".", 1)[-1].lower() in ("wav", "mp3", "m4a", "ogg", "flac", "aac", "opus")]
    return _load(f[0], 2) if f else None


@functools.lru_cache(None)
def clips(prefix): return [unit(_load(p)) for p in sorted(glob.glob(os.path.join(LIB, "voice", prefix + "*.wav")))]


def people(prefix, d, n, spread, seed, k=1.0, lo=180, hi=7000):
    """n voices from the clip library at once, spread over `spread` seconds and across the stereo field"""
    out = np.zeros((int(d * RATE), 2)); r = R(seed); c = clips(prefix)
    if not c: put(out, 0, nz(d, 300, 2500, seed) * np.sin(np.pi * T(d) / d)); return out
    o = r.permutation(len(c))
    for i in range(n):
        x = vary(c[o[i % len(c)]], r.uniform(0.93, 1.1)); x = stretch(x, k * r.uniform(0.9, 1.15)) if k != 1 else x
        put(out, r.uniform(0, spread) if i else 0, fade(x, 0.01, 0.08), r.uniform(0.45, 1), r.uniform(-0.85, 0.85))
    return band(out, lo, hi)


def walla(n, who, voices, seed, hi=2600):
    """endless chatter: many overlapping voices, muffled so that no word competes with the narrator"""
    out = np.zeros((n, 2)); r = R(seed); c = clips("chat_" + who)
    if not c: return np.stack([band(R(seed + k).standard_normal(n), 250, 1600) * slow(n, 0.25, seed + k) for k in (0, 1)], 1)
    for v in range(voices):
        pan = r.uniform(-0.9, 0.9); g = r.uniform(0.4, 1); t = -r.uniform(0, 8); x = vary(c[v % len(c)], r.uniform(0.94, 1.07))
        while t < n / RATE:
            s = x if t >= 0 else x[int(-t * RATE):]
            if len(s): put(out, max(0, t), s, g, pan)
            t += len(x) / RATE + r.uniform(0.2, 2.5)
    return band(out, 220, hi)


# ---------- small building blocks ----------
def _step(seed, hard=1.0):
    r = R(seed); x = mono(0.22); put1(x, 0, modal(0.12, [(r.uniform(95, 125), 45, 1), (r.uniform(210, 260), 60, 0.4)]), 0.8)
    put1(x, 0.0, nz(0.05, 900, 5000, seed) * np.exp(-T(0.05) * 90), 0.35 * hard); put1(x, 0.055, nz(0.09, 400, 3500, seed + 1) * np.exp(-T(0.09) * 45), 0.22); return x


def _wood(seed, f=190, d=0.3):
    r = R(seed); j = lambda: r.uniform(0.96, 1.04)
    x = modal(d, [(f * j(), 26, 1), (f * 2.32 * j(), 38, 0.6), (f * 4.2 * j(), 60, 0.35), (f * 6.7 * j(), 90, 0.2)]); put1(x, 0, nz(0.012, 800, 9000, seed) * np.exp(-T(0.012) * 300), 0.6); return x


def _glass(f, d=0.9, k=7): return modal(d, [(f, k, 1), (f * 2.76, k * 1.6, 0.5), (f * 5.4, k * 2.6, 0.25), (min(f * 8.9, 18000), k * 4, 0.12)])
def _bell(f, d=2.2, k=2.0): return modal(d, [(f, k, 1), (f * 1.003, k, 0.5), (f * 2.0, k * 1.5, 0.45), (f * 3.01, k * 2.4, 0.22), (f * 4.2, k * 4, 0.1)])


def _clap(seed):
    r = R(seed); x = mono(0.12); f = r.uniform(900, 1700)
    for k in range(3): put1(x, k * 0.007, nz(0.07, f * 0.6, f * 2.6, seed * 7 + k) * np.exp(-T(0.07) * (120 if k < 2 else 55)), 0.7)
    return x


def _claps(d, rate, seed):
    out = np.zeros((int(d * RATE), 2)); r = R(seed); c = [_clap(seed + i) for i in range(14)]
    for _ in range(int(d * rate)): u = r.random(); put(out, u * d, c[r.integers(14)], r.uniform(0.2, 1) * min(1, u / 0.12) * min(1, (1 - u) / 0.45), r.uniform(-0.9, 0.9))
    return out


def _bird(seed):
    r = R(seed); kind = r.integers(4); out = mono(1.1); f = r.uniform(2700, 4600); t = 0.0
    for k in range(int(r.integers(2, 7))):
        tt = T([0.07, 0.14, 0.05, 0.1][kind] * r.uniform(0.8, 1.2)); d = len(tt) / RATE; u = tt / d
        fr = [f * (1.25 - 0.5 * u), f * (0.85 + 0.35 * np.sin(np.pi * u)), f * (1 + 0.18 * np.sin(TAU * 1.5 * u)), f * (0.8 + 0.5 * u ** 2)][kind] * (1 + 0.04 * (k % 2))
        put1(out, t, (sweep(fr) + 0.12 * sweep(fr * 2)) * np.sin(np.pi * u) ** 1.5, 1 - 0.08 * k); t += d + r.uniform(0.03, 0.09)
        if t > 0.95: break
    return out


def _car(d, seed):
    """a car driving by: rises, falls, crosses the stereo field"""
    t = T(d); u = t / d; e = np.exp(-((u - 0.5) / 0.17) ** 2); x = unit(band(R(seed).standard_normal(len(t)), 90, 900)) * 0.8 + unit(band(R(seed + 1).standard_normal(len(t)), 900, 3200)) * 0.35 * e
    dop = 1.06 - 0.12 / (1 + np.exp(-(u - 0.5) * 22)); x = unit(x) + 0.12 * sweep(62 * dop) + 0.07 * sweep(124 * dop)
    a = u if seed % 2 else 1 - u; a = np.clip(0.5 + (a - 0.5) * 1.5, 0, 1) * np.pi / 2
    return np.stack([x * e * np.cos(a), x * e * np.sin(a)], 1)


def _bark(seed):
    r = R(seed); out = mono(0.75); t = T(0.16); u = t / 0.16
    for k in range(2):
        f = r.uniform(380, 460) * (0.75 + 0.6 * np.sin(np.pi * u ** 0.7)); x = np.tanh(2.5 * (sweep(f) + 0.6 * sweep(2 * f) + 0.4 * sweep(3 * f))) + 0.5 * nz(0.16, 600, 3000, seed + k)
        put1(out, k * 0.33, x * np.sin(np.pi * u ** 0.6))
    return band(out, 250, 3200)


def _whoosh(d, lo, hi, seed, move=1):
    """air rushing past: moving filter + stereo travel"""
    t = T(d); u = t / d; e = np.sin(np.pi * u ** 0.8) ** 2; n = R(seed).standard_normal(len(t)); c = np.sin(np.pi * u) * 5
    x = sum(unit(band(n, f * 0.7, f * 1.4)) * np.exp(-((c - i) / 1.1) ** 2) for i, f in enumerate(lo * (hi / lo) ** (i / 5) for i in range(6)))
    a = np.clip(u if move > 0 else 1 - u, 0.08, 0.92) * np.pi / 2
    return np.stack([x * e * np.cos(a), x * e * np.sin(a)], 1)


def _trombone(m, d, wob=0):
    t = T(d); f = hz(m) * (1 + 0.012 * np.sin(TAU * 5.5 * t) * np.minimum(1, t / 0.2) * (1 + wob * 2)) * (1 - wob * 0.06 * t / d); ph = np.cumsum(f) / RATE
    x = sum(np.sin(TAU * k * ph) / k ** (1.25 + 0.25 * (1 - np.minimum(1, t / 0.06))) for k in range(1, 12)); wah = 0.6 + 0.4 * np.sin(np.pi * np.minimum(1, t / (d * 0.8)))
    return fade(band(x, 120, 2400) * wah, 0.03, 0.09)


def _snare(seed): t = T(0.22); return nz(0.22, 700, 9000, seed) * np.exp(-t * 24) * 0.8 + modal(0.22, [(185, 28, 0.6), (330, 34, 0.3)])
def _kick(): t = T(0.4); return sweep(48 + 110 * np.exp(-t * 38)) * np.exp(-t * 9)
def _cymbal(d, seed, k=3.0): t = T(d); return nz(d, 3500, 16000, seed) * np.exp(-t * k) + 0.05 * modal(d, [(f, k * 1.3, 1) for f in (2950, 4130, 5270, 6810, 8230)])


def _crickets(d, seed, f=4300):
    out = mono(d); t = 0.05; r = R(seed); x = T(0.034); c = np.sin(TAU * f * x) * np.hanning(len(x))
    while t < d - 0.3:
        for k in range(3): put1(out, t + k * 0.052, c, r.uniform(0.7, 1))
        t += r.uniform(0.42, 0.62)
    return out


def _creak(d, f0, seed):
    """stick-slip: irregular ticks exciting wood, like a real hinge"""
    out = mono(d + 0.15); r = R(seed); t = 0.0; w = modal(0.06, [(520, 70, 1), (1130, 90, 0.8), (1870, 110, 0.6), (2900, 140, 0.35)])
    while t < d:
        u = t / d; put1(out, t, w, max(0, np.sin(np.pi * min(1, u))) ** 0.6 * r.uniform(0.6, 1)); t += r.uniform(0.85, 1.15) / (f0 * (0.7 + 0.9 * np.sin(np.pi * u) + 0.25 * np.sin(u * 17)))
    return out


def _seq(d, items):
    """stereo phrase: items = [(at, mono/stereo signal, gain, pan), ...]"""
    x = np.zeros((int(d * RATE), 2))
    for at, sig, g, p in items: put(x, at, sig, g, p)
    return x


# ---------- effects ----------
def _impacts(k, s, r):
    if k == "boom":
        t = T(2.0); x = np.tanh(1.8 * sweep(38 + 95 * np.exp(-t * 14)) * np.exp(-t * 2.3)) + 0.35 * nz(2.0, 60, 900, s) * np.exp(-t * 6)
        put1(x, 0, nz(0.03, 1500, 8000, s) * np.exp(-T(0.03) * 120), 0.5); return x
    if k == "thud": x = modal(0.5, [(62, 13, 1), (104, 18, 0.7), (190, 32, 0.4)]); put1(x, 0, nz(0.14, 150, 1800, s) * np.exp(-T(0.14) * 34), 0.6); return x
    if k == "crash":
        x = _seq(1.6, [(0, modal(0.5, [(75, 10, 1), (140, 16, 0.6)]), 0.9, 0), (0, nz(0.5, 500, 9000, s) * np.exp(-T(0.5) * 11), 0.7, 0)])
        for i in range(16): put(x, 0.03 + r.exponential(0.22), _wood(s + i, r.uniform(240, 700)) if i % 2 else _glass(r.uniform(1800, 4200), 0.4, 16), r.uniform(0.15, 0.5), r.uniform(-0.9, 0.9))
        return x
    if k == "knock": return _seq(0.95, [(a, _wood(s + i, 165, 0.25), g, 0) for i, (a, g) in enumerate(((0, 0.85), (0.19, 0.75), (0.38, 1)))])
    if k == "click": return _seq(0.12, [(0, modal(0.05, [(2300, 160, 1), (4100, 220, 0.6)]), 1, 0), (0.05, modal(0.05, [(1900, 180, 1), (3500, 230, 0.5)]), 0.6, 0)])
    if k == "drop": t = T(2.2); return np.tanh(1.5 * sweep(30 + 70 * np.exp(-t * 2.0))) * np.exp(-t * 1.5) * np.minimum(1, t / 0.01)
    if k == "stinger": t = T(2.6); return _seq(2.8, [(0, _impacts("boom", s, r), 0.9, 0), (0, band(sum(((hz(m) * t) % 1 - 0.5) for m in (38, 45, 50, 51, 57)), 80, 1800) * np.exp(-t * 1.6), 0.28, 0), (0, _cymbal(2, s), 0.12, 0)])


def _movement(k, s, r):
    if k == "whoosh": return _whoosh(0.75, 250, 3200, s)
    if k == "swish": return _whoosh(0.32, 900, 6500, s, 1 if s % 2 else -1)
    if k == "whip": return _seq(0.5, [(0, _whoosh(0.22, 700, 5000, s), 1, 0), (0.17, nz(0.05, 1200, 11000, s) * np.exp(-T(0.05) * 90), 0.9, 0)])
    if k in ("footsteps", "run"): g = 0.33 if k == "footsteps" else 0.17; return _seq(g * 5 + 0.3, [(i * g, _step(s + i * 3), r.uniform(0.8, 1), 0.25 * (-1) ** i) for i in range(5)])
    if k == "slide": u = T(0.75) / 0.75; f = 380 * 3.1 ** (u ** 1.2) * (1 + 0.008 * np.sin(u * 60)); return fade(sweep(f) + 0.1 * sweep(3 * f), 0.03, 0.06)
    if k == "slidedown": u = T(0.85) / 0.85; f = 1250 * 3.2 ** (-(u ** 1.2)) * (1 + 0.01 * np.sin(u * 70)); return fade(sweep(f) + 0.1 * sweep(3 * f), 0.03, 0.08)
    if k == "boing":
        t = T(0.95); f = 150 * (1 + 0.55 * np.sin(TAU * 11 * t * (1 + t * 0.6)) * np.exp(-t * 3.2))
        return (sweep(f) + 0.5 * sweep(2.01 * f) + 0.35 * sweep(3.03 * f) + 0.2 * sweep(5.1 * f)) * np.exp(-t * 4) * np.minimum(1, t / 0.003)
    if k == "scoot": return _seq(0.62, [(i * 0.135, _wood(s + i, r.uniform(250, 330), 0.2), r.uniform(0.6, 1), 0.2 * (-1) ** i) for i in range(4)] + [(0, _creak(0.4, 95, s), 0.22, 0)])
    if k == "skid": t = T(0.6); f = 900 - 350 * t / 0.6; return (np.sign(sweep(f * (1 + 0.03 * np.sin(TAU * 47 * t)))) * 0.2 + nz(0.6, 700, 2600, s)) * np.sin(np.pi * (t / 0.6) ** 0.6)


def _objects(k, s, r):
    if k == "creak": return _creak(1.0, 62, s)
    if k == "door": return _seq(1.6, [(0, _impacts("click", s, r), 0.7, 0), (0.12, _creak(0.95, 70, s), 0.75, 0)])
    if k == "doorclose": return _seq(0.6, [(0, modal(0.6, [(78, 11, 1), (150, 17, 0.7), (320, 30, 0.3)]), 1, 0), (0, nz(0.1, 200, 3000, s) * np.exp(-T(0.1) * 45), 0.7, 0), (0.05, _impacts("click", s, r), 0.4, 0)])
    if k == "doorbell": return _seq(2.4, [(0, _bell(659, 1.8, 2.4), 1, 0), (0.48, _bell(523, 1.9, 2.2), 1, 0)])
    if k == "schoolbell": t = T(1.7); return modal(1.7, [(1180, 0.4, 1), (2030, 0.6, 0.7), (3170, 0.8, 0.6), (4610, 1, 0.4)]) * np.exp(-((t * 17) % 1) * 3.5) * np.minimum(1, (1.7 - t) / 0.35)
    if k == "coin": return _seq(0.9, [(0, _glass(1976, 0.2, 14), 0.7, 0), (0.075, _glass(2637, 0.8, 6), 1, 0)])
    if k == "paper": return _seq(0.6, [(r.uniform(0, 0.45), nz(0.06, 1500, 11000, s + i) * np.hanning(int(0.06 * RATE)), r.uniform(0.2, 1), r.uniform(-0.3, 0.3)) for i in range(16)])
    if k == "typing": return _seq(1.5, [(i * 0.11 + r.uniform(0, 0.04), modal(0.05, [(r.uniform(1500, 2300), 130, 1), (330, 90, 0.8), (3900, 200, 0.4)]), r.uniform(0.5, 1), r.uniform(-0.3, 0.3)) for i in range(12)])
    if k == "eat": return _seq(0.9, [(i * 0.24 + r.uniform(0, 0.09), nz(0.03, 900, 6500, s + i * 9 + j) * np.hanning(int(0.03 * RATE)), r.uniform(0.3, 1), 0) for i in range(3) for j in range(6)])
    if k == "shutter": c = _impacts("click", s, r); return _seq(0.3, [(0, c, 1, 0), (0.09, nz(0.05, 1500, 9000, s) * np.exp(-T(0.05) * 80), 0.8, 0), (0.14, c, 0.7, 0)])


def _reveal(k, s, r):
    sc = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
    if k in ("sparkle", "magic"):
        m = k == "magic"; n = 16 if m else 9; x = np.zeros((int((2.3 if m else 1.5) * RATE), 2))
        if m:
            t = T(1.8); put(x, 0, _whoosh(1.3, 500, 5500, s), 0.3)
            for q, p in ((72, -0.6), (76, 0.6), (79, 0)): put(x, 0, np.sin(TAU * hz(q) * t) * np.sin(np.pi * t / 1.8) ** 2, 0.1, p)
        for i in range(n): put(x, i * (0.075 if m else 0.055) + r.uniform(0, 0.02), _glass(hz(84 + sc[min(10, i * 11 // n)]), 0.9, 6), 0.4 - 0.012 * i, r.uniform(-0.8, 0.8))
        return x
    if k == "poof":
        t = T(0.45); return _seq(1.1, [(0, sweep(90 + 260 * np.exp(-t * 28)) * np.exp(-t * 14), 0.9, 0), (0, nz(0.45, 250, 2600, s) * np.exp(-t * 9) * np.minimum(1, t / 0.008), 0.6, 0)]
                                + [(0.08 + i * 0.06, _glass(hz(91 + [0, 4, 7, 12, 16][i]), 0.5, 9), 0.16, r.uniform(-0.8, 0.8)) for i in range(5)])
    if k == "chime": return _seq(2.9, [(i * 0.13, _bell(hz(m), 2.3, 2), 0.42, -0.5 + i * 0.33) for i, m in enumerate((79, 83, 86, 91))])
    if k == "ding": return _bell(hz(88), 1.8, 2.6)
    if k == "success": return _seq(1.9, [(a, _bell(hz(m), 1.3, 3), 0.5, p) for a, m, p in ((0, 72, -0.4), (0.1, 76, 0), (0.2, 79, 0.4), (0.34, 84, 0), (0.34, 76, -0.5), (0.34, 79, 0.5))])
    if k == "riser":
        t = T(2.0); u = t / 2; e = u ** 2.2; tr = 0.7 + 0.3 * np.sin(TAU * np.cumsum(4 + 14 * u) / RATE)
        x = np.stack([unit(band(R(s + c).standard_normal(len(t)), 400, 7000)) for c in (0, 1)], 1) * (0.35 * e * tr)[:, None]
        return fade(x + (sum(sweep(f * 2 ** (u * 1.5)) for f in (110, 164.8, 221.5)) * 0.14 * e)[:, None], 0.02, 0.02)
    if k == "drumroll": return _seq(2.9, [(i * 0.043 + r.uniform(0, 0.005), _snare(s + i % 6), 0.15 + 0.5 * (i / 42) ** 1.5, 0) for i in range(42)] + [(1.85, _kick(), 1, 0), (1.85, _cymbal(1, s, 3.5), 0.4, 0)])


def _emotion(k, s, r):   # many voices together
    if k == "laugh": return people("laugh_", 2.1, 13, 0.85, s)
    if k == "giggle": return people("laugh_kid", 1.3, 3, 0.35, s)
    if k == "gasp": x = people("whoa_kid", 0.9, 7, 0.09, s); put(x, 0, nz(0.35, 900, 5000, s) * np.sin(np.pi * T(0.35) / 0.35) ** 2, 0.5); return x
    if k == "aww": return fade(people("aww_", 1.5, 11, 0.14, s, 2.6), 0.05, 0.4)
    if k == "cheer": x = people("yeah_", 2.2, 22, 0.8, s, 1.7) * 0.5; put(x, 0.1, _claps(2.0, 60, s), 0.8); return fade(x, 0.02, 0.5)
    if k == "applause": return _claps(2.6, 105, s)
    if k == "heartbeat": return _seq(1.9, [(a, modal(0.3, [(52, 14, 1), (88, 22, 0.6), (160, 40, 0.15)]), g, 0) for a, g in ((0, 1), (0.24, 0.7), (0.92, 1), (1.16, 0.7))])


def _comedy(k, s, r):
    if k == "pop": t = T(0.13); x = mono(0.16); put1(x, 0, sweep(380 + 900 * (t / 0.13) ** 0.6) * np.exp(-t * 34) * np.minimum(1, t / 0.001)); put1(x, 0, nz(0.006, 1500, 9000, s), 0.3); return x
    if k == "bubble": t = T(0.1); return _seq(1.0, [(i * 0.13 + r.uniform(0, 0.04), sweep(r.uniform(350, 800) * (1 + 1.3 * t / 0.1)) * np.exp(-t * 28), r.uniform(0.6, 1), r.uniform(-0.5, 0.5)) for i in range(6)])
    if k == "gulp": t = T(0.16); h = np.hanning(len(t)); return _seq(0.42, [(0, sweep(210 + 260 * t / 0.16) * h, 1, 0), (0.17, sweep(420 - 230 * t / 0.16) * h, 0.9, 0)])
    if k == "rimshot": return _seq(1.9, [(0, _snare(s), 0.8, -0.2), (0.15, modal(0.35, [(145, 12, 1), (290, 20, 0.3)]), 0.8, 0.25), (0.42, _kick(), 0.8, 0), (0.42, _cymbal(1.4, s, 3.4), 0.5, 0.2)])
    if k == "fail": return _seq(2.8, [(a, _trombone(m, d, w), 1, 0) for a, m, d, w in ((0, 58, 0.34, 0), (0.38, 57, 0.34, 0), (0.76, 56, 0.34, 0), (1.14, 55, 1.4, 1))])
    if k == "scratch":
        t = T(0.55); m = np.abs(np.sin(TAU * 2.6 * t)); x = band(np.tanh(3 * sweep(250 + 1500 * m ** 1.5)) * 0.35 + 0.8 * R(s).standard_normal(len(t)) * m, 300, 5500); return fade(x * (1 - t / 0.6), 0.002, 0.03)
    if k == "awkward": return fade(_crickets(1.9, s), 0.02, 0.2)


def _tech(k, s, r):
    if k == "ping": return _seq(0.9, [(0, _glass(1318, 0.5, 11), 1, 0), (0.09, _glass(1760, 0.75, 8), 1, 0)])
    if k == "ring": return _seq(1.9, [(i * 0.085 + (0.0 if i < 8 else 0.28), _glass([1318, 1568, 2093, 1568][i % 4], 0.3, 12), 0.8, 0) for i in range(16)])
    if k == "alarm": b = fade(np.tanh(2 * np.sin(TAU * 2050 * T(0.075))), 0.003, 0.006); return _seq(1.5, [(i * 0.12 + (i // 4) * 0.22, b, 1, 0) for i in range(8)])
    if k == "tick": return _seq(2.1, [(i * 0.5, modal(0.07, [(2600 if i % 2 else 2100, 110, 1), (5200, 180, 0.5), (700, 80, 0.4)]), 1, 0) for i in range(4)])
    if k == "zap":
        t = T(0.55); f = 130 + 2300 * np.exp(-t * 11)
        return band(np.tanh(3 * sweep(f * (1 + 0.15 * np.sin(TAU * 63 * t)))) * np.exp(-t * 6) + 0.4 * nz(0.55, 2500, 12000, s) * (r.random(len(t)) > 0.6) * np.exp(-t * 8), 90, 9000)
    if k == "glitch":
        t = T(0.05); return band(_seq(0.75, [(i * 0.075, fade(np.sign(np.sin(TAU * r.choice([110, 220, 440, 880, 1760]) * t)) * 0.5 + 0.4 * r.standard_normal(len(t)), 0.001, 0.002), r.uniform(0.4, 1), r.choice([-0.8, 0, 0.8])) for i in range(9)]), 120, 8000)


def _world(k, s, r):
    if k == "thunder":
        t = T(3.6); x = np.stack([unit(band(R(s + c).standard_normal(len(t)), 25, 260)) for c in (0, 1)], 1) * (np.exp(-t * 0.95) * slow(len(t), 0.25, s, 0.25))[:, None]
        put(x, 0, nz(0.5, 300, 7000, s) * np.exp(-T(0.5) * 9) * slow(len(T(0.5)), 0.03, s), 0.6, 0.2); return x
    if k in ("rain", "wind"): return fade(bed(k, int(4 * RATE), s), 0.5, 0.8)
    if k == "rumble": t = T(2.6); return unit(band(R(s).standard_normal(len(t)), 25, 110)) * np.sin(np.pi * t / 2.6) * slow(len(t), 0.12, s, 0.5)
    if k == "splash":
        t = T(0.8); b = T(0.05); x = _seq(1.4, [(0, nz(0.8, 350, 6500, s) * np.exp(-t * 6) * np.minimum(1, t / 0.02), 1, 0)])
        for _ in range(18): put(x, 0.12 + r.exponential(0.25), sweep(r.uniform(700, 1500) * (1 + b * 12)) * np.exp(-b * 60), r.uniform(0.1, 0.4), r.uniform(-0.8, 0.8))
        return x
    if k == "birds": return _seq(2.0, [(r.uniform(0, 0.9), _bird(s + i), r.uniform(0.5, 1), r.uniform(-0.9, 0.9)) for i in range(4)])
    if k == "bark": return _bark(s)
    if k == "car": return _car(2.6, s)
    if k == "horn": t = T(0.5); return fade(band(sum(((f * t) % 1 - 0.5) for f in (392, 494)), 250, 3000), 0.01, 0.05)


GROUPS = {_impacts: "boom thud crash knock click drop stinger", _movement: "whoosh swish whip footsteps run slide slidedown boing scoot skid",
          _objects: "creak door doorclose doorbell schoolbell coin paper typing eat shutter", _reveal: "sparkle magic poof chime ding success riser drumroll",
          _emotion: "laugh giggle gasp aww cheer applause heartbeat", _comedy: "pop bubble gulp rimshot fail scratch awkward",
          _tech: "ping ring alarm tick zap glitch", _world: "thunder rain wind rumble splash birds bark car horn"}
MAKER = {k: f for f, ks in GROUPS.items() for k in ks.split()}
FX_KINDS = list(MAKER)
LEVEL = {"boom": 1.25, "stinger": 1.2, "drop": 1.15, "thud": 1.1, "heartbeat": 1.1, "rumble": 0.9, "laugh": 0.95, "applause": 0.75, "cheer": 0.9, "rain": 0.5, "wind": 0.5, "swish": 0.7, "whoosh": 0.8, "tick": 0.6, "click": 0.6,
         "typing": 0.6, "paper": 0.5, "alarm": 0.5, "ring": 0.6, "ping": 0.65, "ding": 0.65, "glitch": 0.55, "zap": 0.65, "schoolbell": 0.55, "slide": 0.55, "slidedown": 0.55, "fail": 0.75, "scratch": 0.75, "birds": 0.5, "awkward": 0.45,
         "car": 0.6, "horn": 0.55, "creak": 0.75, "door": 0.8, "sparkle": 0.65, "magic": 0.75, "chime": 0.7, "coin": 0.6, "footsteps": 0.75, "run": 0.75}


def loud(x):  # loudest 60 ms
    m = (x ** 2).mean(1); w = int(0.06 * RATE); c = np.cumsum(np.concatenate([[0], m, np.zeros(w)])); return np.sqrt(max(0, (c[w:] - c[:-w]).max()) / w)


PHONE = ("boom", "drop", "stinger", "thud", "heartbeat", "rumble", "doorclose", "footsteps", "run")


def phone(x):
    """deep sounds vanish on phone speakers: add the overtones (180-1200 Hz) the ear uses to imagine the bass"""
    return unit(x) + 0.7 * band(np.tanh(5 * unit(x)), 180, 1200)


def _fx(k, s): return MAKER[k](k, s, R(s))


def fx(kind, space="room", pan=0.0, seed=1):
    """one effect, stereo, placed in a space, at a steady perceived loudness"""
    kind = {"bell": "ding"}.get(kind, kind)   # old name
    x = user_file("fx", kind)
    if x is None:
        if kind not in MAKER: raise ValueError("unknown sfx kind: %s (see SOUNDS.md)" % kind)
        x = np.asarray(_fx(kind, seed), float)
        if x.ndim == 1: b = np.zeros((len(x), 2)); put(b, 0, x); x = b
        if kind in PHONE: x = phone(x)
        x = reverb(fade(x, 0.0, 0.015), space)
    if pan: x = x * np.array([min(1, 1 - pan), min(1, 1 + pan)])
    return x * min(0.15 / (loud(x) + 1e-9), 0.6 / (np.abs(x).max() + 1e-9)) * LEVEL.get(kind, 0.85)


# ---------- background beds ----------
BEDS = ("street", "outdoor", "park", "playground", "beach", "wind", "rain", "night", "home", "room", "bedroom", "kitchen", "shop", "class", "library", "hallway", "cafe", "gym", "crowd", "attic", "tense", "magic", "none")
BED_LEVEL = {"crowd": 1.35, "rain": 1.1, "cafe": 1.1, "playground": 1.1, "gym": 1.1, "room": 0.7, "home": 0.75, "bedroom": 0.6, "library": 0.65, "attic": 0.85, "wind": 0.9, "night": 0.8}


def _rmsn(x): return x / (np.sqrt((x ** 2).mean()) + 1e-9)


def _air(n, lo, hi, seed, period=3.0, floor=0.5):
    """moving air, level 1 = RMS 1"""
    return _rmsn(np.stack([band(R(seed + c).standard_normal(n), lo, hi, 2) * slow(n, period, seed + 5 + c, floor) for c in (0, 1)], 1))


def _every(out, gap, make, seed, g=(0.5, 1), pan=0.9, first=None):
    """scatter small events: make(seed) every gap=(min,max) seconds"""
    r = R(seed); t = r.uniform(*(first or (0.1, gap[0]))); i = 0
    while t < len(out) / RATE: put(out, t, unit(make(seed * 31 + i)), r.uniform(*g), r.uniform(-pan, pan)); t += r.uniform(*gap); i += 1


def _hall(x): return reverb(x, "hall")[:int(1.5 * RATE)]
def _owl(q): t = [T(0.18), T(0.5)]; h = [np.sin(TAU * 390 * a) * np.hanning(len(a)) for a in t]; return np.concatenate([h[0], mono(0.12), h[1]])


def _outdoor_bed(kind, n, s, ev):
    if kind in ("street", "outdoor", "park", "playground"):
        base = _air(n, 120, 900, s, 3, 0.5) + _air(n, 1800, 6000, s + 20, 2.2, 0.1) * 0.3      # breeze + leaves
        _every(ev, (0.9, 2.6) if kind != "street" else (1.5, 3.8), _bird, s + 1, (0.12, 0.4))
        if kind == "street":
            base += _air(n, 50, 220, s + 40, 5, 0.6) * 0.7; _every(ev, (5, 9), lambda q: _car(4.2, q), s + 2, (0.45, 0.8), 0, (0, 2)); _every(ev, (11, 20), lambda q: band(_bark(q), 200, 1800), s + 3, (0.2, 0.35))
        if kind == "playground":
            base = base * 0.6 + _rmsn(walla(n, "kid", 12, s + 4, 3200)) * 0.9; _every(ev, (3, 6), lambda q: band(people("laugh_kid", 1.2, 2, 0.3, q), 300, 3000), s + 5, (0.25, 0.45)); _every(ev, (2.4, 2.6), lambda q: _creak(0.5, 120, q), s + 6, (0.06, 0.1), 0.5)
        return base
    if kind == "beach":
        t = T(5.5); w = (t / 5.5) ** 0.7; base = np.zeros((n, 2))
        for k in range(int(n / RATE / 3.6) + 1): put(base, k * 3.6, nz(5.5, 250, 5500, s + k) * np.sin(np.pi * w) ** 2.2, 1, 0.5 * (-1) ** k)
        g = T(0.5); _every(ev, (5, 10), lambda q: sweep(np.interp(g, [0, 0.1, 0.5], [900, 1500, 950])) * np.hanning(len(g)), s + 1, (0.12, 0.25)); return _rmsn(base) + _air(n, 80, 600, s + 60) * 0.3
    if kind == "wind": return _air(n, 150, 700, s, 1.6, 0.05) + _air(n, 500, 1500, s + 9, 1.1, 0) * 0.5
    if kind == "rain":
        r = R(s); sec = n / RATE; dr = [nz(0.018, 1200 + 400 * i, 7000, s + i) * np.exp(-T(0.018) * 260) for i in range(8)]; d = np.zeros((n, 2))
        for _ in range(int(sec * 55)): put(d, r.uniform(0, sec), dr[r.integers(8)], r.uniform(0.15, 0.9), r.uniform(-1, 1))
        return _air(n, 900, 9000, s, 4, 0.75) + _air(n, 120, 500, s + 7, 4, 0.6) * 0.5 + _rmsn(d) * 0.8
    base = _air(n, 100, 500, s, 4, 0.5); c = np.zeros((n, 2))   # night
    for i, f in enumerate((4150, 4620, 3900)): put(c, 0.17 * i, _crickets(n / RATE, s + i, f), 1 - 0.25 * i, (-0.7, 0.6, 0.1)[i])
    _every(ev, (7, 13), _owl, s + 2, (0.2, 0.35), 0.8, (1, 4)); return base + _rmsn(c) * 0.6


def _indoor_bed(kind, n, s, ev):
    tone = _air(n, 70, 420, s, 5, 0.8) + (0.12 * np.sin(TAU * 120 * np.arange(n) / RATE))[:, None]
    if kind in ("home", "room", "bedroom", "library"):
        tk = [modal(0.05, [(a, 130, 1), (a * 2.1, 190, 0.5), (a / 3, 90, 0.5)]) for a in (1900, 1500)]
        for i in range(int(n / RATE)): put(ev, i + 0.3, tk[i % 2], 0.07, 0.55)                  # wall clock
        _every(ev, (6, 12), lambda q: band(_bird(q), 200, 2200), s + 1, (0.05, 0.1))              # birds outside the window
    if kind == "library": _every(ev, (2, 5), lambda q: _fx("paper", q), s + 4, (0.06, 0.14))
    if kind == "kitchen": tone += _air(n, 2500, 8000, s + 8, 0.7, 0.3) * 0.15; _every(ev, (1.2, 3), lambda q: _glass(R(q).uniform(1700, 3600), 0.4, 18), s + 1, (0.08, 0.2))
    if kind == "class":
        tone = tone * 0.6 + _rmsn(walla(n, "kid", 9, s + 2, 2100)) * 0.8; _every(ev, (2.2, 4.5), lambda q: _wood(q, R(q).uniform(220, 420), 0.15), s + 3, (0.08, 0.2))
        _every(ev, (2.5, 5), lambda q: _fx("paper", q), s + 4, (0.05, 0.12)); _every(ev, (6, 11), lambda q: band(people("laugh_kid", 1, 2, 0.2, q), 300, 2200), s + 5, (0.12, 0.22))
    if kind in ("cafe", "shop"): tone = tone * 0.6 + _rmsn(walla(n, "", 14 if kind == "cafe" else 5, s + 2, 2300)) * (1 if kind == "cafe" else 0.5); _every(ev, (0.7, 2.2), lambda q: _glass(R(q).uniform(1500, 4200), 0.45, 15), s + 3, (0.05, 0.18))
    if kind == "hallway":
        tone = tone * 0.6 + _rmsn(reverb(walla(n, "kid", 8, s + 2, 1900), "hall", 2.4)[:n]) * 0.9; _every(ev, (1.6, 4), lambda q: _hall(_step(q)), s + 3, (0.15, 0.3), 0)
        _every(ev, (4, 8), lambda q: _hall(modal(0.4, [(310, 14, 1), (740, 18, 0.7), (1450, 25, 0.5)])), s + 4, (0.12, 0.25), 0)
    if kind == "gym":
        sq = T(0.08); tone = tone * 0.5 + _rmsn(reverb(walla(n, "kid", 12, s, 2400), "hall", 2)[:n]); _every(ev, (0.8, 2.2), lambda q: _hall(modal(0.25, [(95, 18, 1), (210, 25, 0.6)])), s + 3, (0.2, 0.4), 0)
        _every(ev, (2, 5), lambda q: _hall(sweep(2300 + 500 * sq / 0.08) * np.hanning(len(sq))), s + 4, (0.05, 0.1), 0)
    if kind == "crowd": tone = _rmsn(reverb(walla(n, "", 26, s, 2900), "class")[:n]); _every(ev, (1.8, 4), lambda q: band(people("yeah_", 0.8, 2, 0.2, q, 1.4), 300, 2800), s + 3, (0.2, 0.4))
    if kind == "attic": tone = _air(n, 60, 260, s, 2.5, 0.4) + _air(n, 500, 1100, s + 6, 1.8, 0) * 0.3; _every(ev, (1.8, 4), lambda q: _hall(_creak(R(q).uniform(0.25, 0.7), R(q).uniform(45, 80), q)), s + 3, (0.1, 0.25), 0)
    return tone


def _mood_bed(kind, n, s, ev):
    t = np.arange(n) / RATE; notes = (55, 58.3, 82.4, 110.6) if kind == "tense" else tuple(hz(m) for m in (60, 67, 72, 76, 83)); p = 2.5 if kind == "tense" else 1.8
    x = np.stack([sum(np.sin(TAU * f * t + c * i) * slow(n, p, s + i * 3 + c, 0.1) for i, f in enumerate(notes)) for c in (0, 1)], 1)
    if kind == "magic": _every(ev, (0.25, 0.8), lambda q: _glass(hz(84 + [0, 2, 4, 7, 9, 12, 16][q % 7]), 0.9, 6), s + 1, (0.04, 0.14)); return _rmsn(x)
    return _rmsn(x) + _air(n, 300, 900, s + 9, 2, 0) * 0.3


def bed(kind, n, seed=1):
    """living stereo background for a place: a soft base layer + small random events (birds, cars, chairs, clock...)"""
    if kind in (None, "none"): return np.zeros((n, 2))
    u = user_file("bg", kind)
    if u is not None:
        xf = min(RATE, len(u) // 4); x = u; k = np.linspace(0, 1, xf)[:, None]
        while len(x) < n: x = np.concatenate([x[:-xf], x[-xf:] * (1 - k) + u[:xf] * k, u[xf:]])
        return _rmsn(x[:n]) * 0.02 * BED_LEVEL.get(kind, 1)
    if kind not in BEDS: raise ValueError("unknown ambience: %s (see SOUNDS.md)" % kind)
    ev = np.zeros((n, 2)); s = seed * 100 + BEDS.index(kind) * 7
    f = _mood_bed if kind in ("tense", "magic") else _outdoor_bed if SPACE_OF[kind] == "out" else _indoor_bed
    return (_rmsn(f(kind, n, s, ev)) * 0.02 + ev * 0.16) * BED_LEVEL.get(kind, 1)
