"""story.json lines -> audio/scene_XX.wav (+ scene_XX.words.json with exact word timings) via edge-tts neural voice."""
import asyncio, json, os, subprocess, wave
import numpy as np
import edge_tts, imageio_ffmpeg
import huss

HERE = os.path.dirname(os.path.abspath(__file__))
ST = json.load(open(os.path.join(HERE, "story.json"), encoding="utf-8"))
# Narrator: the user's chosen voice (Brian, higher and faster) unless story.json overrides it.
VOICE = ST.get("voice", "en-US-BrianNeural")
RATE = ST.get("rate", "+20%")
PITCH = ST.get("pitch", "+35Hz")
# Optional story.json "speakers": one entry per line, e.g. ["ME", "ME", "grandma", "ME", "bully"].
# A cast role (cast.json roles) or a key of cast.json voices speaks that line in its own voice.
# An entry can also be an explicit ["en-US-AnaNeural", "+10%", "+20Hz"].
CAST = json.load(open(os.path.join(HERE, "cast.json"), encoding="utf-8")) if os.path.exists(os.path.join(HERE, "cast.json")) else {"roles": {}, "voices": {}}
SPEAKERS = ST.get("speakers", [])


def voice_for(i):
    sp = SPEAKERS[i] if i < len(SPEAKERS) else None
    if not sp or sp in ("ME", "narrator"): return VOICE, RATE, PITCH
    if isinstance(sp, list): return tuple(sp)
    if sp in CAST["roles"]: return tuple(CAST["roles"][sp]["voice"])
    if sp in CAST["voices"]: return tuple(CAST["voices"][sp])
    raise SystemExit("unknown speaker %r on line %d" % (sp, i + 1))
FF = imageio_ffmpeg.get_ffmpeg_exe()


async def one(i, line, out):
    base = os.path.join(out, "scene_%02d" % (i + 1))
    audio, words = bytearray(), []
    v, rt, pt = voice_for(i)
    com = edge_tts.Communicate(line, v, rate=rt, pitch=pt, boundary="WordBoundary")
    async for ch in com.stream():
        if ch["type"] == "audio": audio += ch["data"]
        elif ch["type"] == "WordBoundary": words.append({"t": ch["offset"] / 1e7, "d": ch["duration"] / 1e7, "w": ch["text"]})
    open(base + ".mp3", "wb").write(audio)
    subprocess.run([FF, "-y", "-loglevel", "error", "-i", base + ".mp3", "-ac", "1", "-ar", "22050", base + "_raw.wav"], check=True)
    w = wave.open(base + "_raw.wav"); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2"); w.close()
    loud = np.nonzero(np.abs(x) > 32768 * 0.006)[0]
    a, b = (loud[0], loud[-1] + int(0.05 * sr)) if len(loud) else (0, len(x))
    a = max(0, a - int(0.02 * sr)); x = x[a:b]
    with wave.open(base + ".wav", "wb") as o:
        o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr); o.writeframes(x.tobytes())
    os.remove(base + "_raw.wav")
    lead = a / sr
    for wd in words: wd["t"] = round(max(0.0, wd["t"] - lead), 3); wd["d"] = round(wd["d"], 3)
    json.dump(words, open(base + ".words.json", "w"), indent=0)


# ---------- crowd chant: speaker "chant" -> a crowd shouting each word on the beat with stomps + claps ----------
# story.json: a line like "MAX! MAX! MAX!" with speakers[i] = "chant". Optional "chantBeat" (seconds between shouts, default 0.6).
CHANT_VOICES = [("en-US-GuyNeural", "+0Hz"), ("en-US-AndrewNeural", "+20Hz"), ("en-US-EricNeural", "-10Hz"), ("en-US-ChristopherNeural", "+5Hz"),
                ("en-US-RogerNeural", "+30Hz"), ("en-US-BrianNeural", "+50Hz"), ("en-US-JennyNeural", "+10Hz"), ("en-US-AriaNeural", "+20Hz"),
                ("en-US-AnaNeural", "+0Hz"), ("en-US-SteffanNeural", "-5Hz")]
