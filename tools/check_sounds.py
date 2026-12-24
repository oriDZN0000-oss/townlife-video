"""Measures every effect and background: python tools/check_sounds.py   (--demo out.wav also writes them one after another)"""
import os, sys, time, wave
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "engine"))
import numpy as np, sounds as Z
bad = 0; demo = []; db = lambda v: 20 * np.log10(v + 1e-9)
for k in Z.FX_KINDS + ["BED " + b for b in Z.BEDS if b != "none"]:
    t = time.time()
    try:
        b = k.startswith("BED "); x = Z.bed(k[4:], 15 * Z.RATE, 1) if b else Z.fx(k, "room")
        S = np.abs(np.fft.rfft(x.mean(1))) ** 2; F = np.fft.rfftfreq(len(x), 1 / Z.RATE); ok = np.isfinite(x).all() and x.ndim == 2 and np.abs(x).max() > 1e-3
        bad += not ok; demo += [x[:4 * Z.RATE] * (3 if b else 1), np.zeros((Z.RATE // 3, 2))]
        print(f"{k:15s} {len(x) / Z.RATE:5.2f}s  loud {db(Z.loud(x)):6.1f}  rms {db(np.sqrt((x ** 2).mean())):6.1f}  peak {db(np.abs(x).max()):6.1f} dB  center {(S * F).sum() / S.sum():6.0f} Hz  L/R {np.corrcoef(x.T)[0, 1]:5.2f}  {time.time() - t:.1f}s {'' if ok else 'BAD'}")
    except Exception as e: bad += 1; print(k, "ERROR", repr(e))
print("problems:", bad)
if "--demo" in sys.argv:
    w = wave.open(sys.argv[sys.argv.index("--demo") + 1], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(Z.RATE); w.writeframes((np.clip(np.concatenate(demo), -1, 1) * 32767).astype("<i2").tobytes()); w.close()
