"""HUSS! HUSS! HUSS!: speaker "huss" in story.json. Plays the user's chosen recording assets/sounds/fx/huss.wav (two fast
triples) on every HUSS line; huss.json next to it lists when each shout starts. Without the file: our synthetic voice huss_1..3.wav.
To use another recording: replace huss.wav and put its six shout times (seconds) in huss.json "on"."""
import json, os, re, wave
import numpy as np
SR, OFF, GROUP, PRE = 44100, (0.0, 0.205, 0.39), 0.947, 0.012
LIB = os.path.join(os.path.expanduser("~"), ".claude", "skills", "townlife-video", "assets", "sounds")


def _rd(p):
    w = wave.open(p); x = np.frombuffer(w.readframes(w.getnframes()), "<i2") / 32768.0; w.close(); return x


def write(line, base):
    toks = re.findall(r"[A-Za-z']+[!?.]*", line); n = len(toks); rec, inf = (os.path.join(LIB, "fx", "huss." + e) for e in ("wav", "json"))
    if os.path.exists(rec) and os.path.exists(inf):
        on = json.load(open(inf))["on"]; x = _rd(rec); per = 2 * (on[3] - on[0]); T = [(k // 6) * per + on[k % 6] for k in range(n)]   # longer lines repeat it
        y = np.zeros(int((T[-1] + 0.26) * SR))
        for q in range(0, n, 6): a = int(q // 6 * per * SR); s = x[:int(per * SR)] if n > q + 6 else x; m = min(len(s), len(y) - a); y[a:a + m] += s[:m]
        k = int(0.05 * SR); y[-k:] *= np.linspace(1, 0, k)
    else:
        T = [(k // 3) * GROUP + OFF[k % 3] for k in range(n)]; y = np.zeros(int((T[-1] + 0.24) * SR)); b = [_rd(os.path.join(LIB, "huss_%d.wav" % (k + 1))) for k in range(3)]
        for i, t in enumerate(T): s = b[i % 3]; a = max(0, int((t - PRE) * SR)); m = min(len(s), len(y) - a); y[a:a + m] += s[:m]
    with wave.open(base + ".wav", "wb") as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
    json.dump([{"t": round(t, 3), "d": 0.16, "w": k} for t, k in zip(T, toks)], open(base + ".words.json", "w"), indent=0)
