"""Packs pictures and meshes into one .bin for src/textures.js, to keep the number of published files down.
Used by the other tools: pack('assets/surfaces/street.bin', {'brick.color': ('image/webp', data)}, info)."""
import json, struct

def pack(path, files, info=None):
    head, body, at = {}, [], 0
    for name, (kind, data) in files.items():
        head[name] = {'at': at, 'size': len(data), 'type': kind}; pad = (4 - len(data) % 4) % 4; body.append(data + b'\0' * pad); at += len(data) + pad
    h = json.dumps({'files': head, 'info': info or {}}, separators=(',', ':')).encode()
    with open(path, 'wb') as f:
        f.write(struct.pack('<II', 0x314B4150, len(h))); f.write(h + b'\0' * ((4 - len(h) % 4) % 4))
        for b in body: f.write(b)
    return at
