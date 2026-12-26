# Pasa la música de Ogg Opus a CAF Opus (sin recomprimir), que entienden también los iPhone con iOS anterior a 18.4.
# Uso: python3 audio.py carpeta_del_juego
import sys, re, glob, base64, subprocess, tempfile, os
from concurrent.futures import ThreadPoolExecutor
def caf(m):
    with tempfile.TemporaryDirectory() as d:
        a, b = d + '/a.ogg', d + '/b.caf'; open(a, 'wb').write(base64.b64decode(m))
        subprocess.run(['ffmpeg', '-v', 'error', '-i', a, '-c', 'copy', '-map_metadata', '-1', b], check=True); return base64.b64encode(open(b, 'rb').read()).decode()
n = 0
for f in sorted(glob.glob(os.path.join(sys.argv[1], 'musica', '*.js'))):
    s = open(f, encoding='utf-8').read(); L = sorted(set(re.findall(r'"(T2dnUw[A-Za-z0-9+/=]+)"', s)))
    with ThreadPoolExecutor(4) as P: R = dict(zip(L, P.map(caf, L)))
    s = re.sub(r'"(T2dnUw[A-Za-z0-9+/=]+)"', lambda m: '"' + R[m[1]] + '"', s); assert 'T2dnUw' not in s, f; open(f, 'w', encoding='utf-8').write(s); n += len(L)
print('sonidos convertidos:', n)
