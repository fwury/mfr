"""Turns MakeHuman's CC0 assets into the small files the game loads (assets/people/).

Needs numpy and Pillow, and a folder (first argument) holding, as downloaded and unzipped:
  t/makehuman/data/targets.npz                 from the 'makehuman' wheel on PyPI
  anny/x/anny/data/mpfb2/...                   base mesh, rig and weights, from the 'anny' wheel on PyPI
  packs/<name>_cc0/...                         asset packs from files.makehumancommunity.org
Every item's own file header must say CC0, or the build stops.
Underwear is painted onto every skin here, so no nude texture is ever shipped.
"""
import sys, os, re, json, gzip, glob
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageFilter

SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'people')
MP = f'{SRC}/anny/x/anny/data/mpfb2'
SYS = f'{SRC}/packs/makehuman_system_assets_cc0'
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- choices
SKINS = {  # id: (path, sex, age group, ancestry)
    'af_y': (f'{SYS}/skins/young_african_female', 'f', 'young', 'african'), 'af_m': (f'{SYS}/skins/middleage_african_female', 'f', 'mid', 'african'), 'af_o': (f'{SYS}/skins/old_african_female', 'f', 'old', 'african'),
    'am_y': (f'{SYS}/skins/young_african_male', 'm', 'young', 'african'), 'am_m': (f'{SYS}/skins/middleage_african_male', 'm', 'mid', 'african'), 'am_o': (f'{SYS}/skins/old_african_male', 'm', 'old', 'african'),
    'sf_y': (f'{SYS}/skins/young_asian_female', 'f', 'young', 'asian'), 'sf_m': (f'{SYS}/skins/middleage_asian_female', 'f', 'mid', 'asian'), 'sf_o': (f'{SYS}/skins/old_asian_female', 'f', 'old', 'asian'),
    'sm_y': (f'{SYS}/skins/young_asian_male', 'm', 'young', 'asian'), 'sm_m': (f'{SYS}/skins/middleage_asian_male', 'm', 'mid', 'asian'), 'sm_o': (f'{SYS}/skins/old_asian_male', 'm', 'old', 'asian'),
    'cf_y': (f'{SYS}/skins/young_caucasian_female', 'f', 'young', 'caucasian'), 'cf_m': (f'{SYS}/skins/middleage_caucasian_female', 'f', 'mid', 'caucasian'), 'cf_o': (f'{SYS}/skins/old_caucasian_female', 'f', 'old', 'caucasian'),
    'cm_y': (f'{SYS}/skins/young_caucasian_male', 'm', 'young', 'caucasian'), 'cm_m': (f'{SYS}/skins/middleage_caucasian_male', 'm', 'mid', 'caucasian'), 'cm_o': (f'{SYS}/skins/old_caucasian_male', 'm', 'old', 'caucasian'),
    'if_y': (f'{SRC}/packs/skins01_cc0/skins/cutoff3d_indian_female_skin', 'f', 'young', 'southasian'),
    'cf_f': (f'{SRC}/packs/skins01_cc0/skins/toigo_light_skin_female_freckles', 'f', 'young', 'caucasian'),
    'cm_s': (f'{SRC}/packs/skins02_cc0/skins/jartur69_middleage_slavic_male_with_genitals_and_beard', 'm', 'mid', 'caucasian'),
    'im_b': (f'{SRC}/packs/skins02_cc0/skins/toigo_light_skin_male_bronze', 'm', 'young', 'southasian'),
}
CL, SH, PA, SK, SHO = f'{SYS}/clothes', f'{SRC}/packs/shirts01_cc0/clothes', f'{SRC}/packs/pants01_cc0/clothes', f'{SRC}/packs/skirts01_cc0/clothes', f'{SRC}/packs/shoes01_cc0/clothes'
ITEMS = {  # id: (path, kind, logos to paint out as (u, v, half width, half height) of the image)
    'denim_shirt_jeans': (f'{CL}/male_casualsuit01', 'suit', []), 'longsleeve_jeans': (f'{CL}/male_casualsuit02', 'suit', [(.557, .165, .075, .075)]),
    'striped_shirt_jeans': (f'{CL}/male_casualsuit03', 'suit', []), 'tee_jeans': (f'{CL}/male_casualsuit04', 'suit', [(.557, .165, .075, .075)]),
    'field_jacket_jeans': (f'{CL}/male_casualsuit05', 'suit', []), 'white_tee_jeans': (f'{CL}/male_casualsuit06', 'suit', [(.25, .14, .07, .04), (.53, .165, .11, .05)]),
    'business_suit': (f'{CL}/male_elegantsuit01', 'suit', []), 'overalls': (f'{CL}/male_worksuit01', 'suit', []),
    'w_tee_jeans': (f'{CL}/female_casualsuit01', 'suit', [(.79, .235, .085, .085)]), 'w_tee_shorts': (f'{CL}/female_casualsuit02', 'suit', [(.79, .235, .085, .085)]),
    'blouse_skirt': (f'{CL}/female_elegantsuit01', 'suit', []),
    'polo': (f'{SH}/namuhekam_male_polo_shirt', 'top', []), 'sweater': (f'{SH}/toigo_fisherman_sweater', 'top', []), 'plain_tee': (f'{SH}/toigo_basic_tucked_t-shirt', 'top', []), 'camisole': (f'{SH}/toigo_camisole_top', 'top', []),
    'cargo_pants': (f'{PA}/cortu_cargo_pants', 'bottom', []), 'wool_pants': (f'{PA}/toigo_wool_pants', 'bottom', []), 'loose_pants': (f'{PA}/toigo_harem_pants', 'bottom', []),
    'long_skirt': (f'{SK}/toigo_long_full_skirt', 'bottom', []), 'knee_skirt': (f'{SK}/toigo_skirt_with_lace_ruffle', 'bottom', []),
    'brown_shoes': (f'{CL}/shoes01', 'shoes', []), 'worn_shoes': (f'{CL}/shoes02', 'shoes', []), 'black_shoes': (f'{CL}/shoes03', 'shoes', []), 'loafers': (f'{CL}/shoes04', 'shoes', []), 'runners': (f'{CL}/shoes05', 'shoes', []),
    'ankle_boots': (f'{SHO}/toigo_ankle_boots_male', 'shoes', []), 'flats': (f'{SHO}/toigo_ballet_flats', 'shoes', []),
}
HP = f'{SRC}/packs/hair01_cc0/hair'
for h in ['afro01', 'bob01', 'bob02', 'braid01', 'long01', 'ponytail01', 'short01', 'short02', 'short03', 'short04']: ITEMS[h] = (f'{SYS}/hair/{h}', 'hair', [])
for h in ['toigo_blunt_bob_with_bangs', 'toigo_inverted_bob', 'cortu_short_messy_hair', 'cortu_straight_bangs']: ITEMS[h.split('_', 1)[1]] = (f'{HP}/{h}', 'hair', [])
for b in ['rehmanpolanski_beard_viking', 'rehmanpolanski_moustache_viking']: ITEMS[b.split('_', 1)[1]] = (f'{SRC}/packs/bodyparts05_cc0/clothes/{b}', 'beard', [])
for i in ['001', '003', '005', '008', '009', '012']: ITEMS['eyebrow' + i] = (f'{SYS}/eyebrows/eyebrow{i}', 'brow', [])
ITEMS['eyelashes'] = (f'{SYS}/eyelashes/eyelashes02', 'lash', [])
ITEMS['eyes'] = (f'{SYS}/eyes/high-poly', 'eyes', [])
ITEMS['teeth'] = (f'{SYS}/teeth/teeth_base', 'teeth', [])
for g, n in [('spamrakuen_tbm_glasses_frames_01', 'frame_glasses'), ('spamrakuen_sagerfrogs_glasses_03', 'slim_glasses')]: ITEMS[n] = (f'{SRC}/packs/glasses01_cc0/clothes/{g}', 'glasses', [])

