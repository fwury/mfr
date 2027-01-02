"""Makes assets/surfaces/*.bin from CC0 scans by Poly Haven (polyhaven.com): colour, normal and AO/roughness/metal for each surface, at 1K for everyone and at 2K for High.
Run: python3 tools/surfaces.py [street hall nature bark earth open camp small rooms]. Downloads are kept in .cache/scans. Needs Pillow and numpy."""
import io, json, os, re, sys, urllib.error, urllib.request
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__)); from pack import pack, unpack
ROOT = os.path.join(os.path.dirname(__file__), '..'); CACHE = os.path.join(ROOT, '.cache', 'scans'); OUT = os.path.join(ROOT, 'assets', 'surfaces')

def get(url, name):
    f = os.path.join(CACHE, name)
    if not os.path.exists(f):
        os.makedirs(CACHE, exist_ok=True); q = urllib.request.Request(url, headers={'User-Agent': 'texture-tool'}); data = urllib.request.urlopen(q, timeout=120).read(); open(f + '.part', 'wb').write(data); os.rename(f + '.part', f)
    return f
KEYS = {'diff': ('Diffuse', 'diffuse', 'col', 'col_01', 'col1'), 'nor_gl': ('nor_gl', 'nor'), 'arm': ('arm',), 'ao': ('AO', 'ao'), 'rough': ('Rough', 'rough')}
def where(i, k):
    """Older scans name their files in other ways; the list of files says how."""
    L = json.load(open(get(f'https://api.polyhaven.com/files/{i}', f'{i}_files.json'))); q = next((v for v in KEYS[k] if v in L), None)
    if not q: raise urllib.error.HTTPError(i, 404, k, None, None)
    return L[q]['2k']['jpg']['url']
def scan(i, k, n=2048):
    im = Image.open(get(where(i, k), f'{i}_{k}.jpg') if not os.path.exists(os.path.join(CACHE, f'{i}_{k}.jpg')) else os.path.join(CACHE, f'{i}_{k}.jpg')).convert('RGB'); return np.asarray(im.resize((n, n), Image.LANCZOS) if im.size != (n, n) else im).astype(np.float32) / 255
lin = lambda a: np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4); srgb = lambda a: np.where(a <= 0.0031308, a * 12.92, 1.055 * np.clip(a, 0, None) ** (1 / 2.4) - 0.055)
luma = lambda a: a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
def wide(a, r):
    """Blurred by r pixels, wrapping at the edges. Worked out at an eighth of the size."""
    n = a.shape[0]; s = n // 8; q = a.reshape(s, 8, s, 8, -1).mean((1, 3)); f = np.fft.fftfreq(s); g = np.exp(-2 * (np.pi * r / 8) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2)); b = np.real(np.fft.ifft2(np.fft.fft2(q, axes=(0, 1)) * g[..., None], axes=(0, 1))).astype(np.float32)
    o = np.stack([np.asarray(Image.fromarray(np.pad(b[..., k], 1, mode='wrap'), 'F').resize((n + 16, n + 16), Image.BICUBIC))[8:-8, 8:-8] for k in range(b.shape[2])], -1); return o if a.ndim == 3 else o[..., 0]

# What is done to a scan besides packing it. Each takes and gives linear colour, normal, arm.
def flat(k, r=180):
    """Takes out part of the large light and dark patches, which are what shows a tile repeating."""
    def f(c, n, a): w = wide(c, r); return np.clip(c * (1 + k * (w.mean((0, 1)) / np.maximum(w, 1e-3) - 1)), 0, 1), n, a
    return f
