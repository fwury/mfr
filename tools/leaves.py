"""Cuts single leaves and sprigs out of ambientCG's scanned leaf sheets (CC0) for tools/plants.mjs: each one upright, stem at the bottom, as .cache/leaves/cut/<kind><n>_c.png (colour and alpha) and _n.png (normals).
Run: python3 tools/leaves.py"""
import io, os, sys, urllib.request, zipfile
import numpy as np
from PIL import Image
HERE = os.path.join(os.path.dirname(__file__), '..', '.cache', 'leaves')
# kind: (sheet, quarter turns anticlockwise that put the stem at the bottom)
SHEETS = {'maple': ('LeafSet010', 0), 'oak': ('LeafSet016', 0), 'elm': ('LeafSet014', 0), 'dark': ('LeafSet001', 0), 'bough': ('LeafSet019', 3), 'yellow': ('LeafSet021', 0), 'autumn': ('LeafSet027', 0), 'red': ('LeafSet028', 1), 'brown': ('LeafSet030', 3), 'shrub': ('LeafSet002', 0), 'broad': ('LeafSet024', 0), 'blade': ('LeafSet020', 0)}
def sheet(n):
    d = os.path.join(HERE, n)
    if not os.path.exists(f'{d}/{n}_2K-JPG_Color.jpg'):
        q = urllib.request.Request(f'https://ambientcg.com/get?file={n}_2K-JPG.zip', headers={'User-Agent': 'texture-tool'}); z = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(q, timeout=120).read())); os.makedirs(d, exist_ok=True)
        for k in ('Color', 'NormalGL', 'Opacity'): open(f'{d}/{n}_2K-JPG_{k}.jpg', 'wb').write(z.read(f'{n}_2K-JPG_{k}.jpg'))
    return [np.asarray(Image.open(f'{d}/{n}_2K-JPG_{k}.jpg').convert(m)) for k, m in (('Color', 'RGB'), ('NormalGL', 'RGB'), ('Opacity', 'L'))]
def parts(a):
    """Boxes round everything that hangs together, found at an eighth of the size."""
    H, W = a.shape; s = 8; m = a[:H // s * s, :W // s * s].reshape(H // s, s, W // s, s).max((1, 3)) > 60; seen = np.zeros_like(m); out = []
    for y, x in zip(*np.nonzero(m)):
        if seen[y, x]: continue
        todo, box, n = [(y, x)], [y, x, y, x], 0; seen[y, x] = True
        while todo:
            j, i = todo.pop(); n += 1; box = [min(box[0], j), min(box[1], i), max(box[2], j), max(box[3], i)]
            for v, u in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1), (j + 1, i + 1), (j - 1, i - 1), (j + 1, i - 1), (j - 1, i + 1)):
                if 0 <= v < m.shape[0] and 0 <= u < m.shape[1] and m[v, u] and not seen[v, u]: seen[v, u] = True; todo.append((v, u))
        if n > 120: out.append([v * s for v in (box[0], box[1], box[2] + 1, box[3] + 1)])
    return out
os.makedirs(f'{HERE}/cut', exist_ok=True); names = {}
for kind, (n, turn) in SHEETS.items():
    c, nm, o = sheet(n); names[kind] = 0
    for i, (y0, x0, y1, x1) in enumerate(parts(o)):
        C, N, A = (np.rot90(v[y0:y1, x0:x1], turn) for v in (c, nm, o)); N = N.astype(np.float32); x, y = N[..., 0].copy() - 127.5, N[..., 1].copy() - 127.5
        for _ in range(turn): x, y = -y, x
        N = np.stack([x + 127.5, y + 127.5, N[..., 2]], -1).clip(0, 255).astype(np.uint8)
        Image.fromarray(np.dstack([C, A])).save(f'{HERE}/cut/{kind}{i}_c.png'); Image.fromarray(N).save(f'{HERE}/cut/{kind}{i}_n.png'); names[kind] += 1
open(f'{HERE}/cut/list.json', 'w').write(__import__('json').dumps(names)); print(names)
