"""Second half of tools/props.mjs: turns the pictures into WebP and writes the pack."""
import io, json, os, re, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from pack import pack
ROOT = os.path.join(os.path.dirname(__file__), '..'); L = json.load(open(os.path.join(ROOT, '.cache/props/pack/list.json'))); out = {}
for name, kind, f, *o in L['files']:
    if kind != 'image/webp': out[name] = (kind, open(f, 'rb').read()); continue
    im = Image.open(f); im = im.convert('RGBA' if im.mode == 'RGBA' or o[1] else 'RGB')
    if o[1]: im.putalpha(Image.open(o[1]).convert('L').resize(im.size))
    b = io.BytesIO(); n = int(o[0]); im.resize((n, n), Image.LANCZOS).save(b, 'WEBP', quality=80, method=6); out[name] = (kind, b.getvalue())
# Two packs, so that a street doesn't fetch rocks and a wood doesn't fetch tables.
WILD = r'rock\d|stump|picnic|crate|box|ladder|basket'
for file, wild in (('props', False), ('wildprops', True)):
    info = {n: i for n, i in L['info'].items() if bool(re.fullmatch(WILD, n)) == wild}; pics = {v for i in info.values() for p in i['parts'] for v in p['pic'].values()}
    print(file, pack(os.path.join(ROOT, f'assets/surfaces/{file}.bin'), {k: v for k, v in out.items() if k in pics or k.split('.')[0] in info}, info) // 1024, 'KB')
