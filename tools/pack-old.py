"""Packs the pictures a folder used to hold loose into one file, to keep the number of published files down: python3 tools/pack-old.py assets/park park.bin"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__)); from pack import pack
d, out = sys.argv[1:3]; T = {'.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png'}; L = sorted(f for f in os.listdir(d) if os.path.splitext(f)[1] in T)
if L: pack(os.path.join(d, out), {f: (T[os.path.splitext(f)[1]], open(os.path.join(d, f), 'rb').read()) for f in L}); [os.remove(os.path.join(d, f)) for f in L]; print(len(L), 'pictures into', out)
