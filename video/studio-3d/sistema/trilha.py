"""Trilha do "Mais sistema.": 25 s da música, no mesmo andamento do filme (120 BPM), com o drop no clique do T.S.

O drop (primeiro tempo do refrão) cai aos 3,0 s, quando o ícone do T.S toma a tela e explode. Os 3 s anteriores
são a subida da música; ela é mais baixa que o refrão, então o começo ganha +10 dB que somem até o drop.
Fade de 2 s no fim. Sem efeitos sonoros: só a música.

  python3 -I sistema/trilha.py musica.mp3 saida.wav --bpm 125 --drop 18.37
"""
import argparse, os, subprocess, tempfile
import numpy as np

SR, DUR, DROP_AQUI, FADE = 48000, 25.0, 3.0, 2.0
ap = argparse.ArgumentParser()
ap.add_argument('musica'); ap.add_argument('saida')
ap.add_argument('--bpm', type=float, required=True); ap.add_argument('--drop', type=float, required=True)
a = ap.parse_args()
tempo = 120.0 / a.bpm
S = lambda t: int(round(t * SR))

with tempfile.TemporaryDirectory() as tmp:
    wav = os.path.join(tmp, 'x.wav')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', a.musica, '-af', f'rubberband=tempo={tempo:.6f}:pitchq=quality',
                    '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_f32le', wav], check=True)
    raw = open(wav, 'rb').read()
i = raw.find(b'data'); n = int.from_bytes(raw[i + 4:i + 8], 'little')
musica = np.frombuffer(raw[i + 8:i + 8 + n], dtype=np.float32).reshape(-1, 2).astype(np.float64)

ini = S(a.drop / tempo - DROP_AQUI)
x = musica[ini:ini + S(DUR)].copy()
assert len(x) == S(DUR), 'a música é curta demais para 25 s a partir desse ponto'
t = np.arange(len(x)) / SR
x *= np.clip(t / 0.05, 0, 1)[:, None]                                        # sem estalo no início
u = np.clip(t / DROP_AQUI, 0, 1); x *= (10 ** (10 * (1 - u * u * (3 - 2 * u)) / 20))[:, None]
f = np.clip((DUR - t) / FADE, 0, 1); x *= (f * f * (3 - 2 * f))[:, None]   # fade final
with tempfile.TemporaryDirectory() as tmp:
    bruto = os.path.join(tmp, 'b.f32'); x.astype(np.float32).tofile(bruto)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', bruto, '-c:a', 'pcm_f32le', a.saida], check=True)
print(f'{a.saida}: {len(x) / SR:.2f} s, drop em {DROP_AQUI:.1f} s')
