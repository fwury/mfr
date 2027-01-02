"""Turns MakeHuman's CC0 assets into the small files the game loads (assets/people/).

Needs numpy, Pillow and meshoptimizer, and a folder (first argument) holding, as downloaded and unzipped:
  t/makehuman/data/targets.npz                 from the 'makehuman' wheel on PyPI
  anny/x/anny/data/mpfb2/...                   base mesh, rig and weights, from the 'anny' wheel on PyPI
  packs/<name>_cc0/...                         asset packs from files.makehumancommunity.org
Every item's own file header must say CC0 or CC BY, or the build stops. CC BY work is listed by name in CREDITS.md.
Underwear is painted onto every skin here, so no nude texture is ever shipped.
"""
import sys, os, re, json, gzip, glob
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageFile, ImageFilter
ImageFile.LOAD_TRUNCATED_IMAGES = True  # some packs' pictures have odd notes in them
from collections import defaultdict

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
    'denim_shirt_jeans': (f'{CL}/male_casualsuit01', 'suit', [], {'tris': 9000}), 'longsleeve_jeans': (f'{CL}/male_casualsuit02', 'suit', [(.557, .165, .075, .075)]),
    'striped_shirt_jeans': (f'{CL}/male_casualsuit03', 'suit', []), 'tee_jeans': (f'{CL}/male_casualsuit04', 'suit', [(.557, .165, .075, .075)]),
    'field_jacket_jeans': (f'{CL}/male_casualsuit05', 'suit', []), 'white_tee_jeans': (f'{CL}/male_casualsuit06', 'suit', [(.25, .14, .07, .04), (.53, .165, .11, .05)]),
    'business_suit': (f'{CL}/male_elegantsuit01', 'suit', [], {'tris': 9000}), 'overalls': (f'{CL}/male_worksuit01', 'suit', []),
    'w_tee_jeans': (f'{CL}/female_casualsuit01', 'suit', [(.79, .235, .085, .085)]), 'w_tee_shorts': (f'{CL}/female_casualsuit02', 'suit', [(.79, .235, .085, .085)]),
    'blouse_skirt': (f'{CL}/female_elegantsuit01', 'suit', []),
    'polo': (f'{SH}/namuhekam_male_polo_shirt', 'top', []), 'sweater': (f'{SH}/toigo_fisherman_sweater', 'top', []), 'plain_tee': (f'{SH}/toigo_basic_tucked_t-shirt', 'top', []), 'camisole': (f'{SH}/toigo_camisole_top', 'top', []),
    'cargo_pants': (f'{PA}/cortu_cargo_pants', 'bottom', []), 'wool_pants': (f'{PA}/toigo_wool_pants', 'bottom', []), 'loose_pants': (f'{PA}/toigo_harem_pants', 'bottom', [], {'tris': 6500}),
    'long_skirt': (f'{SK}/toigo_long_full_skirt', 'bottom', []), 'knee_skirt': (f'{SK}/toigo_skirt_with_lace_ruffle', 'bottom', []),
    'brown_shoes': (f'{CL}/shoes01', 'shoes', []), 'worn_shoes': (f'{CL}/shoes02', 'shoes', []), 'black_shoes': (f'{CL}/shoes03', 'shoes', []), 'loafers': (f'{CL}/shoes04', 'shoes', []), 'runners': (f'{CL}/shoes05', 'shoes', []),
    'ankle_boots': (f'{SHO}/toigo_ankle_boots_male', 'shoes', []), 'flats': (f'{SHO}/toigo_ballet_flats', 'shoes', [], {'tris': 4000}),
}
P_ = f'{SRC}/packs'
MORE = {  # id: (path, kind, logos, options)   tris: simplify to about this many; plain: a new even cloth texture; drop: panels to leave out, as (u0, v0, u1, v1) of the image
    'parka': (f'{P_}/suits03_cc-by/clothes/elvs_emt_uniform_jacket_male', 'coat', [], {'tris': 9000, 'plain': 'nylon', 'drop': 'badge'}),
    'puffer': (f'{P_}/suits03_cc-by/clothes/elvs_emt_uniform_jacket_male', 'coat', [], {'tris': 9000, 'plain': 'quilt', 'drop': 'badge'}),
    'hivis_jacket': (f'{P_}/suits03_cc-by/clothes/elvs_emt_uniform_jacket_male', 'coat', [], {'tris': 9000, 'plain': 'nylon', 'drop': 'badge', 'strips': 1}),
    'rain_jacket': (f'{P_}/suits03_cc-by/clothes/elvs_emt_uniform_jacket_male', 'coat', [], {'tris': 9000, 'plain': 'smooth', 'drop': 'badge'}),
    'hoodie': (f'{P_}/shirts02_ccby/clothes/elvs_hooded_sweat_jacket1', 'top', [], {'tris': 8500, 'plain': 'knit'}),
    'button_shirt': (f'{P_}/shirts02_ccby/clothes/elvs_male_shirt_untucked_bd1', 'top', [], {'tris': 5000, 'plain': 'weave'}),
    'cardigan': (f'{P_}/shirts02_ccby/clothes/mindfront_lusekofta', 'top', [], {}),
    'jeans': (f'{P_}/pants02_ccby/clothes/elvs_jeans_straight_leg', 'bottom', [], {'tris': 4000}),
    'work_trousers': (f'{P_}/pants02_ccby/clothes/mindfront_male_trousers_1', 'bottom', [], {}),
    'winter_boots': (f'{P_}/shoes03_ccby/clothes/punkduck_winter_boots', 'shoes', [], {'tris': 3000}),
    'work_boots': (f'{P_}/shoes03_ccby/clothes/mindfront_shoes_biker_boots_male', 'shoes', [], {'tris': 4500}),
    'trainers': (f'{P_}/shoes02_ccby/clothes/punkduck_running_shoes_01', 'shoes', [], {'tris': 4500}),
    'gloves': (f'{P_}/gloves01_cc0/clothes/toigo_gloves_short', 'gloves', [], {'tris': 2200, 'plain': 'knit'}),
    'knit_hat': (f'{P_}/hats03_cc-by/clothes/mindfront_knitted_hat_01', 'hat', [], {}),
    'slouchy_hat': (f'{P_}/hats03_cc-by/clothes/elvs_slouchy_beanie1', 'hat', [], {'plain': 'knit'}),
    'earflap_hat': (f'{P_}/hats03_cc-by/clothes/mindfront_sherpa_hat', 'hat', [], {}),
    'flat_cap': (f'{P_}/hats03_cc-by/clothes/elvs_male_flat_cap1', 'hat', [], {}),
    'cap': (f'{P_}/hats01_cc0/clothes/toigo_maga_hat', 'hat', [], {'tris': 2000, 'plain': 'weave'}),
}
ITEMS.update(MORE)
LENS = {'slim_glasses': [112], 'square_glasses': [52], 'round_glasses': [205, 225]}  # which pieces are lenses, by their number of points
DRESS = ('suit', 'top', 'bottom', 'shoes', 'coat', 'hat', 'gloves', 'scarf')
HP = f'{SRC}/packs/hair01_cc0/hair'
for h in ['long01', 'ponytail01', 'short04']: ITEMS[h] = (f'{SYS}/hair/{h}', 'hair', [])
for h in ['toigo_blunt_bob_with_bangs', 'toigo_inverted_bob']: ITEMS[h.split('_', 1)[1]] = (f'{HP}/{h}', 'hair', [])
H2, H3 = f'{P_}/hair02_ccby/hair', f'{P_}/hair03_ccby/hair'
for n, d, q in [('puffs', H2 + '/elvs_micky_afro', 0), ('updo', H2 + '/elvs_50s_updo', 0),
                ('blunt_bob', HP + '/toigo_blunt_bob', 0), ('curled_bob', HP + '/toigo_curled_under_bob', 0), ('braid_bun', H2 + '/elvs_braid_bun', 5000), ('swept_back', H2 + '/elvs_grump_hair', 5000), ('cornrows', H2 + '/elvs_braided_rows', 7000), ('loose_long', H2 + '/elvs_that_80s_babe_hair', 0)]: ITEMS[n] = (d, 'hair', [], {'tris': q} if q else {})  # none of these covers an eye: pupils have to be seen
