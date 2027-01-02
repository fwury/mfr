"""Packs pictures a folder used to hold loose into one file, to keep the number of published files down.
  python3 tools/pack-old.py assets/park park.bin                     every picture of a folder, by file name
  python3 tools/pack-old.py assets/places pictures.bin FOLDER...     those of several folders, as folder/name without its ending; a folder holds what tools/fetch-ground.py, fetch-toronto-downtown.py fetch-harbour.py or halls-textures.py made.
The pack is written anew each time, so run all four of those first, then: python3 tools/pack-old.py assets/places pictures.bin assets/places assets/toronto"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__)); from pack import pack
d, out, *more = sys.argv[1:]; T = {'.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png'}; end = lambda f: os.path.splitext(f)[1]
L = [(os.path.join(q, f), f'{os.path.basename(q)}/{os.path.splitext(f)[0]}' if more else f) for q in more or [d] for f in sorted(os.listdir(q)) if end(f) in T]
if L: print(len(L), 'pictures,', pack(os.path.join(d, out), {n: (T[end(p)], open(p, 'rb').read()) for p, n in L}) // 1024, 'KB'); [os.remove(p) for p, _ in L]