# ---------------------------------------------------------------- readers
def read_obj(path):
    v, vt, faces, g = [], [], [], ''
    for line in open(path, errors='ignore'):
        p = line.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': vt.append([float(x) for x in p[1:3]])
        elif p[0] in 'go' and len(p) > 1: g = p[1]
        elif p[0] == 'f': faces.append((g, [tuple(int(x or 0) - 1 for x in (q.split('/') + ['0'])[:2]) for q in p[1:]]))
    return np.array(v, float), np.array(vt or [[0, 0]], float), faces

def render_mesh(faces, nv):
    """Unique (vertex, uv) pairs, and triangles that index them."""
    seen, out, tris = {}, [], []
    for f in faces:
        ids = []
        for c in f:
            if c not in seen: seen[c] = len(out); out.append(c)
            ids.append(seen[c])
        for i in range(1, len(ids) - 1): tris += [ids[0], ids[i], ids[i + 1]]
    out = np.array(out); return out[:, 0], out[:, 1], np.array(tris)

class Pack:
    def __init__(s): s.buf, s.dir, s.n = [], {}, 0
    def add(s, name, a, t):
        a = np.ascontiguousarray(a).astype(t); b = a.tobytes(); b += b'\0' * (-len(b) % 4)
        s.dir[name] = [s.n, int(a.size), {'<f4': 'f32', '<u2': 'u16', '<i2': 'i16', '|u1': 'u8', '<u4': 'u32'}[np.dtype(t).str]]; s.buf.append(b); s.n += len(b)
    def save(s, name):
        with open(f'{OUT}/{name}.bin', 'wb') as f: f.write(gzip.compress(b''.join(s.buf), 9, mtime=0))
        return s.dir

