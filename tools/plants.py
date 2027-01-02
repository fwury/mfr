"""Packs what tools/plants.mjs rendered into assets/surfaces/plants.bin: two sheets of 4 x 4 pictures, colour with cover and the way things face, at 2K (High) and 1K.
Run: python3 tools/plants.py"""
import io, os, sys
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__)); from pack import pack
ROOT = os.path.join(os.path.dirname(__file__), '..'); SRC = os.path.join(ROOT, '.cache', 'leaves', 'out')
NAMES = ['maple', 'oak', 'elm', 'bud', 'mapleturn', 'maplegold', 'maplered', 'oakbrown', 'blossom', 'blossom2', 'willow', 'forsythia', 'spruce', 'shrub', 'turf', 'reeds', 'daffodil', 'tulip', 'fallen', 'petals']; COLS, ROWS = 4, 5
def spread(c, a):
    """Carries the colour on past the edge of each leaf, so that no dark or white line shows round it."""
    out = c * a[..., None]; w = a.copy()
    im, aw = out.copy(), w.copy()
    for r in (2, 6, 16, 48):
        b = np.stack([np.asarray(Image.fromarray(out[..., k].astype(np.float32), 'F').resize((out.shape[1] // r, out.shape[0] // r), Image.BOX).resize((out.shape[1], out.shape[0]), Image.BILINEAR)) for k in range(3)], -1); v = np.asarray(Image.fromarray(w.astype(np.float32), 'F').resize((w.shape[1] // r, w.shape[0] // r), Image.BOX).resize((w.shape[1], w.shape[0]), Image.BILINEAR))
        k = np.clip(1 - aw, 0, 1); im += b / np.maximum(v, 1e-3)[..., None] * k[..., None] * (v > 1e-3)[..., None]; aw += k * (v > 1e-3)
    return im / np.maximum(aw, 1e-3)[..., None]
def sheets(cell):
    C = np.zeros((ROWS * cell, COLS * cell, 4), np.float32); N = np.full((ROWS * cell, COLS * cell, 3), (.5, .5, 1), np.float32); mean = {}
    for i, n in enumerate(NAMES):
        if not n: continue
        q = [np.asarray(Image.open(f'{SRC}/{n}_{k}.png').convert('RGBA')).astype(np.float32) / 255 for k in 'cn']; a = np.asarray(Image.fromarray((q[0][..., 3] * 255).astype(np.uint8)).resize((cell, cell), Image.BOX)).astype(np.float32) / 255
        down = lambda v: np.stack([np.asarray(Image.fromarray(v[..., k], 'F').resize((cell, cell), Image.BOX)) for k in range(3)], -1)
        c = down(q[0][..., :3] * q[0][..., 3:]) / np.maximum(a, 1e-3)[..., None]; m = down(q[1][..., :3] * q[1][..., 3:]) / np.maximum(a, 1e-3)[..., None]; y, x = i // COLS * cell, i % COLS * cell
        C[y:y + cell, x:x + cell] = np.dstack([spread(c, a), a]); N[y:y + cell, x:x + cell] = spread(m, a); mean[n] = [round(float(v), 3) for v in (c * a[..., None]).sum((0, 1)) / a.sum()]
    f = lambda v: Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)); return f(C), f(N), mean
def webp(im, q, **k): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, **k); return b.getvalue()
c, n, mean = sheets(768); c1, n1 = (v.resize((v.width // 2, v.height // 2), Image.LANCZOS) for v in (c, n))
size = pack(os.path.join(ROOT, 'assets', 'surfaces', 'plants.bin'), {'big.color': ('image/webp', webp(c, 80, alpha_quality=80, exact=True)), 'big.normal': ('image/webp', webp(n, 78)), 'small.color': ('image/webp', webp(c1, 80, alpha_quality=80, exact=True)), 'small.normal': ('image/webp', webp(n1, 76))}, {'names': NAMES, 'cols': COLS, 'rows': ROWS, 'mean': mean}); print(size // 1024, 'KB', mean)
