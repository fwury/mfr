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

def unpack(path):
    """What pack() was given: files and info."""
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); o = 8 + n + (-n % 4)
    return {k: (v['type'], b[o + v['at']:o + v['at'] + v['size']]) for k, v in h['files'].items()}, h['info']
