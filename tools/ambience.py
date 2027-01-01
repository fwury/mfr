"""Cuts the background recordings in assets/sounds/around from BigSoundBank's originals (CC0).
python3 -I tools/ambience.py DIR   where DIR holds the downloads as <number>.mp3, from https://bigsoundbank.com/UPLOAD/mp3/<number>.mp3
Each: the steadiest half minute, rumble taken out, evened to one loudness. The game overlaps the ends, so it never clicks or restarts audibly."""
import subprocess, sys, os
from concurrent.futures import ThreadPoolExecutor
CLIPS = {  # name: (recording, seconds in, how much treble to keep in Hz)
    'traffic': ('0608', 38, 7000), 'citynight': ('0680', 44, 6000), 'highway': ('0122', 29, 5000), 'plaza': ('0526', 12, 7000), 'fountain': ('0913', 21, 8000),
    'ravine': ('0755', 31, 9000), 'forest': ('0100', 1, 9000), 'birds': ('0912', 2, 9000), 'insects': ('0716', 5, 9000), 'play': ('1082', 75, 7000),
    'sports': ('1072', 224, 7000), 'waves': ('1047', 40, 6000), 'gulls': ('2573', 79, 8000), 'wind': ('0595', 40, 5000), 'rain': ('1019', 122, 9000), 'hall': ('2562', 151, 6000),
    'station': ('3592', 44, 6000), 'subway': ('3032', 107, 6000), 'pool': ('0824', 30, 7000), 'cafe': ('3542', 4, 7000), 'home': ('2387', 8, 5000), 'works': ('2148', 5, 5000),
}
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets/sounds/around')
def level(f, ss, chain):
    t = subprocess.run(['ffmpeg', '-hide_banner', '-ss', str(ss), '-t', '30', '-i', f, '-af', chain + ',volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(t.split('mean_volume:')[1].split()[0])
def cut(item):
    name, (n, ss, top) = item; f = os.path.join(sys.argv[1], n + '.mp3'); chain = f'highpass=f=90:poles=2,lowpass=f={top}'
    gain = -27 - level(f, ss, chain)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(ss), '-t', '30', '-i', f, '-af', f'{chain},volume={gain:.1f}dB,alimiter=limit=0.35:level=false', '-ar', '32000', '-ac', '2', '-b:a', '64k', '-map_metadata', '-1', os.path.join(OUT, name + '.mp3')], check=True)
    return f'{name} {gain:+.1f} dB'
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    with ThreadPoolExecutor(4) as p: print(', '.join(p.map(cut, CLIPS.items())))
