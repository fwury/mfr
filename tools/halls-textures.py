"""Makes the stone textures for the station and the subway (assets/toronto/) from CC0 scans on ambientcg.com.
   python3 tools/halls-textures.py <empty download folder>      (then tools/pack-old.py: the game reads one pack)
Blocks and slabs are laid out here, each cut from a different part of the scan, so that the pattern doesn't show."""
import io, sys, zipfile, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image
OUT, DL = Path(__file__).parent.parent / 'assets/toronto', Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(4)
def scan(name):
    f = DL / f'{name}.zip'
    if not f.exists(): f.write_bytes(urllib.request.urlopen(urllib.request.Request(f'https://ambientcg.com/get?file={name}_1K-JPG.zip', headers={'User-Agent': 'Mozilla/5.0'})).read())
    return np.asarray(Image.open(io.BytesIO(zipfile.ZipFile(f).read(f'{name}_1K-JPG_Color.jpg'))).convert('RGB'), float) / 255
def save(name, a, q=82, size=1024): Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).resize((size, size), Image.LANCZOS).save(OUT / f'{name}.jpg', quality=q, optimize=True, progressive=True)
def normal(h, k):  # a height map that wraps round to a normal map (OpenGL, green up)
    x, y = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; z = np.ones_like(h); n = np.sqrt(x * x + y * y + 1); return np.stack([-x / n, y / n, z / n], 2) * 0.5 + 0.5
def tone(a, mean, sat=1.0, con=1.0):  # new average colour, saturation and contrast
    g = a.mean(2, keepdims=True); a = g + (a - g) * sat; m = a.mean((0, 1)); return (a - m) * con + np.array(mean)
N = 1024
yy, xx = np.mgrid[0:N, 0:N]
def lay(src, ids, edge, spread, joint):  # each block from its own part of the scan, a little lighter or darker, with a joint at its edge
    out = np.zeros((N, N, 3)); S = src.shape[0]
    for i in np.unique(ids):
        m = ids == i; dy, dx = rng.integers(0, S, 2); s = src[(yy[m] * 1 + dy) % S, (xx[m] * 1 + dx) % S]
        if rng.random() < 0.5: s = src[(dy - yy[m]) % S, (dx - xx[m]) % S]
        out[m] = s * (1 + (rng.random() - 0.5) * spread) * (1 + (rng.random(3) - 0.5) * spread * 0.12)
    k = np.clip(edge / joint, 0, 1)[..., None]; return out * (0.62 + 0.38 * k)
# Dressed limestone: courses of 0.6 m, blocks of 1.2 m, 4.8 m across
c, b = N / 8, N / 4; row = (yy // c).astype(int); x = (xx + (row % 2) * b / 2) % N; col = (x // b).astype(int); e = np.minimum(np.minimum(x % b, b - x % b), np.minimum(yy % c, c - yy % c))
stone = tone(scan('Terrazzo019L'), (0.80, 0.735, 0.63), 0.75, 0.62); wall = lay(stone, row * 8 + col, e, 0.13, 2.2); save('ashlar_color', wall, 80); save('ashlar_normal', normal(np.clip(e / 5, 0, 1) * 1.0 + stone.mean(2) * 1.2, 1.1), 80, 512); save('limestone_color', stone, 80, 512)
# Pink-grey marble in a herringbone, slabs 0.9 by 0.45 m, 3.6 m across
W = N / 8; i, j = (xx // W).astype(int), (yy // W).astype(int); m = (i - j) % 4; flat = m < 2; bi, bj = np.where(flat, (i - m) % 8, i), np.where(flat, j, np.where(m == 3, j, (j - 1) % 8)); u, v = np.where(flat, (xx - bi * W) % N, xx % W), np.where(flat, yy % W, (yy - bj * W) % N); w, h = np.where(flat, 2 * W, W), np.where(flat, W, 2 * W); e = np.minimum(np.minimum(u, w - u), np.minimum(v, h - v))
save('marble_color', lay(tone(scan('Marble020'), (0.76, 0.70, 0.645), 0.6, 0.85), bi * 8 + bj + flat * 64, e, 0.12, 1.6), 80); save('marble_normal', normal(np.clip(e / 3, 0, 1), 0.5), 70, 512)
# Terrazzo, much greyer and quieter than the scan
t = tone(scan('Terrazzo012'), (0.72, 0.70, 0.665), 0.32, 0.5); save('terrazzo_color', t, 74, 768); save('terrazzo_normal', normal(t.mean(2), 0.15), 60, 256); save('limestone_normal', normal(stone.mean(2), 1.2), 70, 256)
