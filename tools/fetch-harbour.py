"""Downloads the CC0 textures for the harbour and building site, shrinks them into assets/toronto/, and draws the granite promenade.
Only needed to rebuild those files; the game itself never runs this. The game reads them from one pack: run tools/pack-old.py afterwards.   python3 tools/fetch-harbour.py [cache-dir]"""
import json, math, os, random, sys, tempfile, urllib.request
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'toronto'); os.makedirs(OUT, exist_ok=True)
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'harbour-cache'); os.makedirs(CACHE, exist_ok=True)
# our name: (Poly Haven id, colour pixels, normal pixels, how much contrast to keep, how much of the hue to keep, average colour to aim for)
SET = {'deck': ('weathered_brown_planks', 1024, 768, 0.9, 0.7, (150, 128, 106)), 'dirt': ('rock_ground_02', 1024, 768, 0.8, 0.6, (142, 126, 106)), 'mud': ('brown_mud_dry', 768, 768, 0.75, 0.55, (128, 107, 86)), 'form': ('concrete_wall_008', 768, 512, 0.95, 0.35, (172, 170, 164)), 'ply': ('plywood', 768, 0, 0.8, 0.9, (196, 164, 118)), 'corr': ('container_side', 512, 512, 0.7, 0, (205, 205, 205))}
UA = {'User-Agent': 'Mozilla/5.0 (asset fetch script)'}
def get(url, name):
    p = os.path.join(CACHE, name)
    if not os.path.exists(p):
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r, open(p, 'wb') as f: f.write(r.read())
    return p
def save(im, name, q):
    p = os.path.join(OUT, name + '.webp')
    while True:
        im.save(p, quality=q, method=6)
        if os.path.getsize(p) < 240000 or q < 45: break
        q -= 6
    print(name, im.size[0], os.path.getsize(p) // 1024, 'KB')
def even(im, keep, hue, mean):  # bring every photograph to a known brightness and tint
    px = im.size[0] * im.size[1]; g = im.convert('L'); im = Image.blend(Image.merge('RGB', [g] * 3), im, hue)
    now = [sum(i * n for i, n in enumerate(c.histogram())) / px for c in im.split()]
    return Image.merge('RGB', [c.point([max(0, min(255, round(mean[k] + (i - now[k]) * keep * max(1, mean[k] / now[k]) ** 0.5))) for i in range(256)]) for k, c in enumerate(im.split())])
rows = []
for name, (pid, px, npx, keep, hue, mean) in SET.items():
    info = json.loads(open(get(f'https://api.polyhaven.com/info/{pid}', pid + '.info.json')).read()); files = json.loads(open(get(f'https://api.polyhaven.com/files/{pid}', pid + '.files.json')).read())
    save(even(Image.open(get(files['Diffuse']['1k']['jpg']['url'], pid + '_d.jpg')).convert('RGB').resize((px, px), Image.LANCZOS), keep, hue, mean), name + '_color', 82)
    if npx: save(Image.open(get(files['nor_gl']['1k']['jpg']['url'], pid + '_n.jpg')).convert('RGB').resize((npx, npx), Image.LANCZOS), name + '_normal', 84)
    rows.append((name, info['name'], ', '.join(info['authors']), pid))
json.dump(rows, open(os.path.join(CACHE, 'rows.json'), 'w'))
# The promenade: small granite setts in greys, with maple leaves picked out in red and dark stone. 4 m across, drawn here.
R = random.Random(7); N, S = 40, 1024; cell = S / N; im = Image.new('RGB', (S, S), (92, 90, 88)); hi = Image.new('L', (S, S), 60); d = ImageDraw.Draw(im); h = ImageDraw.Draw(hi)
LEAF = [(0, 1), (.16, .66), (.36, .76), (.29, .36), (.52, .58), (.58, .46), (.88, .5), (.78, .28), (.94, .16), (.52, -.18), (.58, -.36), (.08, -.26), (.05, -.72)]; LEAF = LEAF + [(-x, y) for x, y in reversed(LEAF)]
def inside(px, py, poly):
    c = False; j = len(poly) - 1
    for i in range(len(poly)):
        (a, b), (e, f) = poly[i], poly[j]
        if (b > py) != (f > py) and px < (e - a) * (py - b) / (f - b) + a: c = not c
        j = i
    return c
def leaf(u, v, cx, cy, r, a):
    x, y = (u - cx + 20) % N - 20, (v - cy + 20) % N - 20; x, y = (x * math.cos(a) + y * math.sin(a)) / r, (-x * math.sin(a) + y * math.cos(a)) / r; return inside(x, -y, LEAF)
for j in range(N):
    for i in range(N):
        u, v = i + .5, j + .5; k = R.random(); base = (176, 173, 168) if k < .5 else (156, 154, 151) if k < .82 else (190, 184, 176)
        if leaf(u, v, 11, 12, 8, .3): base = (150, 92, 82) if k < .6 else (163, 106, 94)
        elif leaf(u, v, 30, 31, 8, -.5): base = (112, 111, 113) if k < .6 else (124, 122, 121)
        f = R.uniform(.93, 1.06); base = tuple(int(c * f) for c in base); g = 1.4; x0, y0 = i * cell + g, j * cell + g; x1, y1 = (i + 1) * cell - g, (j + 1) * cell - g; d.rounded_rectangle((x0, y0, x1, y1), 3, fill=base); h.rounded_rectangle((x0, y0, x1, y1), 4, fill=170 + R.randint(-14, 14))
p = im.load(); q = hi.load()
for _ in range(260000):
    x, y = R.randrange(S), R.randrange(S); k = R.choice((-26, -18, 14, 22)); p[x, y] = tuple(max(0, min(255, c + k)) for c in p[x, y])
save(im.filter(ImageFilter.GaussianBlur(.5)), 'granite_color', 80)
hi = hi.filter(ImageFilter.GaussianBlur(1.2)); q = hi.load(); n = Image.new('RGB', (S, S)); o = n.load()
for y in range(S):
    for x in range(S):
        a, b = (q[(x - 1) % S, y] - q[(x + 1) % S, y]) / 60, (q[x, (y + 1) % S] - q[x, (y - 1) % S]) / 60; l = math.sqrt(a * a + b * b + 1); o[x, y] = (int(127.5 + 127.5 * a / l), int(127.5 + 127.5 * b / l), int(127.5 + 127.5 / l))
save(n.resize((768, 768), Image.LANCZOS), 'granite_normal', 84)
