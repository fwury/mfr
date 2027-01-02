"""Used by guide-pictures.mjs. p98-1: the first picture on page 98 (at least 120 by 120). r98: the whole page. @l,t,r,b cuts a part out, from 0 to 1."""
import base64, glob, io, json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
pdf, out = sys.argv[1:3]; want = json.load(open(out + 'want.json')); tmp = tempfile.mkdtemp()

def page(n):
    rows = [l.split() for l in subprocess.run(['pdfimages', '-list', '-f', n, '-l', n, pdf], capture_output=True, text=True).stdout.split('\n')[2:] if l.strip()]
    subprocess.run(['pdfimages', '-png', '-f', n, '-l', n, pdf, f'{tmp}/{n}'], check=True); got = []
    for i, r in enumerate(rows):
        f = f'{tmp}/{n}-{i:03d}.png'
        if r[2] != 'image' or int(r[3]) < 120 or int(r[4]) < 120 or not os.path.exists(f): continue
        m = Image.open(f).convert('RGB')
        if i + 1 < len(rows) and rows[i + 1][2] == 'smask': a = Image.open(f'{tmp}/{n}-{i + 1:03d}.png').convert('L').resize(m.size); w = Image.new('RGB', m.size, 'white'); w.paste(m, (0, 0), a); m = w
        got.append(m)
    return n, got
def whole(n): f = f'{tmp}/r{n}'; subprocess.run(['pdftoppm', '-r', '220', '-f', n, '-l', n, '-singlefile', '-png', pdf, f], check=True); return n, Image.open(f + '.png').convert('RGB')

names = sorted({n for v in want.values() for n in v}); nums = lambda k: sorted({re.match(r'[pr](\d+)', n)[1] for n in names if n[0] == k})
with ThreadPoolExecutor(3) as ex: P = dict(ex.map(page, nums('p'))); R = dict(ex.map(whole, nums('r')))
os.makedirs(out + 'packs', exist_ok=True)
for f in glob.glob(out + 'packs/*.json'): os.remove(f)
def one(n):
    m = re.match(r'([pr])(\d+)(?:-(\d+))?(?:@(.+))?$', n); im = P[m[2]][int(m[3]) - 1] if m[1] == 'p' else R[m[2]]
    if m[4]: l, t, r, b = map(float, m[4].split(',')); w, h = im.size; im = im.crop((round(l * w), round(t * h), round(r * w), round(b * h)))
    im = im.copy(); im.thumbnail((1000, 1000)); s = io.BytesIO(); im.save(s, 'WEBP', quality=86); return 'data:image/webp;base64,' + base64.b64encode(s.getvalue()).decode()
for k, v in want.items():
    d = {n: one(n) for n in v}; json.dump(d, open(f'{out}packs/{k}.json', 'w')); print(k, len(d), 'pictures', round(sum(map(len, d.values())) / 1e6, 2), 'MB')
