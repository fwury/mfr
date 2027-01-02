"""Downloads the CC0 ground and wall textures and shrinks them into assets/places/.
Only needed to rebuild those files; the game itself never runs this. The game reads them from one pack: run tools/pack-old.py afterwards.   python3 tools/fetch-ground.py [cache-dir]"""
import json, os, sys, tempfile, urllib.request
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'places'); os.makedirs(OUT, exist_ok=True)
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'ground-cache'); os.makedirs(CACHE, exist_ok=True)
# our name: (Poly Haven id, pixels, how much contrast to keep, average colour to aim for)
# Photographs vary a lot in brightness, and strong blotches repeat visibly over a large floor, so both are evened out here.
SET = {'asphalt': ('asphalt_02', 768, 0.8, (96, 97, 99)), 'concrete': ('concrete_floor_02', 640, 0.3, (188, 185, 178)), 'snow': ('snow_02', 640, 0.35, (232, 238, 244)), 'sand': ('coast_sand_01', 768, 0.6, (205, 186, 150)), 'leaves': ('forest_leaves_02', 768, 0.75, (118, 100, 70)), 'boards': ('wood_floor', 640, 1, None), 'tiles': ('floor_tiles_06', 640, 0.32, (205, 207, 206)), 'gravel': ('gravel_floor_02', 640, 0.8, (168, 160, 147)), 'plaster': ('painted_plaster_wall', 512, 0.5, (226, 222, 214))}
UA = {'User-Agent': 'Mozilla/5.0 (asset fetch script)'}
def get(url, name):
    p = os.path.join(CACHE, name)
    if not os.path.exists(p):
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r, open(p, 'wb') as f: f.write(r.read())
    return p
rows, total = [], 0
for name, (pid, px, keep, mean) in SET.items():
    info = json.loads(open(get(f'https://api.polyhaven.com/info/{pid}', pid + '.info.json')).read()); files = json.loads(open(get(f'https://api.polyhaven.com/files/{pid}', pid + '.files.json')).read())
    for part, key, q in (('color', 'Diffuse', 78), ('normal', 'nor_gl', 82)):
        src = get(files[key]['1k']['jpg']['url'], f'{pid}_{part}.jpg'); to = os.path.join(OUT, f'{name}_{part}.jpg')
        im = Image.open(src).convert('RGB').resize((px, px), Image.LANCZOS)
        if part == 'color' and mean:
            now = [sum(i * n for i, n in enumerate(c.histogram())) / (px * px) for c in im.split()]
            im = Image.merge('RGB', [c.point([max(0, min(255, round(mean[k] + (i - now[k]) * keep * max(1, mean[k] / now[k]) ** 0.5))) for i in range(256)]) for k, c in enumerate(im.split())])
        im.save(to, quality=q, optimize=True); total += os.path.getsize(to); print(f'{name}_{part}.jpg', os.path.getsize(to) // 1024, 'KB')
    rows.append(f"| `{name}_*` | {info['name']} | {', '.join(info['authors'])} | https://polyhaven.com/a/{pid} |")
open(os.path.join(OUT, 'CREDITS.md'), 'w').write('# Place asset credits\n\nAll of these are CC0 (public domain): no attribution is required, but here is where each came from. The files are shrunk by `tools/fetch-ground.py`.\n\n| Files | Asset | Author | Source |\n|---|---|---|---|\n' + '\n'.join(rows) + '\n\nLicence: https://polyhaven.com/license\n\nEverything else in the places (buildings, vehicles, stalls, furniture, water, weather) is modelled in `src/kit.js` and `src/places.js`. Trees, shrubs, benches and lamps come from `assets/park/`.\n')
print('total', round(total / 1048576, 1), 'MB')
