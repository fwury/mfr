"""Downloads five CC0 textures and turns them into the ground and walls of the two downtown Toronto places (assets/toronto/).
Only needed to rebuild those files; the game itself never runs this. The game reads them from one pack: run tools/pack-old.py afterwards.   python3 tools/fetch-toronto-downtown.py [cache-dir]"""
import json, os, sys, tempfile, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'toronto'); os.makedirs(OUT, exist_ok=True)
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'ground-cache'); os.makedirs(CACHE, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (asset fetch script)'}; R = np.random.default_rng(7)
def get(url, name):
    p = os.path.join(CACHE, name)
    if not os.path.exists(p):
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r, open(p, 'wb') as f: f.write(r.read())
    return p
def pair(pid, px):
    files = json.loads(open(get(f'https://api.polyhaven.com/files/{pid}', pid + '.files.json')).read())
    return [np.asarray(Image.open(get(files[k]['1k']['jpg']['url'], f'{pid}_{n}.jpg')).convert('RGB').resize((px, px), Image.LANCZOS)).astype(float) for k, n in (('Diffuse', 'color'), ('nor_gl', 'normal'))]
def level(a, mean, keep=1):  # average colour to aim for, and how much of the contrast to keep
    m = a.reshape(-1, 3).mean(0); return np.asarray(mean) + (a - m) * keep
def save(name, col, nor, q=(80, 84)):
    for part, a, k in (('color', col, q[0]), ('normal', nor, q[1])):
        p = os.path.join(OUT, f'{name}_{part}.jpg'); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(p, quality=k, optimize=True, progressive=True); print(f'{name}_{part}.jpg', os.path.getsize(p) // 1024, 'KB')
def blur(a, r): # wraps round, so the texture still tiles
    n = a.shape[0]; t = np.tile(a, (3, 3)); im = Image.fromarray(np.clip(t * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)); return np.asarray(im)[n:2 * n, n:2 * n] / 255.0
def bump(nor, h, k): # add a height map to a normal map
    dx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; v = nor / 127.5 - 1; v[..., 0] += dx; v[..., 1] += dy; v /= np.linalg.norm(v, axis=2, keepdims=True); return (v + 1) * 127.5
def noise(n, cells): # soft blotches that tile
    g = R.random((cells, cells)); return np.asarray(Image.fromarray((np.tile(g, (3, 3)) * 255).astype(np.uint8)).resize((3 * n, 3 * n), Image.BICUBIC))[n:2 * n, n:2 * n] / 255.0
def cracks(n, count, steps, w=2):
    im = Image.new('L', (3 * n, 3 * n)); d = ImageDraw.Draw(im)
    for _ in range(count):
        x, y = R.random(2) * n; a = R.random() * 6.28; pts = []
        for _ in range(int(steps * (0.5 + R.random()))): a += R.normal() * 0.35; x += np.cos(a) * 14; y += np.sin(a) * 14; pts.append((x, y))
        for i in range(3):
            for j in range(3): d.line([(p[0] + i * n, p[1] + j * n) for p in pts], fill=255, width=w)
    return np.asarray(im)[n:2 * n, n:2 * n] / 255.0

N = 1024
c, m = pair('red_brick', 768); save('brick', level(c, (139, 82, 66), 0.9), m, (76, 80))
c, m = pair('sandstone_blocks_05', 640); save('stone', level(c, (176, 150, 122), 0.95), m, (76, 78))
c, m = pair('concrete_layers_02', 640); save('formed', level(c, (176, 173, 165), 0.55), m, (78, 80))

# The square: rows of granite-grey concrete slabs, 1.2 by 0.6 m, staggered. 4.8 m across.
c, m = pair('granular_concrete', N); c = level(c, (166, 164, 160), 0.8); tone, joint = np.zeros((N, N)), np.zeros((N, N))
for r in range(8):
    y0, y1 = r * 128, r * 128 + 128
    for k in range(-1, 5):
        x0 = k * 256 + (r % 2) * 128; t = R.normal() * 4.5
        for x in range(x0, x0 + 256): tone[y0:y1, x % N] = t
        for d in (-1, 0, 1): joint[y0:y1, (x0 + d) % N] = 1
    for d in (-1, 0, 1): joint[(y0 + d) % N, :] = 1
soft = blur(joint, 1.6); stain = noise(N, 6) * 0.6 + noise(N, 17) * 0.4
save('slabs', c + tone[..., None] + ((stain - 0.5) * 16)[..., None] - (soft * 70)[..., None] - (blur(joint, 7) * 26)[..., None], bump(m, -blur(joint, 1.8), 3), (74, 72))

# A Toronto sidewalk: poured in bays 1.6 m square with smooth trowelled edges, old gum and hairline cracks. 4.8 m across.
c, m = pair('granular_concrete', N); c = level(np.roll(c, 311, (0, 1)), (178, 175, 167), 0.9); joint, edge, tone = np.zeros((N, N)), np.zeros((N, N)), np.zeros((N, N)); B = [0, 341, 683]
for i, b in enumerate(B):
    for d in (-1, 0, 1): joint[(b + d) % N, :] = joint[:, (b + d) % N] = 1
    for d in range(-15, 16): edge[(b + d) % N, :] = edge[:, (b + d) % N] = 1
    for j, a in enumerate(B): tone[b:(B + [N])[i + 1], a:(B + [N])[j + 1]] = R.normal() * 6
gum = Image.new('L', (N, N)); d = ImageDraw.Draw(gum)
for _ in range(46): x, y, r = *(R.random(2) * (N - 24) + 12), 2 + R.random() * 4; d.ellipse([x - r, y - r * 0.8, x + r, y + r], fill=int(120 + R.random() * 130))
gum, cr = np.asarray(gum) / 255.0, blur(cracks(N, 3, 22), 0.7); stain = noise(N, 5) * 0.6 + noise(N, 14) * 0.4; m = m * (1 - edge[..., None] * 0.7) + np.array([127.5, 127.5, 255]) * edge[..., None] * 0.7
save('walk', c + tone[..., None] + (blur(edge, 1.5) * 5)[..., None] + ((stain - 0.5) * 34)[..., None] - (blur(joint, 1.5) * 85)[..., None] - (blur(gum, 0.8) * 60)[..., None] - (cr * 60)[..., None], bump(m, -blur(joint, 2) - cr * 0.4, 3), (74, 72))

# Worn asphalt: sealed cracks and a few old cuts. 6 m across.
c, m = pair('asphalt_04', N); c = level(c, (101, 101, 102), 1.15); seal, hair = blur(cracks(N, 4, 34, 7), 1.2), blur(cracks(N, 9, 26, 2), 0.7); stain = noise(N, 4) * 0.5 + noise(N, 11) * 0.5
save('road', c + ((stain - 0.5) * 18)[..., None] - (seal * 48)[..., None] - (hair * 42)[..., None] + (R.normal(size=(N, N)) * 5)[..., None], bump(m * (1 - seal[..., None] * 0.6) + np.array([127.5, 127.5, 255]) * seal[..., None] * 0.6, seal * 0.3 - hair * 0.5, 2), (72, 70))
