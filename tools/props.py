"""Second half of tools/props.mjs: turns the pictures into WebP and writes the pack."""
import io, json, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from pack import pack
ROOT = os.path.join(os.path.dirname(__file__), '..'); L = json.load(open(os.path.join(ROOT, '.cache/props/pack/list.json'))); out = {}
for name, kind, f, *o in L['files']:
    if kind != 'image/webp': out[name] = (kind, open(f, 'rb').read()); continue
    im = Image.open(f); im = im.convert('RGBA' if im.mode == 'RGBA' or o[1] else 'RGB')
    if o[1]: im.putalpha(Image.open(o[1]).convert('L').resize(im.size))
    b = io.BytesIO(); n = int(o[0]); im.resize((n, n), Image.LANCZOS).save(b, 'WEBP', quality=80, method=6); out[name] = (kind, b.getvalue())
print(pack(os.path.join(ROOT, 'assets/surfaces/props.bin'), out, L['info']) // 1024, 'KB')
