"""Packs the typefaces for shop signs into assets/ui/signs.json: only the letters the signs need, as WOFF2.
  npm i @fontsource/anton ... in some folder, pip install fonttools brotli, then:  python3 tools/build-fonts.py <that folder>/node_modules/@fontsource
Plain letters come from the list below. Other scripts are found by reading the places, so add a sign in src/toronto and run this again."""
import base64, glob, io, json, os, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont

SRC, ROOT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LATIN = ''.join(map(chr, range(32, 127))) + 'ÀÁÂÃÇÈÉÊËÍÎÏÑÓÔÕÖÚÛÜàáâãçèéêëíîïñóôõöúûü’‘“”–—·•°©'
FACES = {  # name in the game: (package, weight)
  'anton': ('anton', 400), 'oswald': ('oswald', 600), 'bebas': ('bebas-neue', 400), 'black': ('archivo-black', 400), 'geo': ('montserrat', 700), 'josefin': ('josefin-sans', 600), 'righteous': ('righteous', 400), 'deco': ('limelight', 400),
  'fatslab': ('alfa-slab-one', 400), 'rokkitt': ('rokkitt', 700), 'roman': ('cinzel', 700), 'playfair': ('playfair-display', 700), 'fatface': ('abril-fatface', 400), 'book': ('libre-baskerville', 700), 'brush': ('pacifico', 400), 'lobster': ('lobster', 400),
  'kaushan': ('kaushan-script', 400), 'formal': ('great-vibes', 400), 'gothic': ('unifrakturcook', 700), 'marker': ('permanent-marker', 400), 'typed': ('special-elite', 400), 'seventies': ('shrikhand', 400), 'round': ('fredoka', 600), 'cooper': ('caprasimo', 400),
  'western': ('rye', 400), 'tube': ('monoton', 400), 'thin': ('amatic-sc', 700), 'condensed': ('barlow-condensed', 600), 'bungee': ('bungee', 400),
}
SCRIPTS = {  # other scripts: (package, weight, which characters)
  'han': ('noto-serif-tc', 900, r'[\u3400-\u9fff]'), 'hansans': ('noto-sans-tc', 900, r'[\u3400-\u9fff]'), 'greek': ('noto-serif-display', 700, r'[\u0370-\u03ff]'), 'hindi': ('noto-sans-devanagari', 700, r'[\u0900-\u097f]'), 'urdu': ('noto-nastaliq-urdu', 700, r'[\u0600-\u06ff]'), 'tamil': ('noto-sans-tamil', 700, r'[\u0b80-\u0bff]'),
}
SIGNS = ''.join(open(f, encoding='utf8').read() for f in sorted(glob.glob(os.path.join(ROOT, 'src/toronto/*.js'))))

def pack(font, text):
  o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.hinting = False; o.notdef_outline = True; o.name_IDs = [0, 1, 2, 13, 14]; s = subset.Subsetter(o); s.populate(text=text); s.subset(font); b = io.BytesIO(); font.flavor = 'woff2'; font.save(b); return b.getvalue()
def files(pkg, weight):
  """The package's files for one weight, each with the characters it has."""
  css = open(f'{SRC}/{pkg}/{weight}.css', encoding='utf8').read()
  for block in re.findall(r'@font-face\s*{([^}]*)}', css):
    url, rng = re.search(r'url\(\./files/([^)]+\.woff2)\)', block), re.search(r'unicode-range:\s*([^;]+)', block)
    if url: yield f'{SRC}/{pkg}/files/{url[1]}', [tuple(int(x, 16) for x in (r.strip()[2:].split('-') * 2)[:2]) for r in (rng[1].split(',') if rng else ['U+0-10FFFF'])]

out, total = {}, 0
for name, (pkg, weight) in FACES.items():
  path = f'{SRC}/{pkg}/files/{pkg}-latin-{weight}-normal.woff2'; out[name] = [base64.b64encode(pack(TTFont(path), LATIN)).decode()]
for name, (pkg, weight, rx) in SCRIPTS.items():
  need = set(re.findall(rx, SIGNS)); parts = []
  if not need: continue
  for path, ranges in files(pkg, weight):
    got = [c for c in need if any(a <= ord(c) <= b for a, b in ranges)]
    if got: parts.append([base64.b64encode(pack(TTFont(path), ''.join(got) + ' \u200c\u200d')).decode(), ','.join(f'U+{ord(c):04X}' for c in sorted(got))]); need -= set(got)
  if need: print(name, 'is missing', ''.join(sorted(need)))
  out[name] = parts
with open(os.path.join(ROOT, 'assets/ui/signs.json'), 'w') as f: json.dump(out, f, separators=(',', ':'))
print(len(out), 'faces,', os.path.getsize(os.path.join(ROOT, 'assets/ui/signs.json')) // 1024, 'KB;', {k: sum(len(x if isinstance(x, str) else x[0]) for x in v) // 1024 for k, v in out.items()})
