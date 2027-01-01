"""Writes the CC BY table in assets/people/CREDITS.md from the packs' own records.   python3 tools/people-credits.py <the folder given to build_people.py>"""
import json, glob, re, sys
P = sys.argv[1] + '/packs'; info = {}
for f in glob.glob(P + '/*/packs/*.json'):
    d = json.load(open(f)); info.update({k: v for k, v in d.items() if isinstance(v, dict)} if isinstance(d, dict) else {})
rows = {}
for k, v in json.load(open('assets/people/people.json'))['items'].items():
    if v.get('by'): rows.setdefault(v['by'], []).append(k)
t = '\n## CC BY work\nThese need credit wherever the game is shown or shared. All were changed here: simplified, recoloured, resized or given a plain cloth picture. Licence texts: creativecommons.org/licenses/by/4.0 and /by/3.0.\n\n| Made by | Work | Licence, as its file says | Used as | Source |\n|---|---|---|---|---|\n'
for b, ks in sorted(rows.items()):
    i = info[b]; head = open(glob.glob(f'{P}/*/*/{b}/*.mhclo')[0], errors='ignore').read(3000); lic = re.search(r'CC[ _-]*BY[^\n(]*', head, re.I)[0].strip().replace('_', ' ')
    t += f"| {i['author']} | {b} | {lic} | {', '.join(ks)} | {i['source']} |\n"
q = 'assets/people/CREDITS.md'; c = open(q).read().split('\n## CC BY work')[0].rstrip() + '\n'; open(q, 'w').write(c + t)
