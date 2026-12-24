"""Builds assets/sounds/voice/*.wav: short neural-voice clips that engine/sounds.py layers into crowds, classroom chatter,
laughs, gasps and cheers. Run once (needs internet); re-run to refresh. python tools/make_voices.py"""
import asyncio, os, subprocess, tempfile
import edge_tts, imageio_ffmpeg
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "sounds", "voice"); os.makedirs(OUT, exist_ok=True)
ADULT = ["en-US-GuyNeural", "en-US-JennyNeural", "en-US-AriaNeural", "en-US-EricNeural", "en-US-MichelleNeural", "en-US-RogerNeural", "en-GB-RyanNeural", "en-GB-SoniaNeural"]
KID = [("en-US-AnaNeural", "+0Hz"), ("en-US-AnaNeural", "+25Hz"), ("en-US-AnaNeural", "-20Hz"), ("en-GB-MaisieNeural", "+0Hz"), ("en-GB-MaisieNeural", "+25Hz"), ("en-US-JennyNeural", "+60Hz"), ("en-US-AriaNeural", "+55Hz"), ("en-US-AndrewNeural", "+70Hz")]
CHAT = ["So yesterday we went over there, and you know what happened, right? No way, really? Yeah, I told you about it already, it was so good.",
        "Did you see that one? I was going to ask you the same thing. Maybe later, after lunch, if everybody wants to come along with us.",
        "Okay but listen, the other one is much better. I don't know, I kind of like it. My brother has two of those at home, he never uses them.",
        "Where did you put it? Over there, next to the window. Oh, right. Thanks a lot. We should do this again next week, all of us together."]
jobs = []
for i, v in enumerate(ADULT): jobs.append((f"chat_adult_{i}", CHAT[i % 4], v, "+5%", "+0Hz"))
for i, (v, p) in enumerate(KID):
    jobs += [(f"chat_kid_{i}", CHAT[(i + 1) % 4], v, "+12%", p), (f"laugh_kid_{i}", ["Ha ha ha ha ha!", "Hahahaha! Haha!", "Heh heh, ha ha ha!"][i % 3], v, "+35%", p),
             (f"whoa_kid_{i}", ["Whoa!", "Huh?!", "Oh!"][i % 3], v, "+10%", p), (f"yeah_kid_{i}", ["Yeah!", "Woo!", "Yay!"][i % 3], v, "+0%", p), (f"aww_kid_{i}", "Awww.", v, "-15%", p)]
for i, v in enumerate(ADULT[:6]):
    jobs += [(f"laugh_adult_{i}", "Ha ha ha ha!", v, "+30%", "+10Hz"), (f"yeah_adult_{i}", ["Yeah!", "Woo!"][i % 2], v, "+0%", "+20Hz"), (f"aww_adult_{i}", "Awww.", v, "-15%", "+10Hz")]


async def one(job, sem):
    name, text, voice, rate, pitch = job; dst = os.path.join(OUT, name + ".wav")
    if os.path.exists(dst): return
    async with sem:
        for k in range(4):
            try:
                mp3 = os.path.join(tempfile.gettempdir(), "tl_" + name + ".mp3"); await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(mp3); break
            except Exception as e:
                if k == 3: print("skipped", name, e); return
                await asyncio.sleep(1.5)
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-i", mp3, "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,dynaudnorm=f=120", "-ac", "1", "-ar", "24000", dst], check=True); os.remove(mp3)


async def main():
    sem = asyncio.Semaphore(6); await asyncio.gather(*(one(j, sem) for j in jobs)); print(len(os.listdir(OUT)), "clips of", len(jobs), "in", os.path.normpath(OUT))
asyncio.run(main())
