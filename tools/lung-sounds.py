#!/usr/bin/env python3
"""Cuts one-breath clips from two CC BY 4.0 sets of real lung recordings into assets/sounds/. Needs ffmpeg.
   python3 tools/lung-sounds.py <HF_Lung_V1 test folder> <"Audio Files" folder of jwyy9np4gv>
Each clip starts as the breath in starts. They're trimmed, filtered, faded and evened out in volume; nothing is added."""
import glob, os, re, subprocess, sys
HF, KAUH = sys.argv[1:3]
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds'); os.makedirs(OUT, exist_ok=True)
hf = lambda n: os.path.join(HF, n + '.wav')
kauh = lambda n: next(f for f in glob.glob(KAUH + '/**/*.wav', recursive=True) if os.path.basename(f).startswith(n + '_'))
S = lambda t: sum(float(x) * k for x, k in zip(t.split(':'), (3600, 60, 1)))
def breaths(n):
    """Start and end of each whole breath, from the labels that come with the set."""
    ev = [(a[0], S(a[1]), S(a[2])) for a in map(str.split, open(os.path.join(HF, n + '_label.txt'))) if len(a) > 2]
    i = sorted(e[1] for e in ev if e[0] == 'I'); return [(a - .06, b - .1) for a, b in zip(i, i[1:]) if a > .06]
CLIPS = {'normal': (hf, 'steth_20190815_10_00_37', [0, 1, 2]), 'crackles': (hf, 'steth_20190811_10_33_17', [0, 1, 2]), 'rhonchi': (hf, 'trunc_2019-08-21-10-35-06-L4_13', [0, 1, 2]), 'stridor': (hf, 'trunc_2019-08-21-10-05-00-L2_7', [0, 1]), 'wheeze': (kauh, 'DP64', [(1.75, 4.0), (3.95, 6.3), (6.9, 9.2)])}
for kind, (find, name, want) in CLIPS.items():
    b = want if kind == 'wheeze' else [x for i, x in enumerate(breaths(name)) if i in want]
    for n, (a, z) in enumerate(b, 1):
        cut = ['-ss', f'{a:.3f}', '-t', f'{min(z - a, 4):.3f}', '-i', find(name)]; base = f'highpass=f=70,highpass=f=70,afade=t=in:d=0.04,areverse,afade=t=in:d=0.15,areverse'
        r = subprocess.run(['ffmpeg', '-nostdin', *cut, '-af', base + ',volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
        gain = -2 - float(re.search(r'max_volume: (-?[\d.]+)', r)[1])
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', *cut, '-af', f'{base},volume={gain:.1f}dB', '-ar', '16000', '-ac', '1', '-b:a', '40k', '-map_metadata', '-1', os.path.join(OUT, f'{kind}{n}.mp3')], check=True)
        print(kind, n, f'{a:.2f}-{z:.2f}', f'{gain:+.0f} dB', r.count('Input') and re.search(r'mean_volume: (-?[\d.]+)', r)[1])