for i in ['001', '003', '005', '008', '009', '012']: ITEMS['eyebrow' + i] = (f'{SYS}/eyebrows/eyebrow{i}', 'brow', [])
ITEMS['eyelashes'] = (f'{SYS}/eyelashes/eyelashes02', 'lash', [])
ITEMS['eyes'] = (f'{SYS}/eyes/high-poly', 'eyes', [])
ITEMS['teeth'] = (f'{SYS}/teeth/teeth_base', 'teeth', [])
for g, n in [('spamrakuen_tbm_glasses_frames_01', 'frame_glasses'), ('spamrakuen_sagerfrogs_glasses_03', 'slim_glasses'), ('spamrakuen_sagerfrogs_glasses_01', 'square_glasses'), ('toigo_round_glasses_leopard', 'round_glasses')]: ITEMS[n] = (f'{SRC}/packs/glasses01_cc0/clothes/{g}', 'glasses', [])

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

PANELS = {'badge': (.565, .58, .985, .995), 'strips': (.52, .10, 1.01, .16)}
SPAN = .25  # metres of cloth in one repeat of a cloth picture
def remap(gv, r, tr):
    """Lay cloth over a garment: up the body, or along the arm, by the way each triangle faces."""
    P = gv[r]; T = tr.reshape(-1, 3); c = P[T].mean(1); n = np.abs(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])); ax = np.abs(c[:, 0]); arm = (ax > .20 + .25 * np.maximum(0, 1.25 - c[:, 1])) & (c[:, 1] > .9) & (c[:, 1] < 1.45); way = arm * 2 + (n[:, 0] > n[:, 2])
    keys = np.column_stack([T.ravel(), np.repeat(way, 3)]); u, at = np.unique(keys, axis=0, return_inverse=True); q = P[u[:, 0]]; w = u[:, 1]; x = np.abs(q[:, 0]); along = np.where(w > 1, 1.36 - ((x - .17) * .62 - (q[:, 1] - 1.34) * .60 + q[:, 2] * .5), q[:, 1])
    return r[u[:, 0]], np.arange(len(u)), at.ravel(), np.column_stack([np.where(w % 2 == 1, q[:, 2], q[:, 0]), along]) / SPAN

def cloth(how, size=512):
    """An even, light cloth that repeats and takes any colour: only weave and quilting are drawn."""
    g = np.random.default_rng(5); y, x = np.mgrid[0:size, 0:size] * 2 * np.pi / size; a = np.full((size, size), 178.)
    if how == 'knit': a += 13 * np.sin(x * 64) * np.sin(y * 48 + np.sign(np.sin(x * 32)) * .8) + g.normal(0, 4, a.shape)
    elif how == 'weave': a += 5 * (np.sin(x * 128) + np.sin(y * 128)) + g.normal(0, 3, a.shape)
    else: a += g.normal(0, 1.2, a.shape)
    if how == 'quilt': d = np.abs(np.mgrid[0:size, 0:size][0] / size * 4 % 1 - .5) * 2; a *= 1.08 - .5 * np.clip((d - .8) / .2, 0, 1) ** 2 - .10 * np.clip((d - .4) / .6, 0, 1) + .05 * np.sin(x * 9 + 3 * np.sin(x * 4)) * np.clip((d - .55) / .45, 0, 1)
    return np.repeat(np.clip(a, 0, 255)[..., None], 3, 2)

def strands(shape):
    """Fine light and dark hairs running up the picture, for styles whose own picture has none."""
    H, W = shape; g = np.random.default_rng(12); out_ = np.zeros(shape)
    for n, k in ((420, .30), (150, .26), (48, .16)): z = g.normal(0, 1, (7, n)); out_ += k * np.asarray(Image.fromarray(z.astype(np.float32)).resize((W, H), Image.BICUBIC))
    return np.exp(out_ * .36)
