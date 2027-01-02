"""Turns a plainly spoken "Over here!" into a call down a street. The voices can't be told to shout, so the pitch, length and throat are changed here.
python3 shout.py in.wav out.wav [pitch in semitones] [how long "here" is held]      needs numpy, pyworld and soundfile
A shout is higher, held on the last word with the pitch up and only falling at the end, and has far more energy in the overtones than in the bottom."""
import sys, numpy as np, pyworld as pw, soundfile as sf
def shout(x, fs, up=7, hold=1.9, here=None):
    f0, t = pw.harvest(x, fs, f0_floor=70, f0_ceil=420, frame_period=5); sp = pw.cheaptrick(x, f0, t, fs); ap = pw.d4c(x, f0, t, fs)
    x = np.concatenate([x, np.zeros(480)]); e = np.array([np.sqrt(np.mean(x[int(a * fs):int(a * fs) + 240] ** 2) + 1e-9) for a in t]); on = np.where(e > e.max() * 0.08)[0]; a, b = on[0], on[-1]
    lo, hi = a + int((b - a) * 0.42), a + int((b - a) * 0.72); k = a + int((b - a) * here) if here else lo + int(np.argmin(np.convolve(e, np.ones(5) / 5, 'same')[lo:hi])); n = len(t) # the h of "here" is the quietest moment in the middle
    # time: "over" a little quicker, "here" held
    w = np.ones(n); w[a:k] = 0.92; core = slice(k + int((b - k) * 0.22), k + int((b - k) * 0.72)); w[k:b] = 1.0; w[core] = hold; pos = np.concatenate([[0], np.cumsum(w)]); m = int(pos[-1]); src = np.interp(np.arange(m), pos, np.arange(n + 1)); i = np.clip(src.astype(int), 0, n - 1)
    voiced = f0 > 0; mid = np.exp(np.mean(np.log(f0[voiced]))); base = mid * 2 ** (up / 12); ks, bs = np.searchsorted(src, [k, b])
    u = np.arange(m); c = np.interp(u, [np.searchsorted(src, a), ks - 1, ks + (bs - ks) * 0.18, ks + (bs - ks) * 0.62, bs], [-2.5, -0.5, 4.2, 3.4, -3.0]); wob = 0.12 * np.sin(u * 0.005 * 2 * np.pi * 5.2) * np.clip((u - ks) / 30, 0, 1)
    F = np.where(f0[i] > 0, base * 2 ** ((c + wob) / 12), 0.0); S = sp[i].copy(); A = ap[i].copy(); freq = np.arange(S.shape[1]) * fs / 2 / (S.shape[1] - 1)
    warp = np.interp(freq, [0, 900, 2500, fs / 2], [0, 900 / 1.16, 2500 / 1.06, fs / 2 * 0.985]); S = np.array([np.interp(warp, freq, s) for s in S]) # the jaw opens: the first resonance goes up
    tilt = np.interp(np.log2(np.maximum(freq, 60) / 1000), [-4, -1.5, -0.3, 1.2, 2.2, 3.6], [-15, -9, 0, 8, 5, -3]); S *= 10 ** (tilt / 10); A = np.clip(A * 0.9, 1e-4, 1)
    y = pw.synthesize(F.astype(np.float64), S.astype(np.float64).copy(order='C'), A.astype(np.float64).copy(order='C'), fs, 5); y /= np.abs(y).max(); y = np.tanh(y * 2.1) / np.tanh(2.1); return y * 0.9
if __name__ == '__main__':
    x, fs = sf.read(sys.argv[1]); x = x.astype(np.float64); y = shout(x, fs, float(sys.argv[3]) if len(sys.argv) > 3 else 7, float(sys.argv[4]) if len(sys.argv) > 4 else 1.9); sf.write(sys.argv[2], y, fs); print(len(x) / fs, '->', len(y) / fs)