def mhmat(folder):
    d = {}
    for f in glob.glob(f'{folder}/*.mhmat'):
        for line in open(f, errors='ignore'):
            p = line.split()
            if len(p) >= 2 and not line.startswith('#'): d.setdefault(p[0], ' '.join(p[1:]))
    return d

BV, BVT, BF = read_obj(f'{MP}/3dobjs/base.obj')
NB = 13380
canon = BV * 0.1; canon[:, 1] -= canon[:NB, 1].min()
body = [f for g, f in BF if g == 'body']
rv, rt, tri = render_mesh(body, NB)

# ---------------------------------------------------------------- base + rig
def base():
    p = Pack(); p.add('pos', BV * 0.1, '<f4'); p.add('rv', rv, '<u2'); p.add('uv', BVT[rt], '<f4'); p.add('tri', tri, '<u2')
    rig = json.load(open(f'{MP}/rigs/standard/rig.game_engine.json')); rig = rig.get('bones', rig)
    ws = json.load(open(f'{MP}/rigs/standard/weights.game_engine.json')); assert 'CC0' in ws['license'], ws['license']
    ws = ws['weights']; names = []
    def visit(n):
        names.append(n)
        for c in sorted(k for k, v in rig.items() if v['parent'] == n): visit(c)
    visit('pelvis')
    joints = {}
    for g, f in BF:
        if g.startswith('joint'): joints.setdefault(g, set()).update(c[0] for c in f)
    W = np.zeros((len(BV), len(names)))
    for i, n in enumerate(names):
        for v, w in ws.get(n, []): W[v, i] = w
    missing = np.where(W.sum(1) < 1e-6)[0]; have = np.where(W[:NB].sum(1) > 1e-6)[0]
    for v in missing: W[v] = W[have[np.argmin(((BV[have] - BV[v]) ** 2).sum(1))]]
    top = np.argsort(-W, 1)[:, :4]; tw = np.take_along_axis(W, top, 1); tw /= tw.sum(1, keepdims=True)
    p.add('wi', top, '|u1'); p.add('ww', np.round(tw * 255), '|u1')
    return {'dir': p.save('base'), 'nv': len(BV), 'nbody': NB,
            'bones': [{'name': n, 'parent': names.index(rig[n]['parent']) if rig[n]['parent'] in names else -1, 'joint': sorted(joints[rig[n]['head']['cube_name']])} for n in names],
            'joints': {k[6:]: sorted(v) for k, v in joints.items() if k in ('joint-jaw', 'joint-l-eye', 'joint-r-eye', 'joint-l-finger-3-4', 'joint-r-finger-3-4', 'joint-head-2')}}