def hue(to, k):
    """Moves the average colour part of the way to another one, given in sRGB."""
    def f(c, n, a): t = lin(np.array([int(to[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255); return np.clip(c * (1 + k * (t / c.mean((0, 1)) - 1)), 0, 1), n, a
    return f
def grey(c, n, a):
    """For painted things: only light and dark is kept, about a middle of 0.8, and the paint's colour comes from the place."""
    l = luma(c); return np.clip(np.repeat((l / l.mean() * 0.8)[..., None], 3, 2), 0, 1), n, a
def pale(c, n, a):
    """Takes out dark marks."""
    l = luma(c); return c * np.maximum(1, (l.mean() * .93) / np.maximum(l, 1e-3))[..., None], n, a
def joints(cells, w):
    """Tooled joints across poured concrete, cells by cells to the picture, w of its width, with each slab a little different."""
    def f(c, n, a):
        N = c.shape[0]; p = N // cells; y, x = np.mgrid[0:N, 0:N]; r = np.random.default_rng(5); slab = 1 + (r.random((cells, cells)) - 0.5) * 0.16; c = c * slab[(y // p) % cells, (x // p) % cells][..., None]
        W = w * N; dx = ((x + p / 2) % p) - p / 2; dy = ((y + p / 2) % p) - p / 2; gx = np.exp(-(dx / W) ** 2); gy = np.exp(-(dy / W) ** 2); g = np.maximum(gx, gy); c = c * (1 - 0.55 * np.maximum(np.exp(-(dx / (W * .55)) ** 2), np.exp(-(dy / (W * .55)) ** 2)))[..., None]; edge = np.maximum(np.exp(-((abs(dx) - W * 2.6) / (W * 1.6)) ** 2), np.exp(-((abs(dy) - W * 2.6) / (W * 1.6)) ** 2)); c = np.clip(c * (1 + 0.06 * edge)[..., None], 0, 1)
        n = n.copy(); n[..., 0] = np.clip(n[..., 0] + 0.34 * np.sign(dx) * -1 * (abs(dx) / W) * gx * 1.2, 0, 1); n[..., 1] = np.clip(n[..., 1] + 0.34 * np.sign(dy) * (abs(dy) / W) * gy * 1.2, 0, 1); a = a.copy(); a[..., 0] *= 1 - 0.5 * g; return c, n, a
    return f
def bare(c, n, a):
    """The stone between the joints only: a piece from inside one block, mirrored so that it tiles."""
    N = c.shape[0]; y0, x0, s = int(N * .215), int(N * .68), int(N * .17)
    n = n.copy(); n[..., :2] += .5 - n[y0:y0 + s, x0:x0 + s, :2].mean((0, 1)) # level, so that no quarter leans
    def m(q, normal=False):
        p = np.asarray(Image.fromarray((q[y0:y0 + s, x0:x0 + s] * 255).astype(np.uint8)).resize((N // 2, N // 2), Image.LANCZOS)).astype(np.float32) / 255; R = p[:, ::-1].copy()
        if normal: R[..., 0] = 1 - R[..., 0]
        t = np.concatenate([p, R], 1); B = t[::-1].copy()
        if normal: B[..., 1] = 1 - B[..., 1]
        return np.concatenate([t, B], 0)
    return m(c), m(n, True), m(a)

def ashlar(rows, cols, w=.0022):
    """Dressed blocks in a running bond: every block cut from another part of the stone, a little lighter or darker, with a tooled edge."""
    def f(c, n, a):
        N = c.shape[0]; r = np.random.default_rng(11); C, M, A = np.empty_like(c), np.empty_like(n), np.empty_like(a); h = N / rows; b = N / cols; y, x = np.mgrid[0:N, 0:N]; row = (y / h).astype(int); xs = (x + (row % 2) * b / 2) % N; col = (xs / b).astype(int); k = row * cols + col
        sh = r.integers(0, N, (rows * cols, 2)); tone = 1 + (r.random(rows * cols) - .5) * .17; warm = 1 + (r.random((rows * cols, 3)) - .5) * .05; Y, X = (y + sh[k, 0]) % N, (x + sh[k, 1]) % N; C = c[Y, X] * (tone[k][..., None] * warm[k]); M = n[Y, X].copy(); A = a[Y, X].copy()
        dy, dx = (y + .5) % h, (xs + .5) % b; ex, ey = np.minimum(dx, b - dx), np.minimum(dy, h - dy); W = w * N; J = np.maximum(np.exp(-(ex / W) ** 2), np.exp(-(ey / W) ** 2)); C = C * (1 - .5 * J)[..., None]; A[..., 0] *= 1 - .55 * J; B = W * 2.2
        M[..., 0] = np.clip(M[..., 0] - .3 * np.exp(-((ex - B * .5) / B) ** 2) * np.where(dx < b / 2, 1, -1) * (ex < B * 2), 0, 1); M[..., 1] = np.clip(M[..., 1] + .3 * np.exp(-((ey - B * .5) / B) ** 2) * np.where(dy < h / 2, 1, -1) * (ey < B * 2), 0, 1); return np.clip(C, 0, 1), M, A
    return f

# name: (scan, metres across, what to do, also at 2K)
SETS = {
    'street': {'asphalt': ('asphalt_02', 3.0, [flat(.5), hue('#57585a', .6)], 1), 'sidewalk': ('gravel_concrete', 3.0, [flat(.6), hue('#a9a59d', .8), joints(2, .0035)], 1), 'brick': ('red_brick', 2.0, [flat(.5)], 1), 'paintedbrick': ('painted_worn_brick', 1.8, [flat(.7), grey], 0), 'concrete': ('concrete_wall_008', 2.7, [flat(.5), hue('#a8a59c', .85)], 0), 'grunge': ('dirty_concrete', 3.0, [grey], 0), 'deck': ('weathered_planks', 2.0, [flat(.4), hue('#8d7258', .55)], 0)},
    'hall': {'blocks': ('sandstone_blocks_08', 3.6, [bare, flat(.8, 120), hue('#cdbd9f', .8), ashlar(6, 3)], 1), 'limestone': ('sandstone_blocks_08', 1.0, [bare, flat(.8, 120), hue('#d0c2a6', .8)], 0), 'floor': ('marble', 3.6, [], 0), 'boards': ('wood_floor', 2.0, [flat(.5), hue('#b98d5c', .5)], 1), 'plaster': ('painted_plaster_wall', 2.5, [flat(.8), grey], 0), 'veneer': ('oak_veneer_01', 1.4, [flat(.5), grey], 0), 'scuffs': ('dirty_concrete', 3.0, [grey], 0)},
    'nature': {'lawn': ('leafy_grass', 2.0, [flat(.6), hue('#627637', .85)], 1), 'path': ('gravel_concrete', 2.1, [flat(.5), hue('#a09d96', .85)], 1)},
    'bark': {'cherry': ('sakura_bark', 1.6, [flat(.4)], 0), 'willow': ('bark_willow_02', 2.2, [flat(.3)], 0)},
    'earth': {'leaves': ('forest_leaves_02', 2.5, [flat(.5)], 1), 'timber': ('wood_planks_grey', 2.0, [flat(.6), grey], 0)},
    'open': {'snow': ('snow_02', 2.5, [pale, flat(.6), hue('#e6ebf0', .8)], 1), 'sand': ('playground_sand', 2.0, [flat(.6), hue('#c9b48c', .8)], 1)},
    'camp': {'canvas': ('rough_linen', 0.5, [flat(.8), grey], 0), 'gravel': ('gravel_floor_02', 2.0, [flat(.5)], 1)},
}
def webp(a, q, n):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); b = io.BytesIO(); (im if im.size[0] == n else im.resize((n, n), Image.LANCZOS)).save(b, 'WEBP', quality=q, method=6); return b.getvalue()
def make(s):
    os.makedirs(OUT, exist_ok=True); one, two, info = {}, {}, {}
    for name, (src, size, ops, big) in SETS[s].items():
        if src == 'marble': # the pink herringbone of Union Station, laid out by tools/fetch-toronto.py from ambientCG's Marble 020; kept in the old pictures
            q = {k: np.asarray(Image.open(os.path.join(ROOT, 'tools', 'marble', f'marble_{k}.jpg')).convert('RGB').resize((2048, 2048), Image.LANCZOS)).astype(np.float32) / 255 for k in ('color', 'normal')}; SP = lin(q['color']), q['normal'], np.stack([np.ones((2048, 2048)), np.full((2048, 2048), .5), np.zeros((2048, 2048))], -1).astype(np.float32)
        else: SP = None
        c, n = SP[:2] if SP else (lin(scan(src, 'diff')), scan(src, 'nor_gl'))
        try: a = SP[2] if SP else scan(src, 'arm')
        except urllib.error.HTTPError: a = np.stack([scan(src, 'ao')[..., 0], scan(src, 'rough')[..., 0], np.zeros(c.shape[:2], np.float32)], -1) # older scans have them apart
        for f in ops: c, n, a = f(c, n, a)
        n = n.copy(); n[..., 2] = 1; col = srgb(c); info[name] = {'size': size, 'from': src, 'mean': [round(float(v), 4) for v in c.mean((0, 1))], 'rough': round(float(a[..., 1].mean()), 3), 'two': big}
        for k, im, q in (('color', col, 82), ('normal', n, 84), ('arm', a, 74)):
            one[f'{name}.{k}'] = ('image/webp', webp(im, q - 14 * (s == 'open'), 1024)) # these go in the small pack, which most places fetch
            two[f'{name}.{k}'] = ('image/webp', webp(im, q - 16, 2048)) if big and k != 'arm' else one[f'{name}.{k}'] # whole in itself, so that High fetches only this one; shine and shade are soft enough at 1K
        print(s, name, info[name])
    print(s, pack(os.path.join(OUT, f'{s}.bin'), one, info) // 1024, 'KB')
    if any(v['two'] for v in info.values()): print('  ', pack(os.path.join(OUT, f'{s}2k.bin'), two, info) // 1024, 'KB at 2K')
# What is seen through windows: half of a panorama each, 180 degrees across and from 50 below to 60 above the horizon. (panorama, direction of the middle, [(from, to in degrees, top, bottom) where a bright window is turned to night])
ROOMS = [('comfy_cafe', 200, []), ('comfy_cafe', 45, []), ('cowboy_town_saloon', 300, [(-90, -25, 0.427, 0.755)]), ('warm_restaurant_night', 60, []), ('decor_shop', 60, []), ('decor_shop', 235, []), ('witsand_woolshop', 150, [(40, 90, 0.362, 0.689)]), ('witsand_woolshop', 335, [(36, 72, 0.444, 0.575), (74, 90, 0.386, 0.575)]), ('lythwood_lounge', 65, []), ('anniversary_lounge', 325, [(-90, -60, 0.427, 0.689)]), ('hotel_room', 110, []), ('reading_room', 45, [(-45, 0, 0.345, 0.591)]), ('artist_workshop', 30, []), ('workshop', 160, []), ('entrance_hall', 245, []), ('wooden_lounge', 150, [])]
def rooms(W=2048, H=1024, cols=2):
    Image.MAX_IMAGE_PIXELS = None; rows = (len(ROOMS) + cols - 1) // cols; sheet = np.zeros((rows * H, cols * W, 3), np.float32)
    for i, (n, yaw, dark) in enumerate(ROOMS):
        f = os.path.join(CACHE, f'pano_{n}.jpg')
        get(f'https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/{n}.jpg', f'pano_{n}.jpg')
        im = np.asarray(Image.open(f).convert('RGB').resize((W * 2, W), Image.LANCZOS)); x0 = int(round((yaw - 90) / 360 * W * 2)); c = np.roll(im, -x0, 1)[int((90 - 60) / 180 * 1 * W):][:int(110 / 180 * W), :W]; c = np.asarray(Image.fromarray(c).resize((W, H), Image.LANCZOS)); c = lin(c.astype(np.float32) / 255); l = luma(c); az = (np.arange(W) + .5) / W * 180 - 90
        for a, b, t, u in dark:
            k = np.clip((np.asarray(Image.fromarray((np.clip((l - .55) / .25, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(np.float32) / 255 - .2) / .5, 0, 1) * ((az >= a) & (az <= b)); k[:int(H * t)] = 0; k[int(H * u):] = 0; c = c * (1 - k[..., None]) + np.array([.012, .016, .026], np.float32) * k[..., None]
        if (n, yaw) == ('decor_shop', 235): y0, y1, x1, x2 = int(H * .55), int(H * .68), int(W * .04), int(W * .15); c[y0:y1, x1:x2] = np.asarray(Image.fromarray((np.clip(c[y0:y1, x1:x2], 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))).astype(np.float32) / 255 # a name on a cushion
        m = float(np.percentile(luma(c), 60)); c = np.clip(c * (.20 / m) ** .7, 0, 1); y, x = i // cols, i % cols; sheet[y * H:y * H + H, x * W:x * W + W] = c; print(n, yaw, round(m, 3))
    im = Image.fromarray((srgb(np.clip(sheet, 0, 1)) * 255 + .5).astype(np.uint8)); b = io.BytesIO(); im.save(b, 'WEBP', quality=74, method=6); print(pack(os.path.join(OUT, 'rooms.bin'), {'rooms.color': ('image/webp', b.getvalue())}, {'rooms': {'cols': cols, 'rows': rows, 'from': [f'{n} {y}' for n, y, _ in ROOMS]}}) // 1024, 'KB of rooms'); im.resize((cols * W // 4, rows * H // 4)).save(os.path.join(CACHE, 'rooms.jpg'))
def small():
    """One small pack of what many places use a little of, so that none fetches a large one for it: some surfaces at 1K, and some of the older pictures (those move here out of tools/pack-old.py's pack)."""
    out, info = {}, {}; made = os.path.join(OUT, 'open.bin')
    for s, names in (('open' if os.path.exists(made) else 'small', ['snow', 'sand']), ('earth', ['timber']), ('hall', ['limestone'])):
        f, i = unpack(os.path.join(OUT, f'{s}.bin'))
        for n in names: info[n] = i[n]; out.update({k: v for k, v in f.items() if k.startswith(n + '.')})
    old = os.path.join(ROOT, 'assets', 'places', 'pictures.bin'); f, i = unpack(old); mine = [k for k in f if re.match('toronto/(slabs|granite)_|places/(plaster|boards)_', k)]
    if not mine: f2, _ = unpack(os.path.join(OUT, 'small.bin')); out.update({k: v for k, v in f2.items() if '/' in k})
    for k in mine: out[k] = f.pop(k)
    if mine: pack(old, f, i)
    if os.path.exists(made): os.remove(made) # at 1K these are only in the small pack
    print(pack(os.path.join(OUT, 'small.bin'), out, info) // 1024, 'KB in the small pack')
if __name__ == '__main__':
    for s in sys.argv[1:] or [*SETS, 'small', 'rooms']: rooms() if s == 'rooms' else small() if s == 'small' else make(s)