def item(args):
    id, (path, kind, logos, *opt) = args; opt = opt[0] if opt else {}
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
    for k in 'xyz':  # some files give the same thing as a 'shear': two points, and where they were on the maker's body
        h = meta.get(f'l_shear_{k}') or meta.get(f'shear_{k}')
        if k + '_scale' not in meta and h: meta[k + '_scale'] = [h[0], h[1], str(abs(float(h[2]) - float(h[3])))]
    lic = re.search(r'(?:license|CC)[^\n]*', head); free = re.search(r'CC-?0', head); by = re.search(r'CC[ _-]*BY(?![ _-]*N)', head, re.I)
    if not (free or by) or re.search(r'AGPL', lic and lic[0] or ''): raise SystemExit(f'{id}: header is neither CC0 nor CC BY: {lic and lic[0]}')
    v, vt, faces = read_obj(f"{path}/{meta['obj_file'][0]}"); r, t, tr = render_mesh([f for _, f in faces], len(v))
    for u0, v0, u1, v1 in [PANELS[k] for k in opt.get('drop', '').split()]:
        c = vt[t][tr.reshape(-1, 3)].mean(1); tr = tr.reshape(-1, 3)[~((c[:, 0] > u0) & (c[:, 0] < u1) & (1 - c[:, 1] > v0) & (1 - c[:, 1] < v1))].ravel()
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
    if id == 'polo':  # its buttons point at an empty, black part of the picture, and there is a hole behind the top one
        dark = np.asarray(Image.open(os.path.join(path, os.path.basename(mhmat(path)['diffuseTexture']))).convert('L')).astype(float); H, W_ = dark.shape; look = lambda q: dark[np.clip(((1 - q[:, 1]) * H).astype(int), 0, H - 1), np.clip((q[:, 0] * W_).astype(int), 0, W_ - 1)]; T_ = tr.reshape(-1, 3); mid = vt[t][T_].mean(1); lum = look(mid); bad = np.unique(T_[lum < 12]); good = mid[np.argsort(np.abs(lum - np.median(lum)))[0]]; vt = np.concatenate([vt, good[None]]); t = t.copy(); t[bad] = len(vt) - 1
        E_ = defaultdict(int); [E_.__setitem__((r[q[i]], r[q[(i + 1) % 3]]), 1) for q in T_ for i in range(3)]; nxt = {b: a for a, b in E_ if (b, a) not in E_}  # free edges, turned round
        for s0 in list(nxt):
            loop = [s0]
            while nxt.get(loop[-1], s0) != s0 and len(loop) < 5: loop.append(nxt[loop[-1]])
            if len(loop) == 4 and s0 == min(loop) and nxt.get(loop[-1]) == s0: n_ = len(r); r = np.r_[r, loop]; t = np.r_[t, [len(vt) - 1] * 4]; tr = np.r_[tr, n_, n_ + 1, n_ + 2, n_, n_ + 2, n_ + 3]
    sc = [abs(BV[int(meta[k][0]), a] - BV[int(meta[k][1]), a]) / float(meta[k][2]) if k in meta else 1 for a, k in enumerate(('x_scale', 'y_scale', 'z_scale'))]
    if kind == 'coat':  # the jacket was made with deep creases in the back and a seam that doesn't meet, which fold over when someone bends: iron it
        body = (canon[idx] * bar[..., None]).sum(1); gv = body + off * sc * .1; T_ = r[tr].reshape(-1, 3); ed = np.sort(np.concatenate([T_[:, [0, 1]], T_[:, [1, 2]], T_[:, [2, 0]]]), 1); ue, cn = np.unique(ed, axis=0, return_counts=True)
        rim = np.unique(ue[cn == 1]); S_ = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mask = S_(.07, .0, gv[:, 2]) * S_(.25, .18, np.abs(gv[:, 0])) * S_(.70, .80, gv[:, 1]) * S_(1.41, 1.34, gv[:, 1])
        he = {(int(q[a]), int(q[(a + 1) % 3])) for q in T_ for a in range(3) if q[a] != q[(a + 1) % 3]}; nxt = {b: a for a, b in he if (b, a) not in he}; done = set()
        for s0 in list(nxt):  # slits in the back are closed with a patch
            loop = [s0]
            while nxt.get(loop[-1], s0) != s0 and len(loop) < 60 and nxt[loop[-1]] not in loop: loop.append(nxt[loop[-1]])
            if s0 in done or nxt.get(loop[-1]) != s0: continue
            done |= set(loop); print('open edge', len(loop), gv[loop].min(0).round(2), gv[loop].max(0).round(2), mask[loop].min().round(2), flush=True)
            c_ = gv[loop].mean(0); w_ = np.ptp(gv[loop], axis=0); pocket = .04 < abs(c_[0]) < .24 and c_[2] > .03 and .78 < c_[1] < 1.36 and w_[0] < .25 and w_[1] < .28 and len(loop) < 60  # the coat has nothing behind its pockets
            if (mask[loop].min() > .05 and len(loop) < 30) or pocket:
                n_ = len(r); r = np.r_[r, loop]; t = np.r_[t, [t[np.where(r[:n_] == loop[0])[0][0]]] * len(loop)]; a, b = 0, len(loop) - 1
                while b - a > 1: tr = np.r_[tr, n_ + b, n_ + a, n_ + a + 1]; a += 1; tr = np.r_[tr, *([n_ + b, n_ + a, n_ + b - 1] if b - a > 1 else [])].astype(int); b -= 1
        T_ = r[tr].reshape(-1, 3); ed = np.sort(np.concatenate([T_[:, [0, 1]], T_[:, [1, 2]], T_[:, [2, 0]]]), 1); ue = np.unique(ed, axis=0); ue = ue[ue[:, 0] != ue[:, 1]]; A_ = np.r_[ue[:, 0], ue[:, 1]]; B_ = np.r_[ue[:, 1], ue[:, 0]]; deg = np.maximum(np.bincount(A_, minlength=len(v)), 1)[:, None]
        for _ in range(24):
            m_ = np.zeros_like(gv); np.add.at(m_, A_, gv[B_]); gv += (.6 * mask)[:, None] * (m_ / deg - gv) * (np.bincount(A_, minlength=len(v)) > 0)[:, None]
        off = (gv - body) / np.array(sc) / .1
    if opt.get('tris') and len(tr) // 3 > opt['tris']:
        import ctypes as ct, meshoptimizer as mo; from meshoptimizer._loader import lib; q_, z_ = ct.c_void_p, ct.c_size_t
        lib.meshopt_simplifyWithAttributes.argtypes = [q_, q_, z_, q_, z_, z_, q_, z_, q_, z_, q_, z_, ct.c_float, ct.c_uint, q_]; lib.meshopt_simplifyWithAttributes.restype = z_  # the package leaves these out
        q = ((canon[idx] * bar[..., None]).sum(1) + off * (np.array(sc) if kind == 'coat' else 1) * .1)[r].astype(np.float32); at = np.column_stack([vt[t], vnormals(q, tr)]).astype(np.float32); d = np.zeros(len(tr), np.uint32)
        n = mo.simplify_with_attributes(d, tr.astype(np.uint32), q, at, np.array([.4, .4, .15, .15, .15], np.float32), target_index_count=opt['tris'] * 3, target_error=.03, options=0); tr = d[:n[0] if isinstance(n, tuple) else n].astype(int)
        used = np.unique(tr); m = np.zeros(len(r), int); m[used] = np.arange(len(used)); tr = m[tr]; r, t = r[used], t[used]
    root = np.array([find(i) for i in range(len(v))]); cy = (canon[idx, 1] * bar).sum(1); part = np.zeros(len(v), int)
    for c in np.unique(root): part[root == c] = 1 if (kind == 'bottom' or (kind == 'suit' and cy[root == c].mean() < 0.92)) else 0
    if opt.get('strips'):
        u0, v0, u1, v1 = PANELS['strips']; k = vt[t]; q = np.where((k[:, 0] > u0) & (k[:, 0] < u1) & (1 - k[:, 1] > v0) & (1 - k[:, 1] < v1))[0]  # reflective strips take their own colour, so they get their own points
        z = r[q]; new, at = np.unique(z, return_inverse=True); r = r.copy(); r[q] = len(v) + at; idx, bar, off, part = [np.concatenate([a, a[new]]) for a in (idx, bar, off, part)]; part[len(v):] = 1; v = np.concatenate([v, v[new]])
    if id == 'overalls': part[:] = (np.array([1 if n else 0 for n in part]))
    if opt.get('plain'):  # new texture places: cloth of one weave everywhere, or rows of quilting across the body and down the arms
        sc = [abs(BV[int(meta[k][0]), a] - BV[int(meta[k][1]), a]) / float(meta[k][2]) for a, k in enumerate(('x_scale', 'y_scale', 'z_scale'))]; r, t, tr, vt = remap((canon[idx] * bar[..., None]).sum(1) + off * sc * .1, r, tr)
    if kind == 'glasses' and id in LENS: n_ = np.bincount(root, minlength=len(v)); tr = tr.reshape(-1, 3); tr = tr[~np.isin(n_[root[r[tr[:, 0]]]], LENS[id])].ravel()  # clear lenses, so the eyes behind them can be seen
    p = Pack(); p.add('rv', r, '<u2'); p.add('uv', vt[t], '<f4'); p.add('tri', tr, '<u2'); p.add('bi', idx, '<u2'); p.add('bb', bar, '<f4'); p.add('bo', off, '<f4'); p.add('part', part, '|u1'); 
    if kind in DRESS:
        sc = [abs(BV[int(meta[k][0]), a] - BV[int(meta[k][1]), a]) / float(meta[k][2]) for a, k in enumerate(('x_scale', 'y_scale', 'z_scale'))]
        gv = (canon[idx] * bar[..., None]).sum(1) + off * sc * .1
        p.add('cover', cover(gv, r[tr].reshape(-1, 3), [d for d in dele if d < NB], .014 if 'skirt' in id else .14 if id == 'hoodie' else .09 if kind in ('coat', 'hat') else .05), '|u1')
    e = {'kind': kind, 'dir': p.save(id), 'nv': len(v), **({} if free else {'by': os.path.basename(path)}), 'tris': len(tr) // 3, 'scale': [[int(meta[k][0]), int(meta[k][1]), float(meta[k][2])] if k in meta else [0, 0, 0] for k in ('x_scale', 'y_scale', 'z_scale')], 'author': re.findall(r'author (.+)', head)[:1] or ['MakeHuman team']}
    m = mhmat(path); f = m.get('diffuseTexture'); f = f and os.path.join(path, os.path.basename(f))
    if kind == 'eyes': return id, e
    if f and os.path.exists(f):
        im = (Image.new('RGB', (8, 8)) if opt.get('plain') else Image.open(f)).convert('RGBA'); alpha = kind in ('hair', 'beard', 'brow', 'lash', 'glasses') or id == 'teeth'
        S = {'hair': 1024, 'beard': 512, 'brow': 512, 'lash': 256, 'teeth': 512, 'glasses': 256, 'suit': 2048}.get(kind, 1024)
        if kind in DRESS:
            a = np.asarray(im.convert('RGB')).astype(float); H, W_ = a.shape[:2]
            if opt.get('plain'): e['mean'] = [[178, 178, 178], [178, 178, 178] if opt.get('strips') else None]; e['map'] = f"cloth_{opt['plain']}.jpg"; return id, e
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
            if kind in ('hair', 'beard'):  # only light and dark strands are kept, evenly strong in every style: the colour is given in the game
                a = np.asarray(im).astype(float); w = a[..., 3] / 255; l = a[..., :3] @ [.2126, .7152, .0722] + 4; m_ = (l * w).sum() / max(1, w.sum()); z = np.log(l / m_); sd = np.sqrt((z ** 2 * w).sum() / max(1, w.sum())); l = 112 * np.exp(np.clip(z * np.clip(.34 / max(sd, .02), .5, 4), -1.6, .75)); l = np.clip(l * strands(l.shape), 0, 255) if id == 'tousled' else l; im = Image.fromarray(np.dstack([l, l, l, a[..., 3]]).clip(0, 255).astype('uint8'), 'RGBA'); S = min(S, 1024 if id in ('ponytail01',) else 512 if id in ('cornrows', 'puffs', 'braid_bun') else 640)
            a = np.asarray(im).astype(float); w = a[..., 3:] / 255; e['mean'] = [((a[..., :3] * w).sum((0, 1)) / max(1, w.sum())).round(1).tolist(), None]
        e['map'] = jpg(im, id, S, 80, alpha)
    n = m.get('normalmapTexture') or m.get('bumpmapTexture'); n = n and os.path.join(path, os.path.basename(n))
    if n and os.path.exists(n) and kind in DRESS and not opt.get('plain'): e['normal' if 'normalmapTexture' in m else 'bump'] = jpg(Image.open(n), id + '_n', 1024, 80)
    return id, e

# ---------------------------------------------------------------- head coverings and scarves modelled here (CC0, like the rest)
BT = rv[tri].reshape(-1, 3); BN = vnormals(canon[:NB], BT)
def out(o, d, most=9):
    """How far the body reaches from o along d."""
    A, u, v = canon[BT[:, 0]], canon[BT[:, 1]] - canon[BT[:, 0]], canon[BT[:, 2]] - canon[BT[:, 0]]; h = np.cross(d, v); det = (u * h).sum(1); f = 1 / np.where(np.abs(det) > 1e-12, det, 1e9); s_ = o - A
    a = f * (s_ * h).sum(1); q = np.cross(s_, u); b = f * (q @ d); t = f * (v * q).sum(1); ok = (a >= -1e-6) & (b >= -1e-6) & (a + b <= 1 + 1e-6) & (t > 0) & (t < most); return t[ok].max() if ok.any() else np.nan

def grid(P, UV, wrap=False):
    """A sheet of points as vertices, texture places and triangles."""
    n, m = P.shape[:2]; T = []
    for i in range(n - 1):
        for j in range(m - 1): a = i * m + j; T += [a, a + m, a + 1, a + 1, a + m, a + m + 1]
    return P.reshape(-1, 3), UV.reshape(-1, 2), np.array(T)

HC = np.array([0, 1.585, .045])  # the middle of the head
def dome(rim, off, n=20, m=49, tip=0.):
    """A cap over the head. rim(a): how far down it comes on each side, as an angle from the top; a = 0 is the front. off(a, k): how far it stands off, k = 0 at the top, 1 at the rim."""
    P, U = np.zeros((n, m, 3)), np.zeros((n, m, 2)); ct, st = np.cos(tip), np.sin(tip)
    for j in range(m):
        a = 2 * np.pi * j / (m - 1)
        for i in range(n):
            k = i / (n - 1); th = max(1e-3, k * rim(a)); d = np.array([np.sin(th) * np.sin(a), np.cos(th), np.sin(th) * np.cos(a)]); d = np.array([d[0], d[1] * ct + d[2] * st, d[2] * ct - d[1] * st])
            P[i, j] = HC + d * (out(HC, d) + off(a, k)); U[i, j] = [j / (m - 1), 1 - k]
    P[:, -1] = P[:, 0]; return P, U
def smooth(P, times=2):
    for _ in range(times):
        Q = np.concatenate([P[:, -2:-1], P, P[:, 1:2]], 1); P = P.copy(); P[1:-1] = .5 * P[1:-1] + .125 * (P[:-2] + P[2:] + Q[1:-1, :-2] + Q[1:-1, 2:])
    return P
deg = np.pi / 180
def kippah():
    P, U = dome(lambda a: 37 * deg, lambda a, k: .0135 - .004 * k ** 6, 9, 41, -24 * deg); return grid(smooth(P), U)
ROUND = np.array([.086, .140, .108])  # half the size of a smooth head
def reach(d, r, p=2.5): return (np.abs(d / r) ** p).sum() ** (-1 / p)  # a rounded box: fuller than an egg, as cloth and helmets are
def oval(rim, off, n, m, tall=1.):
    P, U = np.zeros((n, m, 3)), np.zeros((n, m, 2)); c = HC + [0, -.004, -.006]
    for j in range(m):
        a = 2 * np.pi * j / (m - 1)
        for i in range(n): k = i / (n - 1); th = max(1e-3, k * rim(a)); d = np.array([np.sin(th) * np.sin(a), np.cos(th), np.sin(th) * np.cos(a)]); P[i, j] = c + d * (reach(d, ROUND * [1, tall, 1]) + off(a, k)); U[i, j] = [j / (m - 1), 1 - k]
    P[:, -1] = P[:, 0]; return P, U
def turban():
    """Long cloth wound in flat layers that cross above the forehead."""
    def off(a, k):
        side, front = abs(np.sin(a)), max(0, np.cos(a)); h = 1 - k; body = .009 + .025 * min(1, h * 2.6) ** .75 + .012 * side * np.sin(np.pi * min(1, h * 1.3)) + .012 * front * np.exp(-((h - .42) / .22) ** 2)
        w = (h * 6.5 - (1.9 * side if np.cos(a) > 0 else 1.9 - .5 * (1 - side))) % 1; return body + .0055 * (w ** .6) * min(1, h * 9) * min(1, k * 4)
    P, U = oval(lambda a: (80 + 20 * np.sin(a) ** 2 + 26 * max(0, -np.cos(a)) ** 1.5) * deg, off, 44, 73); return grid(P, U * [4, 1])
def hard_hat():
    P, U = oval(lambda a: (82 + 9 * (1 - np.cos(a)) / 2) * deg, lambda a, k: .024 + .010 * (1 - k ** 2) + .005 * (k < .8) * np.exp(-((np.sin(a) * np.sin(k * 1.45) * .11) / .012) ** 4), 24, 73, .86); last = P[-1]; c = last.mean(0); rows = [P]
    for w, dy in ((.5, 0), (1, -.003), (1.03, -.007), (.4, -.006)):
        d = last - c; d[:, 1] = 0; d /= np.linalg.norm(d, axis=1, keepdims=True); f = np.clip(d[:, 2], 0, 1); rows.append((last + d * (.009 + .032 * f ** 3)[:, None] * w + [0, 1, 0] * (dy - .010 * f ** 2 * w)[:, None])[None])
    P = np.concatenate(rows); return grid(P, np.concatenate([U, np.repeat(U[-1:], 4, 0)]))
def scarf():
    """Twice around the neck, ends tucked in."""
    V, U, T, base = [], [], [], 0; M = 73
    for y, r0, tilt, ph, fat in ((1.372, .034, .030, 0, 1.15), (1.408, .022, .020, .9, 1)):
        P, W = np.zeros((13, M, 3)), np.zeros((13, M, 2))
        for j in range(M):
            a = 2 * np.pi * j / (M - 1); d = np.array([np.sin(a), 0, np.cos(a)]); o = np.array([0, y + .012 - tilt * np.cos(a), .012]); R = .006 + min(.090 if y < 1.4 else .078, out(np.array([0, 1.41 - .02 * np.cos(a), .012]), d)) + r0 + .004 * np.sin(5 * a + ph)
            for i in range(13): b = 2 * np.pi * i / 12; P[i, j] = o + d * (R + .019 * fat * np.cos(b) * (1 + .22 * np.sin(7 * a + 3 * b))) + [0, .030 * fat * np.sin(b) * (1 + .12 * np.sin(4 * a + ph)), 0]; W[i, j] = [j / (M - 1) * 3, i / 12 * .5]
        P[:, -1] = P[:, 0]; g = grid(P, W); V.append(g[0]); U.append(g[1]); T.append(g[2] + base); base += len(g[0])
    return np.concatenate(V), np.concatenate(U), np.concatenate(T)
def headscarf():
    """A hijab: close around the face, over the hair, then loose folds around the neck and onto the shoulders."""
    n, m = 20, 61; P, W = np.zeros((n, m, 3)), np.zeros((n, m, 2)); c = np.array([0, 1.545, .035])
    for j in range(m):
        a = 2 * np.pi * j / (m - 1); up = np.cos(a); x, y = np.sin(a) * .069, (.074 if up > 0 else .112) * up  # the opening, seen from the front
        z = out(np.array([x * .97, c[1] + y * (.95 if up > 0 else .97), 0]), np.array([0, 0, 1.])); z = .05 if np.isnan(z) else z; e = np.array([x, c[1] + y, max(.045, z) + .004]) - c; t0 = np.arccos(e[2] / np.linalg.norm(e))
        for i in range(n):
            k = i / (n - 1); t = t0 + (np.pi - t0) * k; d = np.array([np.sin(t) * np.sin(a), np.sin(t) * np.cos(a), np.cos(t)]); q = d.copy(); R = reach(q, np.array([.086, .146 if up > 0 else .130, .110])) + .010 + .003 * np.sin(6 * a + 9 * k) * k; b = min(1, k * 4.5); P[i, j] = c + d * (np.linalg.norm(e) * (1 - b) + R * b); W[i, j] = [j / (m - 1) * 3, k * 1.5]
    P[:, -1] = P[:, 0]; A = grid(P, W); n = 17; Q, X = np.zeros((n, m, 3)), np.zeros((n, m, 2))
    for j in range(m):
        a = 2 * np.pi * j / (m - 1); s_, c_ = np.sin(a), np.cos(a)
        for i in range(n):
            k = i / (n - 1); rx, rz = .070 + .115 * k ** 1.1, (.088 + .062 * k) if c_ > 0 else (.074 + .055 * k); fold = .006 * np.sin(k * 21 + 2.2 * np.cos(a - .5)) * (1 - .4 * k) + .003 * np.sin(9 * a) * k
            x, z = s_ * (rx + fold), .022 + c_ * (rz + fold); y = 1.462 - .185 * k - .015 * c_ * k; o = np.array([x, 1.1, z]); hh = out(o, np.array([0, 1., 0]), .32) if abs(x) > .062 else np.nan
            y = y if np.isnan(hh) else max(y, 1.1 + hh + .016); zz = out(np.array([np.clip(x, -.1, .1), y, .0]), np.array([0, 0, np.sign(c_) or 1.])) if y < 1.40 else np.nan
            if not np.isnan(zz) and abs(c_) > .35: z = np.sign(c_) * max(abs(z), zz + .016 + abs(fold))
            Q[i, j] = [x, y, z]; X[i, j] = [j / (m - 1) * 3, k]
    Q = smooth(Q, 3); Q[:, -1] = Q[:, 0]; B = grid(Q, X); return joined(A, B)
def straps(low=1.432):
    """Two flat straps from above the ears to a buckle under the chin."""
    V, U, T, base = [], [], [], 0
    for m in (1, -1):
        path = [np.array([m * .0, low - .004, .098]), np.array([m * .030, low + .004, .088]), np.array([m * .058, 1.468, .066]), np.array([m * .074, 1.52, .052]), np.array([m * .082, 1.575, .046]), np.array([m * .084, 1.62, .044])]
        P, W = np.zeros((26, 3, 3)), np.zeros((26, 3, 2))
        for i in range(26):
            t = i / 25 * 5; k = min(4, int(t)); q = path[k] + (path[k + 1] - path[k]) * (t - k); o = np.array([0, q[1] + (.02 if q[1] < 1.45 else 0), .035]); d = q - o; d /= np.linalg.norm(d); h = out(o, d); q = o + d * ((h if h < .13 else np.linalg.norm(q - o)) + .0045)
            for j in range(3): P[i, j] = q + np.array([0, 0, (j - 1) * .0085]) if q[1] > 1.46 else q + np.array([0, (j - 1) * .002, (j - 1) * .0085]); W[i, j] = [.5, .001 + .004 * j]
        g = grid(P, W); V.append(g[0]); U.append(g[1]); T.append(g[2] + base); base += len(g[0])
    return np.concatenate(V), np.concatenate(U), np.concatenate(T)
def joined(A, B): return np.concatenate([A[0], B[0]]), np.concatenate([A[1], B[1]]), np.concatenate([A[2], B[2] + len(A[0])]), np.r_[np.zeros(len(A[0]), int), np.ones(len(B[0]), int)]
def lip(P, U, w=.007):
    """Turn the edge of a shell inward, so it looks thick."""
    c = HC + [0, -.02, 0]; e = P[-1]; return np.concatenate([P, (e + (c - e) * w / .1)[None], (e + (c - e) * w * 2.2 / .1 + [0, .006, 0])[None]]), np.concatenate([U, U[-1:], U[-1:]])
CRACK = lambda k: .62 + .10 * np.sin(k * 9) + .035 * np.sin(k * 31)  # where a crack runs, as an angle from the front
def bike(cracked=False):
    def off(a, k): ribs = .5 + .5 * np.cos(5 * np.arcsin(np.clip(np.sin(a) * np.sin(max(k, .02) * 1.3), -1, 1)) * 2); return .024 + .008 * (1 - k ** 3) + .006 * ribs * np.sin(np.pi * min(1, k * 1.05)) + .010 * max(0, -np.cos(a)) * k + (.0075 * min(1, k * 2.4) if cracked and CRACK(k) < (a if a < np.pi else a - 2 * np.pi) < 1.9 else 0)
    P, U = oval(lambda a: (70 + 13 * np.sin(a) ** 2 + 22 * max(0, -np.cos(a))) * deg, off, 26, 97, .90); P, U = lip(P, U); return joined(grid(P, U), straps())
def split(a, k, on): return .0075 * min(1, k * 2.4) if on and CRACK(k) < (a if a < np.pi else a - 2 * np.pi) < 1.9 else 0  # one side of a crack stands a little proud
def open_helmet(cracked=False):
    P, U = oval(lambda a: (64 + 42 * min(1, (1 - np.cos(a)) * 1.15) + 10 * max(0, -np.cos(a))) * deg, lambda a, k: .030 + .004 * (1 - k) + split(a, k, cracked), 26, 97, .92); P, U = lip(P, U); return joined(grid(P, U), straps())
def hockey(cracked=False):
    def off(a, k): s_ = abs(np.sin(a)) * np.sin(min(1.5, k * 1.6)); return .019 + .006 * (1 - k ** 2) + .0045 * (np.cos(s_ * 11) > .1) * (k > .12) + .006 * (np.cos(a) < 0) * (k > .3) + split(a, k, cracked)
    P, U = oval(lambda a: (72 + 30 * min(1, (1 - np.cos(a)) * 1.2) + 8 * max(0, -np.cos(a))) * deg, off, 30, 97, .90); P, U = lip(P, U, .005); return joined(grid(P, U), straps())
WIN = (79, 115, 66)  # the opening of a full-face helmet: from, to (degrees down from the top) and how far to each side
def full(kind, cracked=False):
    rows = np.r_[np.linspace(0, WIN[0], 13), np.linspace(WIN[0], WIN[1], 7)[1:]]; cols = np.r_[np.linspace(-WIN[2], WIN[2], 23), np.linspace(WIN[2], 360 - WIN[2], 45)[1:]]; c = HC + [0, -.004, -.004]
    if kind != 'shell': lo, hi = (WIN[0] - 3, WIN[1] + 2) if kind == 'visor' else (WIN[0] - 47, WIN[1] - 45); rows = np.linspace(lo, hi, 9); cols = np.linspace(-WIN[2] - 5, WIN[2] + 5, 27)
    else: rows = np.r_[rows, -np.linspace(0, 1, 10)[1:]]
    P, U = np.zeros((len(rows), len(cols), 3)), np.zeros((len(rows), len(cols), 2))
    for j, A in enumerate(cols):
        a = A * deg; rim = 124 + 17 * max(0, np.cos(a)) ** 2 - 4 * np.sin(a) ** 2
        for i, t in enumerate(rows):
            th = (t if t >= 0 and not (t == 0 and i > 18) else WIN[1] + (rim - WIN[1]) * -t) * deg; d = np.array([np.sin(th) * np.sin(a), np.cos(th), np.sin(th) * np.cos(a)]); f = max(0, np.cos(a)); chin = f ** 2 * np.clip((th / deg - 106) / 18, 0, 1)
            P[i, j] = c + d * (reach(d, ROUND * [1, .92, 1]) + .034 + .030 * chin - (.012 * f * np.sin(np.clip((th / deg - 76) / 42, 0, 1) * np.pi) if kind == 'shell' else 0) + {'shell': split(a % (2 * np.pi), th / 2.6, cracked and th / deg < WIN[0] + 1), 'visor': .001, 'up': .010}[kind]); U[i, j] = [(A + 180) / 360, 1 - th / 2.6]
    if kind != 'shell': return grid(P, U)
    V, W, T = grid(*lip(P, U)); m = len(cols); i, j = np.divmod(T.reshape(-1, 3).min(1), m); return V, W, T.reshape(-1, 3)[~((i >= 12) & (i < 18) & (j < 22))].ravel()
def bike_cloth(cracked, size=512):
    y, x = np.mgrid[0:size, 0:size] / size; k = 1 - y[::-1]; k = y; a = x * 2 * np.pi; g = np.random.default_rng(6).normal(0, 2, (size, size)); s_ = np.sin(a) * np.sin(np.maximum(k, .02) * 1.3); b = np.arcsin(np.clip(s_, -1, 1)); lane = np.abs(((b * 5 / np.pi * 1.0 + .5) % 1) - .5) * 2
    row = (k * 3.3 + .35 * (np.cos(a) > 0)) % 1; vent = (lane < .52) & (np.abs(row - .5) < .33 - .25 * lane ** 2) & (k > .16) & (k < .93); l = np.where(vent, 26., 205.) + g; l = np.where(k > .955, 40., l)
    if cracked: w = np.where(a > np.pi, a - 2 * np.pi, a); d = np.abs(w - CRACK(k)) * np.sin(np.maximum(k, .05) * 1.4); l = np.where((d < .050 + .016 * np.sin(k * 47)) & (k > .1), 252., l); l = np.where((d < .030 + .016 * np.sin(k * 60)) & (k > .1), 14., l); l = np.where((np.abs(w - CRACK(k) - .5 * (k - .45)) * np.sin(np.maximum(k, .05) * 1.4) < .012) & (k > .45), 24., l); l = np.where((d < .10) & (d > .05) & (g > 1.2) & (k > .1), 120., l)
    return np.repeat(np.clip(l, 0, 255)[..., None], 3, 2)
def helmet_cloth(how, size=512):
    """Smooth painted shells, with a crack or a hockey helmet's vents and seam drawn on."""
    y, x = np.mgrid[0:size, 0:size] / size; a = x * 2 * np.pi if 'full' not in how else x * 2 * np.pi - np.pi; a = np.where(a > np.pi, a - 2 * np.pi, a); k = y; g = np.random.default_rng(8).normal(0, 1.5, (size, size)); l = 178 + g; n = np.sin(np.maximum(k, .05) * 1.5)
    if 'hockey' in how: b = np.abs(a); l = np.where(np.abs(b - 1.62) * n < .012, 60., l); [l := np.where((np.abs(b - c) * n < .075) & (np.abs(k - q) < .022), 24., l) for c, q in ((.35, .45), (.35, .62), (.95, .52), (2.3, .45), (2.3, .62), (2.85, .52))]; l = np.where(((b - 1.55) * n) ** 2 + ((k - .84) * 1.6) ** 2 < .0065, 20., l)
    if 'cracked' in how: d = np.abs(a - CRACK(k)) * n; e = np.abs(a - CRACK(k) - .55 * (k - .3)) * n; f = np.abs(a - CRACK(k) + .7 * (k - .38)) * n; top = k > .1; l = np.where((d < .10) & (d > .03) & (g > .9) & top, 235., l); l = np.where((d < .040 + .014 * np.sin(k * 47)) & top, 252., l); l = np.where((d < .022 + .012 * np.sin(k * 60)) & top, 12., l); l = np.where(((e < .009) & (k > .3)) | ((f < .009) & (k > .38)), 22., l)
    return np.repeat(np.clip(l, 0, 255)[..., None], 3, 2)
def low_collar():
    """A short padded collar for coats on people who are being examined: it leaves the whole neck in view."""
    M = 65; P, W = np.zeros((15, M, 3)), np.zeros((15, M, 2))
    for j in range(M):
        a = (7 + 346 * j / (M - 1)) * deg; d = np.array([np.sin(a), 0, np.cos(a)]); f = max(0, np.cos(a)); y = 1.374 - .022 * f + .012 * max(0, -np.cos(a)) + .016 * np.sin(a) ** 2; R = min(.112, out(np.array([0, 1.405, .010]), d)) + .027 + .004 * f + .014 * np.sin(a) ** 4; o = np.array([0, y, .010]) + d * R; e = min(1, (j + 1) / 3, (M - j) / 3) ** .5
        for i in range(15): b = 2 * np.pi * i / 14; t, h = .0085 * np.cos(b) * e, .021 * np.sin(b) * e; P[i, j] = o + d * (t - h * .42) + np.array([0, h * .9 + t * .3, 0]); W[i, j] = [j / (M - 1) * 2, i / 14 * .25]
    return grid(P, W)
def scarf_open():
    """The same scarf let down: resting on the shoulders and gathered behind the neck, open in front."""
    n, m = 17, 61; Q, X = np.zeros((n, m, 3)), np.zeros((n, m, 2))
    for j in range(m):
        a = (58 + 244 * j / (m - 1)) * deg; s_, c_ = np.sin(a), np.cos(a); back = max(0, -c_)
        for i in range(n):
            k = i / (n - 1); rx, rz = .078 + .105 * k ** 1.1, .080 + .060 * k; fold = .007 * np.sin(k * 24 + 3 * a) * (1 - .3 * k); x, z = s_ * (rx + fold), .012 + c_ * (rz + fold) - .018 * back * np.sin(np.pi * k); y = 1.408 + .035 * back - .135 * k; o = np.array([x, 1.1, z]); h = out(o, np.array([0, 1., 0]), .32) if abs(x) > .055 else np.nan
            y = y if np.isnan(h) else max(y, 1.1 + h + .028); zz = out(np.array([np.clip(x, -.1, .1), y, 0]), np.array([0, 0, np.sign(c_) or 1.])) if y < 1.40 else np.nan
            if not np.isnan(zz) and abs(c_) > .35: z = np.sign(c_) * max(abs(z), zz + .027 + abs(fold))
            Q[i, j] = [x, y, z]; X[i, j] = [j / (m - 1) * 3, k]
    for _ in range(4):
        E_ = np.concatenate([Q[:, :1], Q, Q[:, -1:]], 1); Z = Q.copy(); Z[1:-1] = .4 * Q[1:-1] + .15 * (Q[:-2] + Q[2:] + E_[1:-1, :-2] + E_[1:-1, 2:]); Q = np.maximum(Z, np.where([False, True, False], Q, -9))  # never lower than it was, or it sinks into the shoulders
    return grid(Q, X)

def vest():
    """A safety vest: the trunk's own surface, trimmed to a V neck and wide arm holes, standing off the shirt."""
    P = canon[:NB]; keep = [t for t in BT if P[t, 1].min() > .88 and P[t, 1].max() < 1.46 and np.abs(P[t, 0]).max() < .24]; polys = [P[t] for t in keep]; nor = [BN[t] for t in keep]
    cuts = [lambda p: .160 + .20 * max(0, 1.20 - p[1]) * .6 - abs(p[0]), lambda p: p[1] - .925, lambda p: (abs(p[0]) - .006 - .36 * max(0, p[1] - 1.17)) if p[2] > .02 else (1.385 - p[1] if abs(p[0]) < .085 else 1), lambda p: 1.41 - p[1]]
    for f in cuts:
        A, B = [], []
        for q, n in zip(polys, nor):
            h = [f(p) for p in q]; Q, M = [], []
            for i in range(len(q)):
                j = (i + 1) % len(q)
                if h[i] >= 0: Q.append(q[i]); M.append(n[i])
                if (h[i] >= 0) != (h[j] >= 0): k = h[i] / (h[i] - h[j]); Q.append(q[i] + (q[j] - q[i]) * k); M.append(n[i] + (n[j] - n[i]) * k)
            if len(Q) > 2: A.append(Q); B.append(M)
        polys, nor = A, B
    at, V, N, T = {}, [], [], []
    for q, n in zip(polys, nor):
        ids = []
        for p, m in zip(q, n):
            key = tuple(np.round(p, 5))
            if key not in at: at[key] = len(V); V.append(p); N.append(m)
            ids.append(at[key])
        for i in range(1, len(ids) - 1):
            if len({ids[0], ids[i], ids[i + 1]}) == 3: T += [ids[0], ids[i], ids[i + 1]]
    V, N, T = np.array(V), np.array(N), np.array(T); N = N / np.linalg.norm(N, axis=1, keepdims=True); O = V; V = V + N * .030; W = np.zeros((len(V), 1)); E = np.concatenate([T.reshape(-1, 3)[:, [0, 1]], T.reshape(-1, 3)[:, [1, 2]], T.reshape(-1, 3)[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); np.add.at(W, E[:, 0], 1)
    key = np.sort(E, 1); u, cnt = np.unique(key, axis=0, return_counts=True); rim = np.unique(u[cnt == 2])  # the free edges stay put
    for _ in range(25):  # cloth hangs straight across hollows
        S_ = np.zeros_like(V); np.add.at(S_, E[:, 0], V[E[:, 1]]); Q = V * .4 + S_ / W * .6; Q[rim] = V[rim]; V = Q + N * np.maximum(0, .023 - ((Q - O) * N).sum(1))[:, None]
    a = np.arctan2(V[:, 0], V[:, 2] - .03) / (2 * np.pi) + .5
    return V, np.column_stack([np.clip(V[:, 0] / .5 + .5, 0, 1) * .5 + np.where(N[:, 2] > 0, 0, .5), (V[:, 1] - .9) / .55]), T
PADS = [(.085, 1.285, .11), (.135, 1.14, .07)]  # where defibrillator pads go (PAD_SPOTS in src/chest.js): bare skin
def bra_body(x, y, z):
    """How far inside a soft full bra, without its straps, a place on the trunk is, in metres: a full front, and a narrow band under the arms and across the back that passes above the lower pad. The backing painted on the skin follows the same numbers."""
    x = np.abs(x); front = np.clip((z - .060) / .05, 0, 1); front = front * front * (3 - 2 * front); deep = np.clip((z - .098) / .030, 0, 1); deep = deep * deep * (3 - 2 * deep)
    top = 1.262 - .024 * front; low = np.maximum(1.203 - .104 * deep, 1.099 + .034 * np.clip((x - .055) / .040, 0, 2) ** 2); h = np.minimum(np.minimum(top - y, y - low), .178 - x)
    for q in PADS[1:]:
        at = canon[((canon[:NB] - q) ** 2).sum(1).argmin()]; d = np.sqrt((x - at[0]) ** 2 + (y - at[1]) ** 2 + (z - at[2]) ** 2) - .060; k = .012; f = np.clip(.5 - .5 * (h - d) / k, 0, 1); h = d * (1 - f) + h * f - k * f * (1 - f)
    return h
def bra_edge(x, y, z):
    """The same with a strap over each shoulder."""
    body = bra_body(x, y, z); strap = np.minimum(.0125 - np.abs(np.abs(x) - .076), np.minimum(y - 1.2, 1.47 - y)); k = .010; h = np.clip(.5 + .5 * (body - strap) / k, 0, 1); return strap * (1 - h) + body * h + k * h * (1 - h)
def brief_edge(leg):
    return lambda x, y, z: np.minimum(np.minimum(.962 - y, y - leg), .235 - np.abs(x))
WEAR = {'f': [('soft_bra', bra_edge), ('briefs', brief_edge(.775))], 'm': [('boxers', brief_edge(.715))]}
def under(edge):
    """Plain underwear, cut from the trunk's own surface and standing a little off it. The game pulls it smooth over each body, as cloth under tension lies."""
    P = canon[:NB]; T = np.array([t for t in BT if P[t, 1].min() > .66 and P[t, 1].max() < 1.5 and np.abs(P[t, 0]).max() < .26]); V, N = list(P), list(BN); mid = {}
    def half(a, b):
        k = (min(a, b), max(a, b))
        if k not in mid: mid[k] = len(V); V.append((V[a] + V[b]) / 2); N.append(N[a] + N[b])
        return mid[k]
    T = [q for a, b, c in T for ab, bc, ca in [(half(a, b), half(b, c), half(c, a))] for q in ((a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca))]; V, N = np.array(V), np.array(N); h = edge(V[:, 0], V[:, 1], V[:, 2]); O, M, F, at, cut = [], [], [], {}, {}
    def old(i):
        if i not in at: at[i] = len(O); O.append(V[i]); M.append(N[i])
        return at[i]
    def new(i, j):
        k = (min(i, j), max(i, j))
        if k not in cut: f = h[i] / (h[i] - h[j]); cut[k] = len(O); O.append(V[i] + (V[j] - V[i]) * f); M.append(N[i] + (N[j] - N[i]) * f)
        return cut[k]
    for q in T:
        ids = []
        for i in range(3):
            a, b = q[i], q[(i + 1) % 3]
            if h[a] >= 0: ids.append(old(a))
            if (h[a] >= 0) != (h[b] >= 0): ids.append(new(a, b))
        for i in range(1, len(ids) - 1): F += [ids[0], ids[i], ids[i + 1]]
    O, M, F = np.array(O), np.array(M), np.array(F); M = M / np.linalg.norm(M, axis=1, keepdims=True); return O + M * .0032, F
def vest_cloth(lime, size=512):
    """Front on the left half, back on the right: silver bands around the body and over the shoulders."""
    y, x = np.mgrid[0:size, 0:size] / size; h = .9 + (1 - y) * .55; ax = np.abs((x % .5) * 2 - .5) * .5; g = np.random.default_rng(4).normal(0, 3, (size, size, 1)); a = np.broadcast_to(np.array([206, 222, 44] if lime else [240, 98, 26]), (size, size, 3)) * (1 + .03 * np.sin(x * size * 1.6) * np.sin(y * size * 1.6))[..., None]
    edge = np.array([240, 98, 26] if lime else [224, 226, 60]); near = lambda d, w: np.abs(d) < w; band = near(h - 1.005, .026) | near(h - 1.125, .026); up = near(ax - .098, .024) & (h > 1.12); wide = near(h - 1.005, .038) | near(h - 1.125, .038) | (near(ax - .098, .036) & (h > 1.12))
    a = np.where(wide[..., None], edge * 1., a); a = np.where((band | up)[..., None], 205 + 12 * np.sin((x + y) * size * .8)[..., None], a); a = np.where((near(ax, .004) & (x < .5))[..., None], 60., a); return np.clip(a + g, 0, 255)
MADE = {'bike_helmet': (bike, 'hat', 'bike'), 'bike_helmet_cracked': (lambda: bike(True), 'hat', 'bike_cracked'), 'open_helmet': (open_helmet, 'hat', 'smooth'), 'open_helmet_cracked': (lambda: open_helmet(True), 'hat', 'helmet_cracked'), 'hockey_helmet': (hockey, 'hat', 'helmet_hockey'), 'hockey_helmet_cracked': (lambda: hockey(True), 'hat', 'helmet_hockey_cracked'), 'full_helmet_cracked': (lambda: full('shell', True), 'hat', 'helmet_full_cracked'), 'full_helmet': (lambda: full('shell'), 'hat', 'smooth'), 'helmet_visor': (lambda: full('visor'), 'visor', 'smooth'), 'helmet_visor_up': (lambda: full('up'), 'visor', 'smooth'), 'low_collar': (low_collar, 'trim', 'smooth'), 'headscarf_open': (scarf_open, 'scarf', 'weave'),
        'vest_orange': (vest, 'coat', 'vest_orange'), 'vest_lime': (vest, 'coat', 'vest_lime'), 'headscarf': (headscarf, 'hat', 'weave'), 'kippah': (kippah, 'hat', 'weave'), 'turban': (turban, 'hat', 'weave'), 'hard_hat': (hard_hat, 'hat', 'smooth'), 'scarf': (scarf, 'scarf', 'knit')}

def make_under(args):
    id, edge = args; V, T = under(edge); idx, bar, off = bind(V); r, t, tr, vt = remap(V, np.arange(len(V)), T); p = Pack(); refs = [(5399, 11998, 0), (791, 881, 1), (962, 5320, 2)]
    for k, a, ty in (('rv', r, '<u2'), ('uv', vt[t], '<f4'), ('tri', tr, '<u2'), ('bi', idx, '<u2'), ('bb', bar, '<f4'), ('bo', off, '<f4'), ('part', np.full(len(V), 0 if id == 'soft_bra' else 1), '|u1')): p.add(k, a, ty)
    return id, {'kind': 'under', 'dir': p.save(id), 'nv': len(V), 'tris': len(tr) // 3, 'scale': [[a, b, round(float(abs(canon[a, k] - canon[b, k])), 5)] for a, b, k in refs], 'author': ['Made here'], 'mean': [[178, 178, 178], [178, 178, 178]], 'map': 'cloth_knit.jpg'}

def bind(V):
    """Tie each point to the three corners of the nearest bit of skin, as MakeHuman's own clothes are."""
    P = canon[:NB]; idx, bar, off = np.zeros((len(V), 3), int), np.zeros((len(V), 3)), np.zeros((len(V), 3)); mid = P[BT].mean(1)
    for i, p in enumerate(V):
        c = np.argpartition(((mid - p) ** 2).sum(1), 40)[:40]; a, b, d = P[BT[c, 0]], P[BT[c, 1]], P[BT[c, 2]]; u, v, w = b - a, d - a, p - a
        uu, uv_, vv, wu, wv = (u * u).sum(1), (u * v).sum(1), (v * v).sum(1), (w * u).sum(1), (w * v).sum(1); D = np.maximum(1e-15, uu * vv - uv_ ** 2); s1, t1 = (vv * wu - uv_ * wv) / D, (uu * wv - uv_ * wu) / D
        B = np.clip(np.column_stack([1 - s1 - t1, s1, t1]), 0, None); B /= B.sum(1, keepdims=True); q = B[:, :1] * a + B[:, 1:2] * b + B[:, 2:] * d; k = ((q - p) ** 2).sum(1).argmin(); idx[i], bar[i], off[i] = BT[c[k]], B[k], p - q[k]
    return idx, bar, off

def make(args):
    id, (f, kind, how) = args; V, UV, T, *part = f(); part = part[0] if part else np.zeros(len(V), int); T = T.reshape(-1, 3); N = vnormals(V, T); mid = V[T[:, 0]] - (HC if kind == 'hat' else [0, 1.4, .02])
    if kind == 'hat' and (N[T[:, 0]] * mid).sum() < 0: T = T[:, ::-1]
    T = T.ravel(); idx, bar, off = bind(V); p = Pack(); refs = [(5399, 11998, 0), (791, 881, 1), (962, 5320, 2)]
    p.add('rv', np.arange(len(V)), '<u2'); p.add('uv', UV, '<f4'); p.add('tri', T, '<u2'); p.add('bi', idx, '<u2'); p.add('bb', bar, '<f4'); p.add('bo', off, '<f4'); p.add('part', part, '|u1'); p.add('cover', cover(V, T.reshape(-1, 3), [], .09), '|u1')
    e = {'kind': kind, 'dir': p.save(id), 'nv': len(V), 'tris': len(T) // 3, 'scale': [[a, b, round(float(abs(canon[a, k] - canon[b, k])), 5)] for a, b, k in refs], 'author': ['Made here'], 'mean': [[178, 178, 178], None]}
    e['map'] = f'cloth_{how}.jpg'
    if part.any() and id != 'headscarf': e['mean'][1] = [178, 178, 178] if 'bike' not in id else [205, 205, 205]
    if id == 'headscarf': e['mean'][1] = [178, 178, 178]
    if 'bike' in how: e['mean'] = [[205, 205, 205], [40, 40, 40]]
    if kind == 'coat': e['kind'] = 'vest'; e['mean'] = [[215, 150, 60], None]
    return id, e

# ---------------------------------------------------------------- skins, with a backing for the underwear painted on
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
    # The pictures come with short dark hair painted at the temples and over the ears, whatever hair is worn. On dark skin it caught the light and looked grey, like illness. The scalp takes the forehead's colour; the game paints the hair.
    Y, Z = np.nan_to_num(y), np.nan_to_num(z); st = lambda a_, b_, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a_) / (b_ - a_), 0, 1)); line = 1.462 + .155 * st(-.02, .095, Z)
    side = st(.050, .062, np.nan_to_num(x)) * st(.005, .03, Z); w = np.maximum(st(-.045, -.012, Y - line), side * st(1.505, 1.535, Y)) * (1 - st(.105, .122, Z) * (Y < 1.60)) * (1 - ((x > .080) & (Y < 1.585) & (Z < .045) & (Z > -.01))) * (Y > 1.42); w = np.asarray(Image.fromarray((np.nan_to_num(w) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(10))).astype(float)[..., None] / 255
    brow = (Y > 1.585) & (Y < 1.612) & (Z > .125) & (x < .035); tone = np.median(a[brow], 0); low = np.asarray(Image.fromarray(np.clip(a, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(14))).astype(float); a = a * (1 - w) + w * tone * (1 + .3 * np.clip(a / np.maximum(low, 8) - 1, -.5, .5))
    u = np.zeros(x.shape, bool)  # a backing in the garment's own colour, well inside the real underwear (WEAR): nobody is ever bare, even if it failed to load
    for id_, edge in WEAR[sex]: edge = bra_body if id_ == 'soft_bra' else edge; u |= np.nan_to_num(edge(np.nan_to_num(cn[..., 0]), y, z), nan=-1) > .006
    col = {'f': [[34, 36, 42], [30, 52, 58], [38, 48, 78]], 'm': [[34, 38, 46], [44, 48, 54], [34, 48, 72]]}[sex][sum(map(ord, id)) % 3]
    n = np.random.default_rng(3).normal(0, 3.5, (2048, 2048, 1))
    a[u] = (np.array(col) + n)[u]
    face = np.nan_to_num(y, nan=0) > 1.5; fz = np.nan_to_num(z, nan=0) > .13
    return id, {'map': jpg(Image.fromarray(np.clip(a, 0, 255).astype('uint8')), 'skin_' + id, 2048, 80), 'under': col, 'sex': sex, 'age': age, 'ancestry': anc, 'mean': np.median(a[face & fz], 0).round(1).tolist()}

def eye(args):
    k, f = args; return k, jpg(Image.open(f), 'eye_' + k, 512, 84)

if __name__ == '__main__':
    only = sys.argv[2] if len(sys.argv) > 2 else ''
    man = json.load(open(f'{OUT}/people.json')) if only and os.path.exists(f'{OUT}/people.json') else {}
    with ProcessPoolExecutor(4) as ex:
        if not only or 'b' in only.split(':')[0]: man['base'] = base(); man['targets'] = targets()
        for k in ('nylon', 'smooth', 'quilt', 'knit', 'weave'): jpg(Image.fromarray(cloth(k).astype('uint8')), 'cloth_' + k, 512, 78)
        for k in (0, 1): jpg(Image.fromarray(vest_cloth(k).astype('uint8')), 'cloth_vest_' + ('orange', 'lime')[k], 512, 82)
        for k in ('cracked', 'hockey', 'hockey_cracked', 'full_cracked'): jpg(Image.fromarray(helmet_cloth(k).astype('uint8')), 'cloth_helmet_' + k, 512, 82)
        for k in (0, 1): jpg(Image.fromarray(bike_cloth(k).astype('uint8')), 'cloth_bike' + ('', '_cracked')[k], 512, 82)
        some = only.split(':')[1] if ':' in only else ''  # 'i:coat|hat' builds only those items
        if not only or 'i' in only.split(':')[0]:
            new = dict(ex.map(item, [k for k in ITEMS.items() if re.search(some, k[0])])); new.update(map(make, [k for k in MADE.items() if re.search(some, k[0])])); new.update(map(make_under, [k for v in WEAR.values() for k in v if re.search(some, k[0])])); man['items'] = {k: v for k, v in {**(man['items'] if some else {}), **new}.items() if k in ITEMS or k in MADE or k in ('soft_bra', 'briefs', 'boxers')}
        if not only or 'e' in only.split(':')[0]: man['eyes'] = dict(ex.map(eye, [(k, f'{SYS}/eyes/materials/{k}_eye.png') for k in ('brown', 'brownlight', 'blue', 'grey', 'green', 'lightblue')]))
        if not only or 's' in only.split(':')[0]: cn = uv_canon(); man['skins'] = dict(ex.map(skin, [(k, v, cn) for k, v in SKINS.items()]))
    json.dump(man, open(f'{OUT}/people.json', 'w'), separators=(',', ':'))
    fs = glob.glob(f'{OUT}/*'); print(len(fs), 'files', round(sum(map(os.path.getsize, fs)) / 1e6, 1), 'MB')