SR = 22050


async def tts_np(text, v, rate, pitch, tmp):
    audio = bytearray()
    async for ch in edge_tts.Communicate(text, v, rate=rate, pitch=pitch).stream():
        if ch["type"] == "audio": audio += ch["data"]
    open(tmp + ".mp3", "wb").write(audio)
    subprocess.run([FF, "-y", "-loglevel", "error", "-i", tmp + ".mp3", "-ac", "1", "-ar", str(SR), "-f", "s16le", tmp + ".raw"], check=True)
    x = np.fromfile(tmp + ".raw", dtype="<i2").astype(np.float64) / 32768; os.remove(tmp + ".mp3"); os.remove(tmp + ".raw")
    loud = np.nonzero(np.abs(x) > 0.02)[0]
    return x[max(0, loud[0] - 60):loud[-1] + 200] if len(loud) else x


async def chant(i, line, out):
    import re
    base = os.path.join(out, "scene_%02d" % (i + 1)); beat = ST.get("chantBeat", 0.6)
    toks = [t for t in re.findall(r"[A-Za-z0-9']+[!?.]*", line)]
    r = np.random.default_rng(i + 5)
    cache = {}
    for w in set(t.strip("!?.").upper() for t in toks):
        cache[w] = [await tts_np(w.capitalize() + "!", v, "+25%", ph, base + "_c%d" % k) for k, (v, ph) in enumerate(CHANT_VOICES)]
    n = int((beat * len(toks) + 0.9) * SR); y = np.zeros(n)
    tt = np.arange(int(0.25 * SR)) / SR
    stomp = np.sin(2 * np.pi * np.cumsum(55 + 90 * np.exp(-tt * 25)) / SR) * np.exp(-tt * 14)
    clapn = np.random.default_rng(3).uniform(-1, 1, int(0.12 * SR)) * np.exp(-np.arange(int(0.12 * SR)) / SR * 38)
    words = []
    for j, t in enumerate(toks):
        w = t.strip("!?.").upper(); t0 = j * beat
        for x in cache[w]:
            a = int((t0 + r.uniform(0, 0.04)) * SR); seg = x[:n - a] * r.uniform(0.55, 0.85); y[a:a + len(seg)] += seg
        for k, g in ((0, 0.9), (int(0.008 * SR), 0.6)):          # stomp (+ a flam) then a clap on the off-beat
            a = int(t0 * SR) + k; seg = stomp[:n - a] * g; y[a:a + len(seg)] += seg
        a = int((t0 + beat * 0.5) * SR); seg = clapn[:n - a] * 0.55; y[a:a + len(seg)] += seg
        words.append({"t": round(t0, 3), "d": round(beat * 0.85, 3), "w": t})
    for d, g in ((0.043, 0.35), (0.071, 0.25), (0.113, 0.18), (0.167, 0.12)):   # small hall
        k = int(d * SR); y[k:] += y[:-k] * g
    y = y / (np.abs(y).max() + 1e-9) * 0.95
    with wave.open(base + ".wav", "wb") as o:
        o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((y * 32767).astype("<i2").tobytes())
    json.dump(words, open(base + ".words.json", "w"), indent=0)


async def main():
    out = os.path.join(HERE, "audio"); os.makedirs(out, exist_ok=True)
    for i, line in enumerate(ST["lines"]):
        if i < len(SPEAKERS) and SPEAKERS[i] == "huss": huss.write(line, os.path.join(out, "scene_%02d" % (i + 1)))   # HUSS! HUSS! HUSS!
        elif i < len(SPEAKERS) and SPEAKERS[i] == "chant": await chant(i, line, out)
        else: await one(i, line, out)
    print("voice: %d lines, narrator %s %s %s, speakers: %s" % (len(ST["lines"]), VOICE, RATE, PITCH, sorted(set(str(x) for x in SPEAKERS)) or "-"))

asyncio.run(main())
