"""Makes the terrazzo for the subway station (assets/toronto/) from a CC0 scan on ambientcg.com.
   python3 tools/halls-textures.py <empty download folder>"""
import io, sys, zipfile, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image
OUT, DL = Path(__file__).parent.parent / 'assets/toronto', Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
def scan(name):
    f = DL / f'{name}.zip'
    if not f.exists(): f.write_bytes(urllib.request.urlopen(urllib.request.Request(f'https://ambientcg.com/get?file={name}_1K-JPG.zip', headers={'User-Agent': 'Mozilla/5.0'})).read())
    return np.asarray(Image.open(io.BytesIO(zipfile.ZipFile(f).read(f'{name}_1K-JPG_Color.jpg'))).convert('RGB'), float) / 255
def save(name, a, q=82, size=1024): Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).resize((size, size), Image.LANCZOS).save(OUT / f'{name}.jpg', quality=q, optimize=True, progressive=True)
def normal(h, k):  # a height map that wraps round to a normal map (OpenGL, green up)
    x, y = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; z = np.ones_like(h); n = np.sqrt(x * x + y * y + 1); return np.stack([-x / n, y / n, z / n], 2) * 0.5 + 0.5
def tone(a, mean, sat=1.0, con=1.0):  # new average colour, saturation and contrast
    g = a.mean(2, keepdims=True); a = g + (a - g) * sat; m = a.mean((0, 1)); return (a - m) * con + np.array(mean)
# Terrazzo, much greyer and quieter than the scan
t = tone(scan('Terrazzo012'), (0.72, 0.70, 0.665), 0.32, 0.5); save('terrazzo_color', t, 74, 768); save('terrazzo_normal', normal(t.mean(2), 0.15), 60, 256)