# ---------------------------------------------------------------- shape targets
def targets():
    z = np.load(f'{SRC}/t/makehuman/data/targets.npz', allow_pickle=False)
    names = [n[:-6] for n in z.files if n.endswith('.index')]; p = Pack(); out = {}
    keep = []
    for n in names:
        s = n[len('targets/'):]
        if s.startswith('macrodetails/'):
            q = s.split('/')[-1]
            if 'proportions' in s or 'baby' in q or 'child' in q: continue  # children are made below
            if '/height/' in s or 'height' in q.split('-')[-1]:
                if 'averagemuscle' not in q: continue
            keep.append((q, n))
        elif s.split('/')[0] in ('nose', 'mouth', 'chin', 'cheek', 'head', 'forehead', 'neck', 'ears', 'eyes', 'eyebrows') and 'caucasian' not in s: keep.append((s, n))
        elif s.startswith('stomach/'): keep.append((s, n))
    # Children have one shape whatever their sex: the average of the two, for each ancestry and weight.
    for a in ('baby', 'child'):
        for k, mid in [(f'{r}-{a}', f'{r}-%s-{a}') for r in ('caucasian', 'african', 'asian')] + [(f'universal-{a}-{w}', f'universal-%s-{a}-averagemuscle-{w}') for w in ('minweight', 'averageweight', 'maxweight')]:
            d = np.zeros((len(BV), 3))
            for sx in ('female', 'male'): t = 'targets/macrodetails/' + mid % sx; d[z[t + '.index'].astype(int)] += z[t + '.vector'] / 2
            i = np.where(np.abs(d).max(1) > 3)[0]; p.add(k, np.column_stack([i, np.round(d[i])]).astype(np.int32).astype(np.int16).T, '<i2')
    for q, n in keep:
        i, v = z[n + '.index'].astype(int), z[n + '.vector']; m = np.abs(v).max(1) > (3 if '/' not in q else 1); i, v = i[m], v[m]
        if not len(i): continue
        o = np.argsort(i); p.add(q, np.column_stack([i[o], v[o]]).astype(np.int32).astype(np.int16).T, '<i2'); out[q] = 1
    units = {'blink': ['eyeBlinkLeft', 'eyeBlinkRight'], 'jaw': ['jawOpen'], 'wince': ['browDownLeft', 'browDownRight', 'eyeSquintLeft', 'eyeSquintRight', 'noseSneerLeft', 'noseSneerRight', 'mouthStretchLeft', 'mouthStretchRight']}
    lic = open(glob.glob(f'{SRC}/packs/faceunits01/packs/*.json')[0]).read(); assert 'CC0' in lic
    for k, fs in units.items():
        d = np.zeros((len(BV), 3))
        for f in fs:
            for line in open(f'{SRC}/packs/faceunits01/targets/faceunits/{f}.target'):
                q = line.split()
                if len(q) == 4 and q[0].isdigit(): d[int(q[0])] += [float(x) for x in q[1:]]
        i = np.where(np.abs(d).max(1) > .002)[0]; p.add('unit/' + k, np.column_stack([i, np.round(d[i] * 1000)]).astype(np.int32).astype(np.int16).T, '<i2')
    return {'dir': p.save('targets')}

# ---------------------------------------------------------------- fitted items
def vnormals(P, T):
    T = T.reshape(-1, 3); n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); o = np.zeros_like(P)
    for k in range(3): np.add.at(o, T[:, k], n)
    return o / np.maximum(1e-12, np.linalg.norm(o, axis=1, keepdims=True))

def cover(gv, gt, dele, reach):
    """0 bare, 1 under cloth near an edge (skin tucked in a little), 2 well under cloth (skin not drawn)."""
    P, T = canon[:NB], rv[tri].reshape(-1, 3); N = vnormals(P, T); hit = np.zeros(NB, bool); hit[dele] = True
    A, e1, e2 = gv[gt[:, 0]], gv[gt[:, 1]] - gv[gt[:, 0]], gv[gt[:, 2]] - gv[gt[:, 0]]
    ids = np.where(((P > gv.min(0) - .03) & (P < gv.max(0) + .03)).all(1) & ~hit)[0]
    for i in ids:
        near = np.where((np.abs(A - P[i]) < .16).all(1))[0]
        if not len(near): continue
        a, u, v, d = A[near], e1[near], e2[near], N[i]; h = np.cross(d, v); det = (u * h).sum(1); ok = np.abs(det) > 1e-12; f = 1 / np.where(ok, det, 1); s_ = P[i] - a
        b1 = f * (s_ * h).sum(1); q = np.cross(s_, u); b2 = f * (q @ d); t = f * (v * q).sum(1)
        hit[i] = (ok & (b1 >= -.01) & (b2 >= -.01) & (b1 + b2 <= 1.01) & (t > -.015) & (t < reach)).any()
    edge = np.zeros(NB, bool)
    for k in range(3): m = ~hit[T[:, k]]; edge[T[m].ravel()] = True
    return np.where(hit, np.where(edge, 1, 2), 0)

def jpg(im, name, size, q=82, alpha=False):
    im = im.convert('RGBA' if alpha else 'RGB')
    if max(im.size) > size and not alpha: im = im.resize((size, size), Image.LANCZOS)
    if alpha:  # carry the strands' colour out into the clear parts, or edges pick up a pale fringe
        a = np.asarray(im).astype(np.float32); w = a[..., 3:] / 255; H, W = w.shape[:2]; mean = (a[..., :3] * w).sum((0, 1)) / max(1, w.sum()); fill = np.broadcast_to(mean, (H, W, 3)).copy()
        for r in (64, 16, 4):
            down = lambda x: np.asarray(Image.fromarray(np.clip(x, 0, 255).astype('uint8')).resize((max(1, W // r), max(1, H // r)), Image.BOX).resize((W, H), Image.BILINEAR)).astype(np.float32)
            qq = down(a[..., :3] * w); k = down(w[..., 0] * 255)[..., None] / 255; m = np.clip(k * 12, 0, 1); fill = fill * (1 - m) + m * qq / np.maximum(k, .02)
        im = Image.fromarray(np.concatenate([np.clip(a[..., :3] * w + fill * (1 - w), 0, 255), a[..., 3:]], -1).astype('uint8'), 'RGBA')
        if max(im.size) > size: im = Image.merge('RGBA', [c.resize((size, size), Image.LANCZOS) for c in im.split()])
        im.save(f'{OUT}/{name}.webp', quality=q, method=4, exact=True); return f'{name}.webp'
    im.save(f'{OUT}/{name}.jpg', quality=q, optimize=True, progressive=True); return f'{name}.jpg'

def item(args):
    id, (path, kind, logos) = args
    clo = [f for f in glob.glob(f'{path}/*.mhclo')][0]; head, binds, dele, mode, meta = '', [], [], None, {}
    for line in open(clo, errors='ignore'):
        q = line.split()
        if not q: continue
        if q[0] == 'verts': mode = 'v'; continue
        if q[0] == 'delete_verts': mode = 'd'; continue
        if mode == 'v' and re.match(r'^\d', q[0]): binds.append(q); continue
        if mode == 'd':
            j = 0
            while j < len(q):
                if j + 2 < len(q) and q[j + 1] == '-': dele += range(int(q[j]), int(q[j + 2]) + 1); j += 3
                else: dele.append(int(q[j])); j += 1
            continue
        head += line; meta[q[0]] = q[1:]
    if not re.search(r'CC-?0', head): raise SystemExit(f'{id}: header is not CC0')
    v, vt, faces = read_obj(f"{path}/{meta['obj_file'][0]}"); r, t, tr = render_mesh([f for _, f in faces], len(v))
    idx, bar, off = np.zeros((len(v), 3), int), np.zeros((len(v), 3)), np.zeros((len(v), 3))
    for i, q in enumerate(binds[:len(v)]):
        if len(q) == 1: idx[i] = int(q[0]); bar[i] = [1, 0, 0]
        else: idx[i] = [int(x) for x in q[:3]]; bar[i] = [float(x) for x in q[3:6]]; off[i] = [float(x) for x in q[6:9]]
    # which garment each connected piece belongs to: 0 top, 1 bottom
    par = np.arange(len(v))
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for _, f in faces:
        for c in f[1:]: par[find(c[0])] = find(f[0][0])
    root = np.array([find(i) for i in range(len(v))]); cy = (canon[idx, 1] * bar).sum(1); part = np.zeros(len(v), int)
    for c in np.unique(root): part[root == c] = 1 if (kind == 'bottom' or (kind == 'suit' and cy[root == c].mean() < 0.92)) else 0
    if id == 'overalls': part[:] = (np.array([1 if n else 0 for n in part]))
    p = Pack(); p.add('rv', r, '<u2'); p.add('uv', vt[t], '<f4'); p.add('tri', tr, '<u2'); p.add('bi', idx, '<u2'); p.add('bb', bar, '<f4'); p.add('bo', off, '<f4'); p.add('part', part, '|u1'); 
    if kind in ('suit', 'top', 'bottom', 'shoes'):
        sc = [abs(BV[int(meta[k][0]), a] - BV[int(meta[k][1]), a]) / float(meta[k][2]) for a, k in enumerate(('x_scale', 'y_scale', 'z_scale'))]
        gv = (canon[idx] * bar[..., None]).sum(1) + off * sc * .1
        p.add('cover', cover(gv, r[tr].reshape(-1, 3), [d for d in dele if d < NB], .014 if 'skirt' in id else .05), '|u1')
    e = {'kind': kind, 'dir': p.save(id), 'nv': len(v), 'tris': len(tr) // 3, 'scale': [[int(meta[k][0]), int(meta[k][1]), float(meta[k][2])] if k in meta else [0, 0, 0] for k in ('x_scale', 'y_scale', 'z_scale')], 'author': re.findall(r'author (.+)', head)[:1] or ['MakeHuman team']}
    m = mhmat(path); f = m.get('diffuseTexture'); f = f and os.path.join(path, os.path.basename(f))
    if kind == 'eyes': return id, e
    if f and os.path.exists(f):
        im = Image.open(f).convert('RGBA'); alpha = kind in ('hair', 'beard', 'brow', 'lash', 'glasses') or id == 'teeth'
        S = {'hair': 1024, 'beard': 512, 'brow': 512, 'lash': 256, 'teeth': 512, 'glasses': 256, 'suit': 2048}.get(kind, 1024)
        if kind in ('suit', 'top', 'bottom', 'shoes'):
            a = np.asarray(im.convert('RGB')).astype(float); H, W_ = a.shape[:2]
            for (u, w, du, dv) in logos:
                y0, y1, x0, x1 = int((w - dv) * H), int((w + dv) * H), int((u - du) * W_), int((u + du) * W_); b = a[y0:y1, x0:x1]
                med = np.median(np.concatenate([b[:3].reshape(-1, 3), b[-3:].reshape(-1, 3)]), 0); bad = np.abs(b - med).max(2) > 14
                bad = np.asarray(Image.fromarray((bad * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) > 0
                b[bad] = med + np.random.default_rng(1).normal(0, 2.2, (bad.sum(), 1))
            ao = m.get('aomapTexture'); ao = ao and os.path.join(path, os.path.basename(ao))
            if ao and os.path.exists(ao): a *= .45 + .55 * np.asarray(Image.open(ao).convert('L').resize((W_, H))).astype(float)[..., None] / 255
            im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); means = []
            for k in (0, 1):
                s = part[r] == k; uv = vt[t][s]
                means.append(np.median(a[np.clip(((1 - uv[:, 1]) * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W_).astype(int), 0, W_ - 1)], 0).round(1).tolist() if s.any() else None)
            e['mean'] = means
        else:
            a = np.asarray(im).astype(float); w = a[..., 3:] / 255; e['mean'] = [((a[..., :3] * w).sum((0, 1)) / max(1, w.sum())).round(1).tolist(), None]
        e['map'] = jpg(im, id, S, 80, alpha)
    n = m.get('normalmapTexture') or m.get('bumpmapTexture'); n = n and os.path.join(path, os.path.basename(n))
    if n and os.path.exists(n) and kind in ('suit', 'top', 'bottom', 'shoes'): e['normal' if 'normalmapTexture' in m else 'bump'] = jpg(Image.open(n), id + '_n', 1024, 80)
    return id, e

# ---------------------------------------------------------------- skins, with underwear painted on
def uv_canon(size=2048):
    """Rasterise reference-pose coordinates into skin UV space."""
    out = np.full((size, size, 3), np.nan, np.float32); uv = BVT[rt] * [size, -size] + [0, size]; P = canon[rv]
    for a, b, c in tri.reshape(-1, 3):
        q = uv[[a, b, c]]; x0, y0 = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int) + 2, size)
        d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
        if abs(d) < 1e-9 or x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5)
        l0 = ((q[1, 1] - q[2, 1]) * (X - q[2, 0]) + (q[2, 0] - q[1, 0]) * (Y - q[2, 1])) / d; l1 = ((q[2, 1] - q[0, 1]) * (X - q[2, 0]) + (q[0, 0] - q[2, 0]) * (Y - q[2, 1])) / d; l2 = 1 - l0 - l1
        m = (l0 > -.08) & (l1 > -.08) & (l2 > -.08); o = out[y0:y1, x0:x1]; o[m] = (l0[m, None] * P[a] + l1[m, None] * P[b] + l2[m, None] * P[c])
    return out

def skin(args):
    id, (path, sex, age, anc), cn = args
    f = os.path.join(path, os.path.basename(mhmat(path)['diffuseTexture'])); h = open(glob.glob(f'{path}/*.mhmat')[0], errors='ignore').read()
    if re.search(r'AGPL|CC[-_ ]?BY', h): raise SystemExit(f'{id}: header is not CC0')
    im = Image.open(f).convert('RGBA'); bg = Image.new('RGBA', im.size, (190, 140, 115, 255)); bg.alpha_composite(im); a = np.asarray(bg.convert('RGB').resize((2048, 2048))).astype(float)
    a[np.isnan(cn[..., 0])] = np.median(a[~np.isnan(cn[..., 0])], 0)  # nothing outside the body's own mesh is kept
    x, y, z = np.abs(cn[..., 0]), cn[..., 1], cn[..., 2]; torso = x < 0.23
    u = torso & (y > 0.70) & (y < 0.955)
    if sex == 'f': u |= (x < 0.17) & (y > 1.105) & (y < 1.262) | (x > 0.064) & (x < 0.082) & (y >= 1.262) & (y < 1.40)
    edge = torso & ((np.abs(y - 0.94) < .013) | (np.abs(y - 0.706) < .005)) | ((sex == 'f') & (x < 0.17) & ((np.abs(y - 1.113) < .008)))
    col = {'f': [[34, 36, 42], [30, 52, 58], [38, 48, 78]], 'm': [[34, 38, 46], [44, 48, 54], [34, 48, 72]]}[sex][sum(map(ord, id)) % 3]
    n = np.random.default_rng(3).normal(0, 3.5, (2048, 2048, 1))
    a[u] = (np.array(col) + n)[u]; a[u & edge] = (np.array(col) * .72 + n)[u & edge]
    face = np.nan_to_num(y, nan=0) > 1.5; fz = np.nan_to_num(z, nan=0) > .13
    return id, {'map': jpg(Image.fromarray(np.clip(a, 0, 255).astype('uint8')), 'skin_' + id, 2048, 80), 'sex': sex, 'age': age, 'ancestry': anc, 'mean': np.median(a[face & fz], 0).round(1).tolist()}

def eye(args):
    k, f = args; return k, jpg(Image.open(f), 'eye_' + k, 512, 84)

if __name__ == '__main__':
    only = sys.argv[2] if len(sys.argv) > 2 else ''
    man = json.load(open(f'{OUT}/people.json')) if only and os.path.exists(f'{OUT}/people.json') else {}
    with ProcessPoolExecutor(4) as ex:
        if not only or 'b' in only: man['base'] = base(); man['targets'] = targets()
        if not only or 'i' in only: man['items'] = dict(ex.map(item, ITEMS.items()))
        if not only or 'e' in only: man['eyes'] = dict(ex.map(eye, [(k, f'{SYS}/eyes/materials/{k}_eye.png') for k in ('brown', 'brownlight', 'blue', 'grey', 'green', 'lightblue')]))
        if not only or 's' in only: cn = uv_canon(); man['skins'] = dict(ex.map(skin, [(k, v, cn) for k, v in SKINS.items()]))
    json.dump(man, open(f'{OUT}/people.json', 'w'), separators=(',', ':'))
    fs = glob.glob(f'{OUT}/*'); print(len(fs), 'files', round(sum(map(os.path.getsize, fs)) / 1e6, 1), 'MB')
